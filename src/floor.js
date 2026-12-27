import {
    AdditiveBlending,
    CanvasTexture,
    Color,
    HemisphereLight,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    NearestFilter,
    PlaneGeometry,
    RepeatWrapping,
    TextureLoader,
} from 'three'
import { SUN_INTENSITY, sunLightFactor } from './sun-state.js'
import TICKS_PER_DAY from './time-cycle.js'
import grassTop from '../assets/grass_top.png'

const FLOOR_SIZE = 1024
const FLOOR_Y = -16
const BLOCK_SIZE = 16
const UNDER_GLOW_SIZE = 32
const UNDER_GLOW_TEXTURE_SIZE = 256
const SKY_BOUNCE_COLOR = 0xbfe3ff
const SUNSET_BOUNCE_COLOR = 0xffcfa3
const SKY_BOUNCE_DAY = new Color(SKY_BOUNCE_COLOR)
const SKY_BOUNCE_SUNSET = new Color(SUNSET_BOUNCE_COLOR)
const DAY_BOUNCE_INTENSITY = 2
const NIGHT_BOUNCE_INTENSITY = 0.5
const TWILIGHT_BOUNCE_BOOST = 2.5
const MAX_TWILIGHT_HEIGHT = 0.35
const FLOOR_COLOR = 0x555555
// Linear albedo measured from assets/grass_top.png by the physics reference model.
const GRASS_ALBEDO = [0.03932197809697427, 0.7992569198102939, 0.017535211157916116]
const GRASS_LUMINANCE = 0.2126 * GRASS_ALBEDO[0] + 0.7152 * GRASS_ALBEDO[1] + 0.0722 * GRASS_ALBEDO[2]
// Keep part of the measured chroma and damp the bounce so the green spill reads naturally.
const GRASS_BOUNCE_CHROMA = 0.3
const GRASS_BOUNCE_STRENGTH = 0.85
const GRASS_BOUNCE_ALBEDO = GRASS_ALBEDO.map(value => GRASS_LUMINANCE + (value - GRASS_LUMINANCE) * GRASS_BOUNCE_CHROMA)
const GRASS_BOUNCE_MAX = Math.max(...GRASS_BOUNCE_ALBEDO)
const GRASS_BOUNCE_COLOR = new Color(
    GRASS_BOUNCE_ALBEDO[0] / GRASS_BOUNCE_MAX,
    GRASS_BOUNCE_ALBEDO[1] / GRASS_BOUNCE_MAX,
    GRASS_BOUNCE_ALBEDO[2] / GRASS_BOUNCE_MAX,
)

/**
 * Add a grass floor and its ground bounce light below the player.
 *
 * @param {import('three').Scene | null} scene Scene to add the floor to. Pass null in 2D fallback mode.
 * @param {import('./sun-state.js').default} sun Shared sun state.
 */
const setupFloor = (scene, sun) => {
    if (!scene) return

    const texture = new TextureLoader().load(grassTop)
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.repeat.set(FLOOR_SIZE / BLOCK_SIZE, FLOOR_SIZE / BLOCK_SIZE)
    texture.magFilter = NearestFilter
    texture.minFilter = NearestFilter

    const floor = new Mesh(new PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE), new MeshStandardMaterial({ map: texture, color: FLOOR_COLOR }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = FLOOR_Y
    scene.add(floor)

    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = UNDER_GLOW_TEXTURE_SIZE
    glowCanvas.height = UNDER_GLOW_TEXTURE_SIZE
    const glowContext = glowCanvas.getContext('2d')
    const glowGradient = glowContext.createRadialGradient(
        UNDER_GLOW_TEXTURE_SIZE / 2,
        UNDER_GLOW_TEXTURE_SIZE / 2,
        0,
        UNDER_GLOW_TEXTURE_SIZE / 2,
        UNDER_GLOW_TEXTURE_SIZE / 2,
        UNDER_GLOW_TEXTURE_SIZE / 2,
    )
    glowGradient.addColorStop(0, 'rgba(215, 255, 175, 0.9)')
    glowGradient.addColorStop(0.45, 'rgba(130, 235, 105, 0.45)')
    glowGradient.addColorStop(1, 'rgba(80, 200, 80, 0)')
    glowContext.fillStyle = glowGradient
    glowContext.fillRect(0, 0, UNDER_GLOW_TEXTURE_SIZE, UNDER_GLOW_TEXTURE_SIZE)

    const underGlow = new Mesh(
        new PlaneGeometry(UNDER_GLOW_SIZE, UNDER_GLOW_SIZE),
        new MeshBasicMaterial({
            map: new CanvasTexture(glowCanvas),
            transparent: true,
            blending: AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
        }),
    )
    underGlow.rotation.x = -Math.PI / 2
    underGlow.position.y = FLOOR_Y + 0.05
    underGlow.visible = false
    scene.add(underGlow)

    const skyLight = new HemisphereLight(SKY_BOUNCE_DAY, 0x000000, DAY_BOUNCE_INTENSITY)
    scene.add(skyLight)

    const bounceLight = new HemisphereLight(0x000000, GRASS_BOUNCE_COLOR, 0)
    scene.add(bounceLight)

    sun.subscribe(state => {
        const angle = ((state.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const sunY = Math.sin(angle)
        // This cosine factor is only the horizontal grass direct-light projection.
        const daylight = Math.max(0, sunY)
        const horizon = Math.min(1, Math.max(0, 1 - sunY / MAX_TWILIGHT_HEIGHT))
        const skyGlow = sunY >= 0 ? 1 : Math.pow(sunLightFactor(sunY), 0.25)
        const warmth = horizon * Math.min(1, skyGlow * 2)
        const twilightBoost = 1 + (TWILIGHT_BOUNCE_BOOST - 1) * horizon

        skyLight.color.copy(SKY_BOUNCE_DAY).lerp(SKY_BOUNCE_SUNSET, warmth)
        skyLight.intensity = state.enabled ? Math.max(NIGHT_BOUNCE_INTENSITY, DAY_BOUNCE_INTENSITY * twilightBoost * skyGlow) : 0
        bounceLight.intensity = state.enabled ? SUN_INTENSITY * GRASS_BOUNCE_MAX * GRASS_BOUNCE_STRENGTH * daylight : 0
        underGlow.visible = state.enabled && state.underLight
    })
}

export default setupFloor
