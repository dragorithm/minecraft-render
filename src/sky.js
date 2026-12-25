import { Sky } from 'three/addons/objects/Sky.js'

const TICKS_PER_DAY = 24000

/**
 * Add the sky to the scene and keep it in sync with the time slider.
 *
 * @param {import('three').Scene | null} scene Scene to add the sky to. Pass null in 2D fallback mode.
 */
const setupSky = (scene = null) => {
    if (!scene) return

    const sky = new Sky()
    sky.scale.setScalar(1000)
    sky.material.uniforms.turbidity.value = 2
    sky.material.uniforms.rayleigh.value = 0.4
    scene.add(sky)

    const updateSky = tick => {
        const angle = ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const x = Math.cos(angle)
        const y = Math.sin(angle)
        const z = Math.cos(angle)
        sky.material.uniforms.sunPosition.value.set(x, y, z).normalize()
    }

    window.addEventListener('time-change', event => updateSky(event.detail))
}

export default setupSky
