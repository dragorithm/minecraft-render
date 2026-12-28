import { PCFShadowMap } from 'three'

const SHADOW_MAP_SIZE = 1024
const SHADOW_BOUNDS = 64
const SHADOW_NEAR = 1
const SHADOW_FAR = 500

const isShaderMesh = object => {
    if (!object.isMesh) return false
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    return materials.some(material => material?.isShaderMaterial)
}

/**
 * Configure sun shadows and return a function that toggles them.
 *
 * @param {import('three').WebGLRenderer | null} renderer Renderer to configure.
 * @param {import('three').Scene | null} scene Scene containing the shadow casters.
 * @param {import('three').DirectionalLight | null} sunLight Sun light that casts shadows.
 * @param {import('three').Mesh | null} floor Floor that receives shadows only.
 * @returns {(enabled: boolean) => void} Function that toggles shadow rendering.
 */
const setupShadows = (renderer, scene, sunLight, floor) => {
    if (!renderer || !scene || !sunLight) return () => {}

    renderer.shadowMap.type = PCFShadowMap

    sunLight.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
    sunLight.shadow.bias = -0.0005
    sunLight.shadow.normalBias = 0.05

    const shadowCamera = sunLight.shadow.camera
    shadowCamera.left = -SHADOW_BOUNDS
    shadowCamera.right = SHADOW_BOUNDS
    shadowCamera.top = SHADOW_BOUNDS
    shadowCamera.bottom = -SHADOW_BOUNDS
    shadowCamera.near = SHADOW_NEAR
    shadowCamera.far = SHADOW_FAR
    shadowCamera.up.set(0, 0, 1)
    shadowCamera.updateProjectionMatrix()

    const setEnabled = enabled => {
        renderer.shadowMap.enabled = enabled
        sunLight.castShadow = enabled

        scene.traverse(object => {
            if (!object.isMesh || isShaderMesh(object)) return

            const materials = Array.isArray(object.material) ? object.material : [object.material]
            for (const material of materials) {
                if (material) material.needsUpdate = true
            }

            if (object === floor) {
                object.castShadow = false
                object.receiveShadow = enabled
            } else {
                object.castShadow = enabled
                object.receiveShadow = enabled
            }
        })

        if (enabled) renderer.shadowMap.needsUpdate = true
    }

    setEnabled(true)
    return setEnabled
}

export default setupShadows
