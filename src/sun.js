import { DirectionalLight } from 'three'

const TICKS_PER_DAY = 24000
const SUN_DISTANCE = 100
const SUN_INTENSITY = 3.5

const timeSlider = document.getElementById('time')
const timeLabel = document.getElementById('time-label')

/**
 * Convert a tick value into a 24-hour time string.
 *
 * @param {number} tick Tick value within a day.
 * @returns {string} Time formatted as HH:MM.
 */
const formatTime = tick => {
    const totalMinutes = (6 * 60 + (tick / 1000) * 60) % (24 * 60)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = Math.floor(totalMinutes % 60)
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Add the sun light to the scene and connect the time slider to it.
 *
 * @param {import('three').Scene | null} scene Scene to add the sun light to. Pass null in 2D fallback mode.
 */
const setupSun = (scene = null) => {
    const sunLight = scene ? new DirectionalLight(0xffffff, SUN_INTENSITY) : null

    if (scene) scene.add(sunLight)

    const updateSun = tick => {
        const angle = ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const x = Math.cos(angle) * SUN_DISTANCE
        const y = Math.sin(angle) * SUN_DISTANCE
        const z = Math.cos(angle) * SUN_DISTANCE

        timeLabel.textContent = formatTime(tick)

        if (sunLight) {
            sunLight.position.set(x, y, z)
            sunLight.intensity = SUN_INTENSITY * Math.max(0, Math.sin(angle))
        }
    }

    timeSlider.addEventListener('input', () => updateSun(Number(timeSlider.value)))
    updateSun(Number(timeSlider.value))
}

export default setupSun
