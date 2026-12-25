import * as skinview3d from 'skinview3d'
import skin from '../assets/skin.png'
import setupFloor from './floor.js'
import drawSkin from './skin.js'
import setupSky from './sky.js'
import setupSun from './sun.js'
import setupTime from './time.js'

const canvas = document.getElementById('skin-viewer')
const resetButton = document.getElementById('reset')
const readOnlyButton = document.getElementById('read-only')
const angles = document.getElementById('angles')

const canCreateWebGLContext = () => {
    const testCanvas = document.createElement('canvas')
    return testCanvas.getContext('webgl2') !== null || testCanvas.getContext('webgl') !== null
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
    drawSkin()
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
        drawSkin()
    }
})

resetButton.addEventListener('click', () => {
    if (renderSkin3D) {
        renderSkin3D.resetCameraPose()
        renderSkin3D.controls.update()
        updateAngles()
    } else drawSkin()
})

readOnlyButton.addEventListener('click', () => {
    const readOnly = readOnlyButton.getAttribute('aria-pressed') !== 'true'
    readOnlyButton.setAttribute('aria-pressed', String(readOnly))
    if (renderSkin3D) renderSkin3D.controls.enabled = !readOnly
})
