import { DirectionalLight } from 'three'
import TICKS_PER_DAY from './time-cycle.js'

const SUN_DISTANCE = 100
export const SUN_INTENSITY = 3.5

/**
 * Add the sun light to the scene and keep it in sync with the time slider.
 *
 * @param {import('three').Scene | null} scene Scene to add the sun light to. Pass null in 2D fallback mode.
 */
const setupSun = (scene = null) => {
    if (!scene) return

    const sunLight = new DirectionalLight(0xffffff, SUN_INTENSITY)
    scene.add(sunLight)

    let sunEnabled = true
    let currentTick = 0

    const updateSun = tick => {
        currentTick = tick
        const angle = ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const x = Math.cos(angle) * SUN_DISTANCE
        const y = Math.sin(angle) * SUN_DISTANCE

        sunLight.position.set(x, y, 0)
        sunLight.intensity = sunEnabled ? SUN_INTENSITY * Math.max(0, Math.sin(angle)) : 0
    }

    window.addEventListener('time-change', event => updateSun(event.detail))
    window.addEventListener('sun-change', event => {
        sunEnabled = event.detail
        updateSun(currentTick)
    })
}

export default setupSun
