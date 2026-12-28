import { Color, HemisphereLight, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RepeatWrapping, TextureLoader } from 'three'
import { SUN_INTENSITY, sunLightFactor } from '../state/sun-state.js'
import TICKS_PER_DAY from '../state/time-cycle.js'
import grassTop from '../../assets/grass_top.png'

const FLOOR_SIZE = 1024
export const FLOOR_Y = -32
const BLOCK_SIZE = 16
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
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 * @param {() => void} onTextureLoad Schedule a render after the floor texture loads.
 */
const setupFloor = (scene, sun, onTextureLoad = () => {}) => {
    if (!scene) return null

    const texture = new TextureLoader().load(grassTop, onTextureLoad)
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.repeat.set(FLOOR_SIZE / BLOCK_SIZE, FLOOR_SIZE / BLOCK_SIZE)
    texture.magFilter = NearestFilter
    texture.minFilter = NearestFilter

    const floor = new Mesh(new PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE), new MeshStandardMaterial({ map: texture, color: FLOOR_COLOR }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = FLOOR_Y
    scene.add(floor)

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
    })

    return floor
}

export default setupFloor
