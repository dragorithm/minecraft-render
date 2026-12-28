import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { arch, cpus, platform, release, tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { build, preview } from 'vite'

const VIEWPORT = { width: 1280, height: 720 }
const WARMUP_MS = 1000
const SETTLE_MS = 500
const TRAILING_MS = 50
const DEFAULT_DURATION_MS = 6000
const DEFAULT_INTERVAL_MS = 100
const DEFAULT_TRIALS = 3

const SCENARIOS = ['idle', 'sparse', 'continuous']
const MODES = ['on', 'off']

const METRICS = ['framesPerSecond', 'drawCallsPerSecond', 'taskMsPerSecond', 'scriptMsPerSecond', 'idleWakeupsPerSecond']
const METRIC_LABELS = {
    framesPerSecond: 'Frames/s',
    drawCallsPerSecond: 'Draw calls/s',
    taskMsPerSecond: 'Main thread ms/s',
    scriptMsPerSecond: 'Script ms/s',
    idleWakeupsPerSecond: 'Idle wakeups/s',
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const readPositiveInt = (name, fallback) => {
    const raw = process.env[name]
    if (raw === undefined || raw === '') return fallback
    const value = Number(raw)
    if (!Number.isInteger(value) || value < 1) throw new Error(`${name} must be a positive integer`)
    return value
}

const median = values => {
    const numbers = values.filter(Number.isFinite).sort((left, right) => left - right)
    if (numbers.length === 0) return null
    const middle = Math.floor(numbers.length / 2)
    return numbers.length % 2 === 0 ? (numbers[middle - 1] + numbers[middle]) / 2 : numbers[middle]
}

const formatNumber = value => {
    if (!Number.isFinite(value)) return 'N/A'
    return Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(1)
}

const formatReduction = (before, after) => {
    if (!Number.isFinite(before) || !Number.isFinite(after) || before === 0) return 'N/A'
    return `${(((before - after) / before) * 100).toFixed(1)}%`
}

const crcTable = new Uint32Array(256)
for (let index = 0; index < crcTable.length; index++) {
    let value = index
    for (let bit = 0; bit < 8; bit++) {
        value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    crcTable[index] = value >>> 0
}

const crc32 = buffer => {
    let crc = 0xffffffff
    for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
    return (crc ^ 0xffffffff) >>> 0
}

const pngChunk = (type, data) => {
    const typeBuffer = Buffer.from(type, 'ascii')
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const checksum = Buffer.alloc(4)
    checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])))
    return Buffer.concat([length, typeBuffer, data, checksum])
}

const createSkinPng = () => {
    const width = 64
    const height = 64
    const pixels = Buffer.alloc((width * 4 + 1) * height)
    let offset = 0

    for (let y = 0; y < height; y++) {
        pixels[offset++] = 0
        for (let x = 0; x < width; x++) {
            const shade = (x + y) % 8
            pixels[offset++] = 214 - shade * 2
            pixels[offset++] = 160 - shade * 2
            pixels[offset++] = 128 - shade * 2
            pixels[offset++] = 255
        }
    }

    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header[8] = 8
    header[9] = 6
    header[10] = 0
    header[11] = 0
    header[12] = 0

    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        pngChunk('IHDR', header),
        pngChunk('IDAT', deflateSync(pixels)),
        pngChunk('IEND', Buffer.alloc(0)),
    ])
}

class CdpClient {
    constructor(url) {
        this.url = url
        this.nextId = 1
        this.pending = new Map()
        this.socket = new WebSocket(url)
    }

    async open() {
        await new Promise((resolve, reject) => {
            this.socket.addEventListener('open', resolve, { once: true })
            this.socket.addEventListener('error', () => reject(new Error('Failed to connect to Chromium DevTools')), { once: true })
        })

        this.socket.addEventListener('message', event => {
            const message = JSON.parse(event.data)
            if (!message.id) return
            const request = this.pending.get(message.id)
            if (!request) return
            this.pending.delete(message.id)
            if (message.error) request.reject(new Error(`${message.error.message} (${message.error.code})`))
            else request.resolve(message.result)
        })

        this.socket.addEventListener('close', () => {
            for (const request of this.pending.values()) request.reject(new Error('Chromium DevTools connection closed'))
            this.pending.clear()
        })
    }

    send(method, params = {}, sessionId) {
        if (this.socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error('Chromium DevTools connection is not open'))
        const id = this.nextId++
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject })
            const message = { id, method, params }
            if (sessionId) message.sessionId = sessionId
            this.socket.send(JSON.stringify(message))
        })
    }

    close() {
        if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) this.socket.close()
    }
}

