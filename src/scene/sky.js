import { Sky } from 'three/addons/objects/Sky.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

const SKY_SCALE = 450000
const SKY_EXPOSURE = 1

/**
 * Add the sky to the scene and keep it in sync with the shared sun state.
 *
 * @param {import('three').Scene | null} scene Scene to add the sky to. Pass null in 2D fallback mode.
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 */
const setupSky = (scene, sun) => {
    if (!scene) return

    const sky = new Sky()
    sky.scale.setScalar(SKY_SCALE)
    sky.material.uniforms.turbidity.value = 2
    sky.material.uniforms.rayleigh.value = 1
    sky.material.fragmentShader = sky.material.fragmentShader
        .replace(
            'const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;',
            'const float sunAngularDiameterCos = 0.9995;',
        )
        .replace(
            'gl_FragColor = vec4( retColor, 1.0 );',
            `gl_FragColor = vec4( retColor * ${SKY_EXPOSURE.toFixed(1)} / ( retColor + vec3( 1.0 ) ) * sunVisible, 1.0 );`,
        )
        .replace('uniform float mieDirectionalG;', 'uniform float mieDirectionalG;\n\t\tuniform float sunVisible;')
        .replace(
            'float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );',
            'float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta ) * sunVisible;',
        )
    sky.material.uniforms.sunVisible = { value: 1 }
    sky.material.needsUpdate = true
    scene.add(sky)

    sun.subscribe(state => {
        const angle = ((state.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
        const x = Math.cos(angle)
        const y = Math.sin(angle)
        sky.material.uniforms.sunPosition.value.set(x, y, 0).normalize()
        sky.material.uniforms.sunVisible.value = state.enabled ? 1 : 0
    })
}

export default setupSky
