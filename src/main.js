import * as skinview3d from 'skinview3d'
import skin from '../assets/skin.png'
import setupFloor from './floor.js'
import setupSky from './sky.js'
import setupSun from './sun.js'
import setupTime from './time.js'

const canvas = document.getElementById('skin-viewer')
const status = document.getElementById('status')
const resetButton = document.getElementById('reset')
const readOnlyButton = document.getElementById('read-only')
const angles = document.getElementById('angles')

const canCreateWebGLContext = () => {
    const testCanvas = document.createElement('canvas')
    return testCanvas.getContext('webgl2') !== null || testCanvas.getContext('webgl') !== null
}

const drawPreview = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const context = canvas.getContext('2d')
    const image = new Image()

    image.addEventListener('load', () => {
        const scale = Math.max(1, Math.floor(Math.min(canvas.width / 20, canvas.height / 40)))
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

const renderSkin3D = canCreateWebGLContext()
    ? new skinview3d.SkinViewer({
          canvas,
          width: window.innerWidth,
          height: window.innerHeight,
          skin,
          zoom: 0.4,
          enableControls: false,
      })
    : null

const updateAngles = () => {
    const yaw = (renderSkin3D.controls.getAzimuthalAngle() * 180) / Math.PI
    const pitch = ((Math.PI / 2 - renderSkin3D.controls.getPolarAngle()) * 180) / Math.PI
    angles.textContent = `yaw: ${yaw.toFixed(1)}, pitch: ${pitch.toFixed(1)}`
}

if (renderSkin3D) {
    renderSkin3D.globalLight.intensity = 0
    renderSkin3D.controls.addEventListener('change', updateAngles)
    updateAngles()
} else {
    drawPreview()
}

setupSun(renderSkin3D?.scene)
setupSky(renderSkin3D?.scene)
setupFloor(renderSkin3D?.scene)
setupTime()

window.addEventListener('resize', () => {
    if (renderSkin3D) {
        renderSkin3D.width = window.innerWidth
        renderSkin3D.height = window.innerHeight
    } else {
        drawPreview()
    }
})

resetButton.addEventListener('click', () => {
    if (renderSkin3D) {
        renderSkin3D.resetCameraPose()
        renderSkin3D.controls.update()
        updateAngles()
    } else drawPreview()
})

readOnlyButton.addEventListener('click', () => {
    const readOnly = readOnlyButton.getAttribute('aria-pressed') !== 'true'
    readOnlyButton.setAttribute('aria-pressed', String(readOnly))
    if (renderSkin3D) renderSkin3D.controls.enabled = !readOnly
})
