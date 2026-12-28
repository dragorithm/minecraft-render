import { BoxGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PointLight, TextureLoader } from 'three'
import redstoneLamp from '../../assets/redstone_lamp.png'
import redstoneLampOn from '../../assets/redstone_lamp_on.png'
import { FLOOR_Y } from './floor.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

const LAMP_SIZE = 16
const LAMP_GRID_SIZE = 3
const LAMP_LIGHT_INTENSITY = 45
const LAMP_LIGHT_COLOR = 0xffe6cc
const LAMP_LIGHT_DISTANCE = 96
const LAMP_LIGHT_DECAY = 1.1
const LAMP_DAY_SCALE = 0.3

/**
 * Add a 3 x 3 grid of redstone lamp blocks on the grass under the character.
 *
 * @param {import('three').Scene | null} scene Scene to add the lamps to. Pass null in 2D fallback mode.
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 * @param {() => void} onTextureLoad Schedule a render after a lamp texture loads.
 * @returns {(lit: boolean) => void} Function that toggles the lamp textures and lights.
 */
const setupRedstoneLamps = (scene, sun, onTextureLoad = () => {}) => {
    if (!scene) return () => {}

    const offTexture = new TextureLoader().load(redstoneLamp, onTextureLoad)
    const onTexture = new TextureLoader().load(redstoneLampOn, onTextureLoad)
    offTexture.magFilter = NearestFilter
    offTexture.minFilter = NearestFilter
    onTexture.magFilter = NearestFilter
    onTexture.minFilter = NearestFilter

    const offMaterial = new MeshStandardMaterial({ map: offTexture })
    const onMaterial = new MeshBasicMaterial({ map: onTexture, toneMapped: false })
    const geometry = new BoxGeometry(LAMP_SIZE, LAMP_SIZE, LAMP_SIZE)
    const lamps = []
    const lights = []
    const center = (LAMP_GRID_SIZE - 1) / 2

    for (let row = 0; row < LAMP_GRID_SIZE; row++) {
        for (let column = 0; column < LAMP_GRID_SIZE; column++) {
            const lamp = new Mesh(geometry, offMaterial)
            const x = (column - center) * LAMP_SIZE
            const z = (row - center) * LAMP_SIZE
            lamp.position.set(x, FLOOR_Y + LAMP_SIZE / 2, z)
            scene.add(lamp)
            lamps.push(lamp)

            const light = new PointLight(LAMP_LIGHT_COLOR, 0, LAMP_LIGHT_DISTANCE, LAMP_LIGHT_DECAY)
            light.position.set(x, FLOOR_Y + LAMP_SIZE + 0.25, z)
            scene.add(light)
            lights.push(light)
        }
    }

    let lit = false
    let lightScale = 1

    const applyLights = () => {
        for (const light of lights) light.intensity = lit ? LAMP_LIGHT_INTENSITY * lightScale : 0
    }

    sun.subscribe(state => {
        const angle = ((state.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const daylight = Math.max(0, Math.sin(angle))
        lightScale = 1 - (1 - LAMP_DAY_SCALE) * daylight
        applyLights()
    })

    return value => {
        lit = value
        for (const lamp of lamps) lamp.material = lit ? onMaterial : offMaterial
        applyLights()
    }
}

export default setupRedstoneLamps
