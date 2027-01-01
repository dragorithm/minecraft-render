import * as skinview3d from 'skinview3d'
import createClickGuiModules from './controls/clickgui-modules.js'
import setupKeybinds from './controls/keybinds.js'
import setupAbout from './ui/dialog-about.js'
import setupClickGui from './ui/dialog-clickgui.js'
import setupModuleSettings from './ui/dialog-module-settings.js'
import setupAngles from './controls/angles.js'
import setupDownload from './viewer/download.js'
import setupFloor from './scene/floor.js'
import { applyLightDirection } from './controls/light-direction.js'
import setupRedstoneLamps from './scene/redstone-lamps.js'
import setupShadows from './scene/shadows.js'
import SolarPanel from './controls/solar-panel.js'
import RenderScheduler from './viewer/render-scheduler.js'
import setupRotation from './controls/rotation.js'
import drawSkin, { setSkinSource } from './skin/skin.js'
import setupSkinDialog from './skin/dialog-skin.js'
import setupSky from './scene/sky.js'
import setupSun from './scene/sun.js'
import RedstoneLampState from './state/redstone-lamp-state.js'
import SunState from './state/sun-state.js'
import setupTime from './controls/time.js'
import setupZoom from './controls/zoom.js'

const sun = new SunState()
const canvas = document.getElementById('skin-viewer')
const resetButton = document.getElementById('reset')
const readOnlyButton = document.getElementById('read-only')

const canCreateWebGLContext = () => {
    const testCanvas = document.createElement('canvas')
    return testCanvas.getContext('webgl2') !== null || testCanvas.getContext('webgl') !== null
}

const renderSkin3D = canCreateWebGLContext()
    ? new skinview3d.SkinViewer({
          canvas,
          width: window.innerWidth,
          height: window.innerHeight,
          zoom: 0.4,
          preserveDrawingBuffer: true,
          enableControls: false,
      })
    : null

const renderScheduler = renderSkin3D ? new RenderScheduler(renderSkin3D) : null
const requestRender = () => renderScheduler?.requestRender()

const angleControls = renderSkin3D ? setupAngles(renderSkin3D) : null
const updateAngles = angleControls?.updateAngles

const resetCamera = () => {
    renderSkin3D.resetCameraPose()
    const distance = renderSkin3D.camera.position.length()
    renderSkin3D.camera.position.set(distance, 0, 0)
    renderSkin3D.controls.update()
    updateAngles?.()
}

if (renderSkin3D) {
    renderSkin3D.globalLight.intensity = 0
    const cameraLightIntensity = renderSkin3D.cameraLight.intensity
    sun.subscribe(state => {
        renderSkin3D.cameraLight.intensity = state.enabled ? cameraLightIntensity : 0
    })
    resetCamera()
} else {
    drawSkin()
}

const sunLight = setupSun(renderSkin3D?.scene, sun)
setupSky(renderSkin3D?.scene, sun)
const floor = setupFloor(renderSkin3D?.scene, sun, requestRender)
const applyRedstoneLamps = setupRedstoneLamps(renderSkin3D?.scene, sun, requestRender)
const setShadows = setupShadows(renderSkin3D?.renderer, renderSkin3D?.scene, sunLight, floor)
requestRender()
const setTime = setupTime(sun)
sun.subscribe(requestRender)
const redstoneLamps = new RedstoneLampState()
redstoneLamps.subscribe(state => {
    applyRedstoneLamps(state.lit)
    requestRender()
})
const solarPanel = new SolarPanel(sun, redstoneLamps)
setupDownload()
const setRotation = setupRotation(renderSkin3D, requestRender)
const zoomControls = setupZoom(renderSkin3D, requestRender)

const clickGuiDialog = document.getElementById('dialog-clickgui')
const isClickGuiPressed = id => document.getElementById(id)?.getAttribute('aria-pressed') === 'true'
const openClickGui = () => {
    if (!clickGuiDialog.open) clickGuiDialog.showModal()
}

const clickGuiModules = createClickGuiModules({
    sun,
    lamps: redstoneLamps,
    solarPanel,
    setRoleVisible: visible => {
        if (renderSkin3D) {
            renderSkin3D.playerWrapper.visible = visible
            requestRender()
        } else {
            canvas.style.visibility = visible ? '' : 'hidden'
        }
    },
    applyLightDirection: name =>
        applyLightDirection(name, {
            setCameraAngles: angleControls?.setCameraAngles,
            setTime,
            setRotation,
        }),
    setFpsReducer: enabled => renderScheduler?.setEnabled(enabled),
    setShadows: enabled => {
        setShadows(enabled)
        requestRender()
    },
    setOverlayVisible: visible => document.body.classList.toggle('overlay-hidden', !visible),
    openClickGui,
    roleVisible: isClickGuiPressed('clickgui-role'),
    fpsReducerEnabled: isClickGuiPressed('clickgui-fps-reducer'),
    shadowsEnabled: isClickGuiPressed('clickgui-shadow'),
    overlayVisible: isClickGuiPressed('clickgui-overlay'),
})

const clickGuiKeybinds = setupKeybinds(clickGuiModules)
const setSkinAvailable = setupClickGui(clickGuiModules)
setupModuleSettings({
    dialog: document.getElementById('dialog-clickgui-module'),
    roots: [clickGuiDialog],
    modules: clickGuiModules,
    keybinds: clickGuiKeybinds,
})

const applySkin = async source => {
    if (renderSkin3D) {
        await renderSkin3D.loadSkin(source)
    } else {
        setSkinSource(source)
        await drawSkin()
    }
    setSkinAvailable(true)
    requestRender()
}

setupSkinDialog(applySkin)
setupAbout()

window.addEventListener('resize', () => {
    if (renderSkin3D) {
        renderSkin3D.width = window.innerWidth
        renderSkin3D.height = window.innerHeight
        requestRender()
    } else {
        drawSkin()
    }
})

resetButton.addEventListener('click', () => {
    setRotation(0)
    if (renderSkin3D) {
        resetCamera()
        zoomControls.reset()
        requestRender()
    } else drawSkin()
})

readOnlyButton.addEventListener('click', () => {
    const readOnly = readOnlyButton.getAttribute('aria-pressed') !== 'true'
    readOnlyButton.setAttribute('aria-pressed', String(readOnly))
    if (renderSkin3D) renderSkin3D.controls.enabled = !readOnly
})
