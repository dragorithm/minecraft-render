import { Color, DirectionalLight } from 'three'
import { SUN_INTENSITY, sunLightFactor } from '../state/sun-state.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

const SUN_DISTANCE = 100
const SUN_DAY_COLOR = new Color(0xffffff)
const SUNSET_SUN_COLOR = new Color(0xffb56d)
const SUNSET_SUN_DIM = 0.65
const MAX_TWILIGHT_HEIGHT = 0.35

/**
 * Add the sun light to the scene and keep it in sync with the shared sun state.
 *
 * @param {import('three').Scene | null} scene Scene to add the sun light to. Pass null in 2D fallback mode.
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 */
const setupSun = (scene, sun) => {
    if (!scene) return null

    const sunLight = new DirectionalLight(0xffffff, SUN_INTENSITY)
    scene.add(sunLight)

    sun.subscribe(state => {
        const angle = ((state.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const sunY = Math.sin(angle)
        const x = Math.cos(angle) * SUN_DISTANCE
        const y = sunY * SUN_DISTANCE
        const horizon = Math.min(1, Math.max(0, 1 - sunY / MAX_TWILIGHT_HEIGHT))

        sunLight.position.set(x, y, 0)
        sunLight.color.copy(SUN_DAY_COLOR).lerp(SUNSET_SUN_COLOR, horizon)
        sunLight.intensity = state.enabled ? SUN_INTENSITY * sunLightFactor(sunY) * (1 - SUNSET_SUN_DIM * horizon) : 0
    })

    return sunLight
}

export default setupSun
