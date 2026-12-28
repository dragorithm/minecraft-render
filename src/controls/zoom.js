import openEditor from '../ui/dialog-editor.js'
import { clippingPlanesFor, effectiveZoom, formatZoom, projectionZoomFor } from './zoom-math.js'

const zoomValue = document.getElementById('zoom')
const DEFAULT_ZOOM = 1

/**
 * Connect the zoom readout to the camera's zoom and distance.
 *
 * @param {import('skinview3d').SkinViewer | null} viewer Viewer instance, or null in 2D fallback mode.
 * @param {() => void} requestRender Schedule a render after the zoom changes.
 * @returns {{ reset: () => void }} Functions for resetting the zoom readout.
 */
const setupZoom = (viewer, requestRender = () => {}) => {
    if (!viewer) {
        zoomValue.textContent = formatZoom(DEFAULT_ZOOM)
        return { reset: () => {} }
    }

    const { camera, controls } = viewer
    controls.minDistance = 0
    controls.maxDistance = Infinity
    const getDistance = () => camera.position.distanceTo(controls.target)
    const baseDistance = getDistance()
    const getZoom = () => effectiveZoom(camera.zoom, baseDistance, getDistance())

    const sync = () => {
        const distance = getDistance()
        const { near, far } = clippingPlanesFor(distance)
        if (camera.near !== near || camera.far !== far) {
            camera.near = near
            camera.far = far
            camera.updateProjectionMatrix()
        }
        zoomValue.textContent = formatZoom(getZoom())
    }

    const setZoom = zoom => {
        camera.zoom = projectionZoomFor(zoom, baseDistance, getDistance())
        camera.updateProjectionMatrix()
        sync()
        requestRender()
    }

    controls.addEventListener('change', sync)

    zoomValue.addEventListener('click', () => {
        openEditor({
            value: formatZoom(getZoom()),
            label: 'Edit zoom',
            onCommit: text => {
                const input = text.trim()
                if (input === '') return 'Enter a number'

                const zoom = Number(input)
                if (!Number.isFinite(zoom) || zoom <= 0) return 'Enter a positive number'

                setZoom(zoom)
            },
        })
    })

    const reset = () => {
        camera.zoom = DEFAULT_ZOOM
        camera.updateProjectionMatrix()
        sync()
        requestRender()
    }

    sync()

    return { reset }
}

export default setupZoom