const findChromium = () => {
    const configured = process.env.FPS_BENCH_CHROMIUM
    if (configured) {
        if (!existsSync(configured)) throw new Error(`FPS_BENCH_CHROMIUM does not exist: ${configured}`)
        return configured
    }

    if (!existsSync('/usr/sbin/chromium'))
        throw new Error('Chromium was not found at /usr/sbin/chromium. Set FPS_BENCH_CHROMIUM to override the path.')
    return '/usr/sbin/chromium'
}

const launchChromium = async executable => {
    const profileDirectory = mkdtempSync(join(tmpdir(), 'fps-reducer-benchmark-'))
    const args = [
        '--headless=new',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--remote-debugging-port=0',
        `--user-data-dir=${profileDirectory}`,
        `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
        '--force-device-scale-factor=1',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        'about:blank',
    ]

    const child = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''

    const webSocketUrl = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Timed out waiting for Chromium DevTools:\n${stderr}`)), 20000)
        child.stderr.setEncoding('utf8')
        child.stderr.on('data', chunk => {
            stderr += chunk
            const match = /DevTools listening on (ws:\/\/\S+)/.exec(stderr)
            if (!match) return
            clearTimeout(timer)
            resolve(match[1])
        })
        child.once('error', error => {
            clearTimeout(timer)
            reject(new Error(`Failed to start Chromium: ${error.message}`))
        })
        child.once('exit', code => {
            clearTimeout(timer)
            reject(new Error(`Chromium exited before DevTools was ready (code ${code}):\n${stderr}`))
        })
    })

    return { child, profileDirectory, webSocketUrl }
}

const stopProcess = async child => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const waitForExit = timeoutMs =>
        new Promise(resolve => {
            const timer = setTimeout(resolve, timeoutMs)
            child.once('exit', () => {
                clearTimeout(timer)
                resolve()
            })
        })
    child.kill('SIGTERM')
    await waitForExit(3000)
    if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGKILL')
        await waitForExit(1000)
    }
}

