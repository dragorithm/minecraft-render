import openEditor from './editor.js'

const DEFAULT_ROTATION = Math.PI / 2

const rotationSlider = document.getElementById('rotation')
const rotationLabel = document.getElementById('rotation-label')

/**
 * Connect the rotation slider to the character's yaw.
 *
 * @param {import('skinview3d').SkinViewer | null} viewer Viewer instance, or null in 2D fallback mode.
 * @returns {() => void} Function that resets the rotation to the default angle.
 */
const setupRotation = viewer => {
    const updateRotation = degrees => {
        rotationLabel.textContent = `${degrees}°`
        if (viewer) viewer.playerWrapper.rotation.y = DEFAULT_ROTATION + (degrees * Math.PI) / 180
    }

    rotationSlider.addEventListener('input', () => updateRotation(Number(rotationSlider.value)))

    rotationLabel.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()

        openEditor({
            value: rotationSlider.value,
            label: 'Edit rotation',
            onCommit: text => {
                const input = text.trim()
                if (input === '') return

                const entered = Number(input)
                if (!Number.isFinite(entered)) return

                const degrees = Math.round(((entered % 360) + 360) % 360)
                rotationSlider.value = String(degrees)
                updateRotation(degrees)
            },
        })
    })

    updateRotation(Number(rotationSlider.value))

    return () => {
        rotationSlider.value = '0'
        updateRotation(0)
    }
}

export default setupRotation
