import { DirectionalLight } from 'three'
import { SUN_INTENSITY } from './sun-state.js'
import TICKS_PER_DAY from './time-cycle.js'

const SUN_DISTANCE = 100

/**
 * Add the sun light to the scene and keep it in sync with the shared sun state.
 *
 * @param {import('three').Scene | null} scene Scene to add the sun light to. Pass null in 2D fallback mode.
 * @param {import('./sun-state.js').default} sun Shared sun state.
 */
const setupSun = (scene, sun) => {
    if (!scene) return

    const sunLight = new DirectionalLight(0xffffff, SUN_INTENSITY)
    scene.add(sunLight)

    sun.subscribe(state => {
        const angle = ((state.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const x = Math.cos(angle) * SUN_DISTANCE
        const y = Math.sin(angle) * SUN_DISTANCE

        sunLight.position.set(x, y, 0)
        sunLight.intensity = state.enabled ? SUN_INTENSITY * Math.max(0, Math.sin(angle)) : 0
    })
}

export default setupSun
