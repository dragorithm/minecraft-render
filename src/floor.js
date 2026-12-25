import { HemisphereLight, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RepeatWrapping, TextureLoader } from 'three'
import grassTop from '../assets/grass_top.png'

const FLOOR_SIZE = 1024
const FLOOR_Y = -16
const BLOCK_SIZE = 16
const SKY_BOUNCE_COLOR = 0xbfe3ff
const GROUND_BOUNCE_COLOR = 0x4f8f3f
const BOUNCE_INTENSITY = 1
const FLOOR_COLOR = 0x555555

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

    const bounceLight = new HemisphereLight(SKY_BOUNCE_COLOR, GROUND_BOUNCE_COLOR, BOUNCE_INTENSITY)
    scene.add(bounceLight)
}

export default setupFloor
