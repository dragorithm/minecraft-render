{
    const state = {
        running: false,
        drawCalls: 0,
        startedAt: 0,
        frameSerial: 0,
        activeFrame: 0,
    }
    const drawnFrames = new Set()

    const recordDraw = () => {
        if (!state.running) return
        state.drawCalls++
        drawnFrames.add(state.activeFrame)
    }

    const prototypes = [globalThis.WebGLRenderingContext?.prototype, globalThis.WebGL2RenderingContext?.prototype]
    const drawMethods = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']

    for (const prototype of prototypes) {
        if (!prototype) continue
        for (const method of drawMethods) {
            if (!Object.prototype.hasOwnProperty.call(prototype, method)) continue
            const original = prototype[method]
            if (typeof original !== 'function') continue
            prototype[method] = function (...args) {
                recordDraw()
                return original.apply(this, args)
            }
        }
    }

    const originalRequestAnimationFrame = globalThis.requestAnimationFrame.bind(globalThis)
    globalThis.requestAnimationFrame = callback =>
        originalRequestAnimationFrame(time => {
            state.frameSerial++
            const previous = state.activeFrame
            state.activeFrame = state.frameSerial
            try {
                return callback(time)
            } finally {
                state.activeFrame = previous
            }
        })

    globalThis.__fpsBenchmark = {
        start() {
            state.running = true
            state.drawCalls = 0
            state.startedAt = performance.now()
            drawnFrames.clear()
        },
        stop() {
            state.running = false
            return {
                durationMs: performance.now() - state.startedAt,
                drawCalls: state.drawCalls,
                frames: drawnFrames.size,
            }
        },
    }
}
