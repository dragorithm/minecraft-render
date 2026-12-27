import { Color, HemisphereLight, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RepeatWrapping, TextureLoader } from 'three'
import { SUN_INTENSITY } from './sun.js'
import TICKS_PER_DAY from './time-cycle.js'
import grassTop from '../assets/grass_top.png'

const FLOOR_SIZE = 1024
const FLOOR_Y = -16
const BLOCK_SIZE = 16
const SKY_BOUNCE_COLOR = 0xbfe3ff
const SKY_BOUNCE_INTENSITY = 1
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
 */
const setupFloor = (scene = null) => {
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

    const skyLight = new HemisphereLight(SKY_BOUNCE_COLOR, 0x000000, SKY_BOUNCE_INTENSITY)
    scene.add(skyLight)

    const bounceLight = new HemisphereLight(0x000000, GRASS_BOUNCE_COLOR, 0)
    scene.add(bounceLight)

    let sunEnabled = true
    let currentTick = 0

    const updateBounce = tick => {
        currentTick = tick
        const angle = ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const daylight = Math.max(0, Math.sin(angle))
        skyLight.intensity = sunEnabled ? SKY_BOUNCE_INTENSITY : 0
        bounceLight.intensity = sunEnabled ? SUN_INTENSITY * GRASS_BOUNCE_MAX * GRASS_BOUNCE_STRENGTH * daylight : 0
    }

    window.addEventListener('time-change', event => updateBounce(event.detail))
    window.addEventListener('sun-change', event => {
        sunEnabled = event.detail
        updateBounce(currentTick)
    })
}

export default setupFloor
