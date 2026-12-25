import * as skinview3d from 'skinview3d'
import skin from '../assets/skin.png'

const canvas = document.getElementById('skin-viewer')
const status = document.getElementById('status')
const resetButton = document.getElementById('reset')
const readOnlyButton = document.getElementById('read-only')

const supportsWebGL = () => {
    const testCanvas = document.createElement('canvas')
    return testCanvas.getContext('webgl2') !== null || testCanvas.getContext('webgl') !== null
}

const drawPreview = () => {
    const context = canvas.getContext('2d')
    const image = new Image()

    image.addEventListener('load', () => {
        const scale = 10
        const offsetX = (canvas.width - 16 * scale) / 2
        const offsetY = (canvas.height - 32 * scale) / 2
        const parts = [
            [8, 8, 8, 8, 4, 0],
            [40, 8, 8, 8, 4, 0],
            [44, 20, 4, 12, 0, 8],
            [44, 36, 4, 12, 0, 8],
            [20, 20, 8, 12, 4, 8],
            [20, 36, 8, 12, 4, 8],
            [36, 52, 4, 12, 12, 8],
            [52, 52, 4, 12, 12, 8],
            [4, 20, 4, 12, 4, 20],
            [4, 36, 4, 12, 4, 20],
            [20, 52, 4, 12, 8, 20],
            [4, 52, 4, 12, 8, 20],
        ]

        context.imageSmoothingEnabled = false

        for (const [sx, sy, sw, sh, dx, dy] of parts) {
            context.drawImage(image, sx, sy, sw, sh, offsetX + dx * scale, offsetY + dy * scale, sw * scale, sh * scale)
        }

        status.textContent = 'WebGL is unavailable; showing a 2D preview.'
        status.hidden = false
    })

    image.src = skin
}

const viewer = supportsWebGL()
    ? new skinview3d.SkinViewer({
          canvas,
          width: 300,
          height: 400,
          skin,
          enableControls: false,
      })
    : null

if (!viewer) drawPreview()

resetButton.addEventListener('click', () => {
    if (viewer) viewer.resetCameraPose()
    else drawPreview()
})

readOnlyButton.addEventListener('click', () => {
    const readOnly = readOnlyButton.getAttribute('aria-pressed') !== 'true'
    readOnlyButton.setAttribute('aria-pressed', String(readOnly))
    if (viewer) viewer.controls.enabled = !readOnly
})
