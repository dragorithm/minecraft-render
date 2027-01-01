import openEditor from '../ui/dialog-editor.js'
import { clippingPlanesFor, distanceForZoom, formatZoom, zoomForDistance } from './zoom-math.js'

const zoomValue = document.getElementById('zoom')
const DEFAULT_ZOOM = 1

/**
 * Connect the zoom readout to the camera's distance from the orbit target.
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
    camera.zoom = DEFAULT_ZOOM
    camera.updateProjectionMatrix()
    const getDistance = () => camera.position.distanceTo(controls.target)
    const baseDistance = getDistance()
    const getZoom = () => zoomForDistance(baseDistance, getDistance())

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

    const setDistance = distance => {
        const direction = camera.position.clone().sub(controls.target)
        const length = direction.length()
        if (length === 0) direction.set(0, 0, 1)
        else direction.divideScalar(length)

        camera.position.copy(controls.target).addScaledVector(direction, distance)
        controls.update()
        sync()
        requestRender()
    }

    const setZoom = zoom => {
        setDistance(distanceForZoom(zoom, baseDistance))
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
        setDistance(baseDistance)
    }

    sync()

    return { reset }
}

export default setupZoom
