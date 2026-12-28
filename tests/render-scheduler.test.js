import test from 'node:test'
import assert from 'node:assert/strict'
import RenderScheduler from '../src/viewer/render-scheduler.js'

const FakeViewer = function () {
    this.renderPaused = false
    this.renderCalls = 0
    this.contextLost = false
    this.controls = new EventTarget()
    this.canvas = new EventTarget()
    this.renderer = { getContext: () => ({ isContextLost: () => this.contextLost }) }
}

FakeViewer.prototype.render = function () {
    this.renderCalls++
}

const installFrames = t => {
    const callbacks = new Map()
    let nextId = 1

    globalThis.requestAnimationFrame = callback => {
        const id = nextId++
        callbacks.set(id, callback)
        return id
    }
    globalThis.cancelAnimationFrame = id => {
        callbacks.delete(id)
    }
    t.after(() => {
        globalThis.requestAnimationFrame = undefined
        globalThis.cancelAnimationFrame = undefined
    })

    return {
        pending: () => callbacks.size,
        flush: () => {
            const queued = [...callbacks.values()]
            callbacks.clear()
            for (const callback of queued) callback()
        },
    }
}

test('starts enabled, pauses the viewer loop, and coalesces render requests', t => {
    const frames = installFrames(t)
    const viewer = new FakeViewer()

    const scheduler = new RenderScheduler(viewer)

    assert.equal(viewer.renderPaused, true)
    assert.equal(frames.pending(), 1)

    scheduler.requestRender()
    scheduler.requestRender()
    assert.equal(frames.pending(), 1)

    frames.flush()
    assert.equal(viewer.renderCalls, 1)
    assert.equal(frames.pending(), 0)
})

test('renders on control changes only while enabled', t => {
    const frames = installFrames(t)
    const viewer = new FakeViewer()
    const scheduler = new RenderScheduler(viewer)
    frames.flush()
    assert.equal(viewer.renderCalls, 1)

    viewer.controls.dispatchEvent(new Event('change'))
    assert.equal(frames.pending(), 1)
    frames.flush()
    assert.equal(viewer.renderCalls, 2)

    scheduler.setEnabled(false)
    assert.equal(viewer.renderPaused, false)

    viewer.controls.dispatchEvent(new Event('change'))
    assert.equal(frames.pending(), 0)

    scheduler.setEnabled(true)
    assert.equal(viewer.renderPaused, true)
    assert.equal(frames.pending(), 1)
    frames.flush()
    assert.equal(viewer.renderCalls, 3)
})

test('disabling cancels a pending frame and resumes the viewer loop', t => {
    const frames = installFrames(t)
    const viewer = new FakeViewer()
    const scheduler = new RenderScheduler(viewer)
    assert.equal(frames.pending(), 1)

    scheduler.setEnabled(false)

    assert.equal(frames.pending(), 0)
    assert.equal(viewer.renderPaused, false)
    frames.flush()
    assert.equal(viewer.renderCalls, 0)

    scheduler.setEnabled(false)
    assert.equal(viewer.renderPaused, false)
})

test('skips renders while the WebGL context is lost and repaints when restored', t => {
    const frames = installFrames(t)
    const viewer = new FakeViewer()
    const scheduler = new RenderScheduler(viewer)
    frames.flush()
    assert.equal(viewer.renderCalls, 1)

    viewer.contextLost = true
    scheduler.requestRender()
    viewer.controls.dispatchEvent(new Event('change'))
    assert.equal(frames.pending(), 0)

    viewer.contextLost = false
    viewer.canvas.dispatchEvent(new Event('webglcontextrestored'))
    assert.equal(frames.pending(), 1)
    frames.flush()
    assert.equal(viewer.renderCalls, 2)
})

test('dispose removes listeners and cancels the pending frame', t => {
    const frames = installFrames(t)
    const viewer = new FakeViewer()
    const scheduler = new RenderScheduler(viewer)

    scheduler.dispose()
    assert.equal(frames.pending(), 0)

    viewer.controls.dispatchEvent(new Event('change'))
    viewer.canvas.dispatchEvent(new Event('webglcontextrestored'))
    assert.equal(frames.pending(), 0)

    scheduler.requestRender()
    assert.equal(frames.pending(), 0)
})
