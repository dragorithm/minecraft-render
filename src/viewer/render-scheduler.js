/**
 * Coordinates on-demand rendering for the 3D skin viewer.
 *
 * When enabled, the viewer's continuous render loop is paused and frames are
 * requested only after visual state changes. When disabled, the viewer's
 * normal continuous render loop runs.
 *
 * @constructor
 * @param {import('skinview3d').SkinViewer} viewer Viewer to control.
 * @param {boolean} [enabled] Whether on-demand rendering starts enabled.
 */
export default function RenderScheduler(viewer, enabled = true) {
    /** @type {import('skinview3d').SkinViewer} */
    this.viewer = viewer
    /** @type {boolean} */
    this.enabled = enabled
    /** @type {number | null} */
    this.frameId = null
    /** @type {boolean} */
    this.disposed = false
    /** @type {() => void} */
    this.onControlsChange = () => this.requestRender()
    /** @type {() => void} */
    this.onContextRestored = () => this.requestRender()

    viewer.controls.addEventListener('change', this.onControlsChange)
    viewer.canvas.addEventListener('webglcontextrestored', this.onContextRestored)

    if (enabled) {
        viewer.renderPaused = true
        this.requestRender()
    }
}

/**
 * Check whether the viewer's WebGL context is currently lost.
 *
 * @this {RenderScheduler}
 * @returns {boolean} Whether the context is lost.
 */
RenderScheduler.prototype.isContextLost = function () {
    return this.viewer.renderer.getContext().isContextLost()
}

/**
 * Request one render frame, coalescing multiple requests in the same task.
 *
 * @this {RenderScheduler}
 */
RenderScheduler.prototype.requestRender = function () {
    if (this.disposed || !this.enabled || this.frameId !== null) return
    if (this.isContextLost()) return

    this.frameId = globalThis.requestAnimationFrame(() => {
        this.frameId = null
        if (!this.enabled || this.isContextLost()) return
        this.viewer.render()
    })
}

/**
 * Enable or disable on-demand rendering.
 *
 * @this {RenderScheduler}
 * @param {boolean} enabled Whether only state changes should trigger renders.
 */
RenderScheduler.prototype.setEnabled = function (enabled) {
    if (enabled === this.enabled) return
    this.enabled = enabled

    if (enabled) {
        this.viewer.renderPaused = true
        this.requestRender()
        return
    }

    if (this.frameId !== null) {
        globalThis.cancelAnimationFrame(this.frameId)
        this.frameId = null
    }
    this.viewer.renderPaused = false
}

/**
 * Remove listeners and cancel any pending frame.
 *
 * @this {RenderScheduler}
 */
RenderScheduler.prototype.dispose = function () {
    this.disposed = true
    this.viewer.controls.removeEventListener('change', this.onControlsChange)
    this.viewer.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    if (this.frameId !== null) {
        globalThis.cancelAnimationFrame(this.frameId)
        this.frameId = null
    }
}