const main = async () => {
    if (platform() !== 'linux') throw new Error('This benchmark currently supports Linux only.')
    const durationMs = readPositiveInt('FPS_BENCH_DURATION_MS', DEFAULT_DURATION_MS)
    const intervalMs = readPositiveInt('FPS_BENCH_INTERVAL_MS', DEFAULT_INTERVAL_MS)
    const trials = readPositiveInt('FPS_BENCH_TRIALS', DEFAULT_TRIALS)
    const probeSource = readFileSync(new URL('./fps-reducer-probe.js', import.meta.url), 'utf8')
    const skinPath = join(tmpdir(), `fps-reducer-skin-${process.pid}.png`)
    writeFileSync(skinPath, createSkinPng())

    let previewServer = null
    let chromium = null
    let cdp = null

    try {
        const chromiumExecutable = findChromium()
        await build({ logLevel: 'error' })
        previewServer = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
        const url = previewServer.resolvedUrls?.local?.[0]
        if (!url) throw new Error('Vite preview did not provide a local URL')

        chromium = await launchChromium(chromiumExecutable)
        cdp = new CdpClient(chromium.webSocketUrl)
        await cdp.open()

        const targets = await cdp.send('Target.getTargets')
        const pageTarget = targets.targetInfos.find(target => target.type === 'page')
        if (!pageTarget) throw new Error('Chromium did not expose a page target')
        const attached = await cdp.send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true })
        const sessionId = attached.sessionId

        const evaluate = async (expression, timeoutMs = 15000) => {
            let timer = null
            try {
                const response = await Promise.race([
                    cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId),
                    new Promise((resolve, reject) => {
                        timer = setTimeout(() => reject(new Error(`Evaluation timed out after ${timeoutMs} ms`)), timeoutMs)
                    }),
                ])
                if (response.exceptionDetails) {
                    const description = response.exceptionDetails.exception?.description ?? response.exceptionDetails.text
                    throw new Error(`Page evaluation failed: ${description}`)
                }
                return response.result.value
            } finally {
                clearTimeout(timer)
            }
        }

        const waitUntil = async (check, timeoutMs, label) => {
            const deadline = Date.now() + timeoutMs
            while (Date.now() < deadline) {
                if (await check()) return
                await sleep(100)
            }
            throw new Error(`Timed out waiting for ${label}`)
        }

        await cdp.send(
            'Emulation.setDeviceMetricsOverride',
            { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false },
            sessionId,
        )
        await cdp.send('Page.enable', {}, sessionId)
        await cdp.send('Runtime.enable', {}, sessionId)
        await cdp.send('Performance.enable', {}, sessionId)
        await cdp.send('DOM.enable', {}, sessionId)
        await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: probeSource }, sessionId)
        await cdp.send('Page.navigate', { url }, sessionId)
        await waitUntil(async () => (await evaluate('document.readyState')) === 'complete', 15000, 'page load')
        await waitUntil(async () => await evaluate('Boolean(window.__fpsBenchmark)'), 5000, 'benchmark probe')

        const documentNode = await cdp.send('DOM.getDocument', {}, sessionId)
        const fileInput = await cdp.send('DOM.querySelector', { nodeId: documentNode.root.nodeId, selector: '#skin-file' }, sessionId)
        if (!fileInput.nodeId) throw new Error('Skin file input was not found')
        await cdp.send('DOM.setFileInputFiles', { files: [skinPath], nodeId: fileInput.nodeId }, sessionId)

        const skinLoaded = async () => await evaluate('document.getElementById("clickgui-role-warning").hidden === true')
        try {
            await waitUntil(skinLoaded, 2000, 'skin load')
        } catch {
            await evaluate('document.getElementById("skin-file").dispatchEvent(new Event("change", { bubbles: true }))')
            await waitUntil(skinLoaded, 5000, 'skin load')
        }
        await sleep(500)

        const webglRenderer = await evaluate(`(() => {
            const canvas = document.createElement('canvas')
            const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
            if (!gl) return 'unavailable'
            const extension = gl.getExtension('WEBGL_debug_renderer_info')
            return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
        })()`)
        if (webglRenderer === 'unavailable') throw new Error('WebGL is unavailable in the benchmark browser')

        const viewport = await evaluate(
            '({ width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio })',
        )
        const browserVersion = await cdp.send('Browser.getVersion')
        const processInfo = (await cdp.send('SystemInfo.getProcessInfo')).processInfo
        const rendererPids = processInfo.filter(entry => entry.type.toLowerCase() === 'renderer').map(entry => entry.id)
        const gpuPids = processInfo.filter(entry => entry.type.toLowerCase() === 'gpu').map(entry => entry.id)
        const trackedPids = [...new Set([...rendererPids, ...gpuPids])]

        const readContextSwitches = () => {
            const values = new Map()
            for (const pid of trackedPids) {
                try {
                    const status = readFileSync(`/proc/${pid}/status`, 'utf8')
                    const voluntary = Number(/voluntary_ctxt_switches:\s+(\d+)/.exec(status)?.[1])
                    const nonvoluntary = Number(/nonvoluntary_ctxt_switches:\s+(\d+)/.exec(status)?.[1])
                    if (Number.isFinite(voluntary) && Number.isFinite(nonvoluntary)) values.set(pid, { voluntary, nonvoluntary })
                } catch {
                    // The process may have exited; treat its counters as unavailable.
                }
            }
            return values
        }

        const wakeupDelta = (before, after, pids, durationSeconds) => {
            if (durationSeconds <= 0) return null
            let wakeups = 0
            for (const pid of pids) {
                const first = before.get(pid)
                const second = after.get(pid)
                if (!first || !second) continue
                wakeups += second.voluntary - first.voluntary + (second.nonvoluntary - first.nonvoluntary)
            }
            return wakeups / durationSeconds
        }

        const readPerformance = async () => {
            const response = await cdp.send('Performance.getMetrics', {}, sessionId)
            const metrics = new Map(response.metrics.map(metric => [metric.name, metric.value]))
            return {
                taskDuration: metrics.get('TaskDuration') ?? 0,
                scriptDuration: metrics.get('ScriptDuration') ?? 0,
            }
        }

        const setModeExpression = mode => `(() => {
            const button = document.getElementById('clickgui-fps-reducer')
            const enabled = button.getAttribute('aria-pressed') === 'true'
            if (enabled !== ${mode === 'on'}) button.click()
            const input = document.getElementById('rotation')
            input.value = '0'
            input.dispatchEvent(new Event('input', { bubbles: true }))
        })()`

        const scenarioExpression = scenario => `(async () => {
            const input = document.getElementById('rotation')
            const probe = window.__fpsBenchmark
            const durationMs = ${durationMs}
            const intervalMs = ${intervalMs}
            const setRotation = value => {
                input.value = String(value)
                input.dispatchEvent(new Event('input', { bubbles: true }))
            }
            const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
            probe.start()
            const started = performance.now()
            if (${JSON.stringify(scenario)} === 'sparse') {
                let value = 0
                const timer = setInterval(() => {
                    value = (value + 1) % 360
                    setRotation(value)
                }, intervalMs)
                await wait(durationMs)
                clearInterval(timer)
            } else if (${JSON.stringify(scenario)} === 'continuous') {
                await new Promise(resolve => {
                    let value = 0
                    const tick = () => {
                        value = (value + 1) % 360
                        setRotation(value)
                        if (performance.now() - started >= durationMs) resolve()
                        else requestAnimationFrame(tick)
                    }
                    requestAnimationFrame(tick)
                })
            } else {
                await wait(durationMs)
            }
            await wait(${TRAILING_MS})
            return probe.stop()
        })()`

        const runTrial = async (scenario, mode) => {
            await evaluate(setModeExpression(mode))
            await sleep(SETTLE_MS)

            const performanceBefore = await readPerformance()
            const switchesBefore = readContextSwitches()
            const pageResult = await evaluate(scenarioExpression(scenario), durationMs * 2 + 15000)
            const performanceAfter = await readPerformance()
            const switchesAfter = readContextSwitches()

            const durationSeconds = pageResult.durationMs / 1000
            const taskDelta = performanceAfter.taskDuration - performanceBefore.taskDuration
            const scriptDelta = performanceAfter.scriptDuration - performanceBefore.scriptDuration
            const rendererWakeups = wakeupDelta(switchesBefore, switchesAfter, rendererPids, durationSeconds)
            const gpuWakeups = wakeupDelta(switchesBefore, switchesAfter, gpuPids, durationSeconds)
            const idleWakeups = wakeupDelta(switchesBefore, switchesAfter, trackedPids, durationSeconds)

            return {
                scenario,
                mode,
                durationMs: pageResult.durationMs,
                frames: pageResult.frames,
                drawCalls: pageResult.drawCalls,
                framesPerSecond: pageResult.frames / durationSeconds,
                drawCallsPerSecond: pageResult.drawCalls / durationSeconds,
                taskMsPerSecond: (taskDelta * 1000) / durationSeconds,
                scriptMsPerSecond: (scriptDelta * 1000) / durationSeconds,
                rendererWakeupsPerSecond: rendererWakeups,
                gpuWakeupsPerSecond: gpuWakeups,
                idleWakeupsPerSecond: idleWakeups,
            }
        }

        for (const mode of MODES) {
            await evaluate(setModeExpression(mode))
            await sleep(SETTLE_MS)
            await evaluate(scenarioExpression('idle'), WARMUP_MS + 15000)
        }

        const results = []
        for (const scenario of SCENARIOS) {
            for (let trial = 0; trial < trials; trial++) {
                const order = trial % 2 === 0 ? MODES : [...MODES].reverse()
                for (const mode of order) results.push(await runTrial(scenario, mode))
            }
        }

        const environment = {
            node: process.version,
            platform: `${platform()} ${release()} ${arch()}`,
            cpu: `${cpus()[0]?.model ?? 'unknown'} (${cpus().length} logical CPUs)`,
            chromium: browserVersion.product,
            browserMode: 'headless-swiftshader',
            webglRenderer,
            viewport,
            rendererPids,
            gpuPids,
            durationMs,
            intervalMs,
            trials,
        }

        const summary = []
        for (const scenario of SCENARIOS) {
            for (const mode of MODES) {
                const entries = results.filter(result => result.scenario === scenario && result.mode === mode)
                const entry = { scenario, mode }
                for (const metric of METRICS) entry[metric] = median(entries.map(result => result[metric]))
                summary.push(entry)
            }
        }

        console.log('# FPSReducer benchmark\n')
        console.log('```json')
        console.log(JSON.stringify(environment, null, 2))
        console.log('```\n')
        console.log('## Median results\n')
        console.log(`| Scenario | FPSReducer | ${METRICS.map(metric => METRIC_LABELS[metric]).join(' | ')} |`)
        console.log(`| --- | --- | ${METRICS.map(() => '---').join(' | ')} |`)
        for (const entry of summary) {
            const values = METRICS.map(metric => formatNumber(entry[metric]))
            console.log(`| ${entry.scenario} | ${entry.mode} | ${values.join(' | ')} |`)
        }
        console.log('\n## Reduction (FPSReducer off to on)\n')
        console.log(`| Scenario | ${METRICS.map(metric => METRIC_LABELS[metric]).join(' | ')} |`)
        console.log(`| --- | ${METRICS.map(() => '---').join(' | ')} |`)
        for (const scenario of SCENARIOS) {
            const off = summary.find(entry => entry.scenario === scenario && entry.mode === 'off')
            const on = summary.find(entry => entry.scenario === scenario && entry.mode === 'on')
            const values = METRICS.map(metric => formatReduction(off[metric], on[metric]))
            console.log(`| ${scenario} | ${values.join(' | ')} |`)
        }
        console.log('\n## Raw trials\n')
        console.log('```json')
        console.log(JSON.stringify({ environment, summary, trials: results }, null, 2))
        console.log('```')
    } finally {
        if (cdp) {
            try {
                await cdp.send('Browser.close')
            } catch {
                // The connection may close before Chromium acknowledges Browser.close.
            }
            cdp.close()
        }
        if (chromium) {
            await stopProcess(chromium.child)
            rmSync(chromium.profileDirectory, { recursive: true, force: true })
        }
        if (previewServer) await previewServer.close()
        rmSync(skinPath, { force: true })
    }
}

main().catch(error => {
    console.error(error instanceof Error ? error.stack : error)
    process.exitCode = 1
})
