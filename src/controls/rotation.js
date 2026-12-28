import openEditor from '../ui/dialog-editor.js'

const DEFAULT_ROTATION = Math.PI / 2

const rotationSlider = document.getElementById('rotation')
const rotationSliderRoot = document.getElementById('rotation-slider')
const rotationLabel = document.getElementById('rotation-label')

/**
 * Connect the rotation slider to the character's yaw.
 *
 * @param {import('skinview3d').SkinViewer | null} viewer Viewer instance, or null in 2D fallback mode.
 * @param {() => void} requestRender Schedule a render after the rotation changes.
 * @returns {(degrees: number) => void} Function that sets the character rotation in degrees.
 */
const setupRotation = (viewer, requestRender = () => {}) => {
    const updateRotation = degrees => {
        rotationSlider.value = String(degrees)
        rotationLabel.textContent = `${degrees}°`
        rotationSliderRoot.style.setProperty('--slider-progress', degrees / 360)
        if (viewer) viewer.playerWrapper.rotation.y = DEFAULT_ROTATION + (degrees * Math.PI) / 180
        requestRender()
    }

    const getDegreesFromPointer = event => {
        const rect = rotationSlider.getBoundingClientRect()
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left - 1) / (rect.width - 2)))
        return Math.round(ratio * 360)
    }

    let dragging = false

    rotationSlider.addEventListener('input', () => {
        if (!dragging) updateRotation(Number(rotationSlider.value))
    })

    rotationSlider.addEventListener('pointerdown', event => {
        if (event.button !== 0) return
        event.preventDefault()
        rotationSlider.focus()
        dragging = true
        rotationSlider.setPointerCapture(event.pointerId)
        updateRotation(getDegreesFromPointer(event))
    })

    rotationSlider.addEventListener('pointermove', event => {
        if (!dragging) return
        event.preventDefault()
        updateRotation(getDegreesFromPointer(event))
    })

    const endDrag = event => {
        if (!dragging) return
        dragging = false
        if (rotationSlider.hasPointerCapture(event.pointerId)) rotationSlider.releasePointerCapture(event.pointerId)
    }

    rotationSlider.addEventListener('pointerup', endDrag)
    rotationSlider.addEventListener('pointercancel', endDrag)

    rotationLabel.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()

        openEditor({
            value: rotationSlider.value,
            label: 'Edit rotation',
            onCommit: text => {
                const input = text.trim()
                if (input === '') return 'Enter a number'

                const entered = Number(input)
                if (!Number.isFinite(entered)) return 'Enter a number'

                const degrees = Math.round(((entered % 360) + 360) % 360)
                updateRotation(degrees)
            },
        })
    })

    updateRotation(Number(rotationSlider.value))

    return updateRotation
}

export default setupRotation
