import { cosineHemisphereSample, diffuseRadiance, directIrradiance } from './brdf.js'
import { addColor, greenSpill, multiplyColor, scaleColor, zeroColor } from './color.js'
import { add, scale } from './math.js'
import { sunLightFactor } from '../state/sun-state.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

export { TICKS_PER_DAY }
export const METERS_PER_UNIT = 1.8 / 32
export const SUN_IRRADIANCE = 1000
export const DEFAULT_SAMPLES = 8192
export const DEFAULT_MAX_BOUNCES = 3

const RAY_EPSILON = 1e-7

const boxFromUnits = (center, half, albedo) => ({
    center: center.map(value => value * METERS_PER_UNIT),
    half: half.map(value => value * METERS_PER_UNIT),
    albedo,
})

const probeFromUnits = (position, normal, albedo) => ({
    position: position.map(value => value * METERS_PER_UNIT),
    normal,
    albedo,
})

/**
 * Create the sun direction for a tick using the same day cycle as the viewer.
 *
 * @param {number} tick Time tick.
 * @returns {number[]} Unit direction towards the sun.
 */
export const sunDirectionFromTick = tick => {
    const angle = ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
    return [Math.cos(angle), Math.sin(angle), 0]
}

/**
 * Create the simplified character boxes with the character facing +x.
 *
 * @param {number[]} skinAlbedo Linear RGB skin albedo.
 * @returns {object[]} Boxes in world coordinates.
 */
export const createCharacterBoxes = skinAlbedo => [
    boxFromUnits([0, 28, 0], [4, 4, 4], skinAlbedo), // head
    boxFromUnits([0, 18, 0], [2, 6, 4], skinAlbedo), // torso
    boxFromUnits([0, 18, -6], [2, 6, 2], skinAlbedo), // right arm
    boxFromUnits([0, 18, 6], [2, 6, 2], skinAlbedo), // left arm
    boxFromUnits([0, 6, -2], [2, 6, 2], skinAlbedo), // right leg
    boxFromUnits([0, 6, 2], [2, 6, 2], skinAlbedo), // left leg
]

/**
 * Create reference probe points on the character's surfaces.
 *
 * @param {number[]} skinAlbedo Linear RGB skin albedo.
 * @returns {object[]} Named surface probes.
 */
export const createProbes = skinAlbedo => [
    { name: 'front', ...probeFromUnits([2, 18, 0], [1, 0, 0], skinAlbedo) },
    { name: 'back', ...probeFromUnits([-2, 18, 0], [-1, 0, 0], skinAlbedo) },
    { name: 'side', ...probeFromUnits([0, 18, 4], [0, 0, 1], skinAlbedo) },
    { name: 'leg-back', ...probeFromUnits([-2, 6, -2], [-1, 0, 0], skinAlbedo) },
]

/**
 * Create the simplified physical reference scene for a tick.
 *
 * @param {object} options Scene options.
 * @param {number[]} options.grassAlbedo Linear RGB grass albedo.
 * @param {number[]} options.skinAlbedo Linear RGB skin albedo.
 * @param {number} options.tick Time tick.
 * @param {object[]} [options.boxes] Optional character boxes.
 * @returns {object} Reference scene.
 */
export const createScene = ({ grassAlbedo, skinAlbedo, tick, boxes = createCharacterBoxes(skinAlbedo) }) => {
    const sunDirection = sunDirectionFromTick(tick)
    return {
        boxes,
        grassAlbedo,
        sunDirection,
        sunIrradiance: SUN_IRRADIANCE * sunLightFactor(sunDirection[1]),
    }
}

const rayBox = (origin, direction, box) => {
    let tMin = -Infinity
    let tMax = Infinity
    let hitNormal = null

    for (let axis = 0; axis < 3; axis++) {
        const center = box.center[axis]
        const half = box.half[axis]
        const min = center - half
        const max = center + half
        const value = direction[axis]

        if (Math.abs(value) < 1e-12) {
            if (origin[axis] < min || origin[axis] > max) return null
            continue
        }

        let t1 = (min - origin[axis]) / value
        let t2 = (max - origin[axis]) / value
        if (t1 > t2) {
            const temporary = t1
            t1 = t2
            t2 = temporary
        }

        if (t1 > tMin) {
            tMin = t1
            const sign = value > 0 ? -1 : 1
            hitNormal = [0, 0, 0]
            hitNormal[axis] = sign
        }
        if (t2 < tMax) tMax = t2
        if (tMin > tMax) return null
    }

    if (tMax < 0 || tMin < RAY_EPSILON) return null
    return { t: tMin, normal: hitNormal }
}

const intersectScene = (origin, direction, scene) => {
    let nearest = null

    for (const box of scene.boxes) {
        const hit = rayBox(origin, direction, box)
        if (hit && (!nearest || hit.t < nearest.t)) {
            nearest = { t: hit.t, normal: hit.normal, albedo: box.albedo, kind: 'box' }
        }
    }

    if (direction[1] < -1e-12) {
        const t = -origin[1] / direction[1]
        if (t > RAY_EPSILON && (!nearest || t < nearest.t)) {
            nearest = { t, normal: [0, 1, 0], albedo: scene.grassAlbedo, kind: 'ground' }
        }
    }

    if (!nearest) return null
    nearest.point = add(origin, scale(direction, nearest.t))
    return nearest
}

const sunVisible = (point, normal, boxes, sunDirection) => {
    const origin = add(point, scale(normal, RAY_EPSILON * 10))
    for (const box of boxes) {
        if (rayBox(origin, sunDirection, box)) return false
    }
    return true
}

const tracePath = (origin, direction, scene, random, depth) => {
    const hit = intersectScene(origin, direction, scene)
    if (!hit) return zeroColor()

    let result = zeroColor()
    if (scene.sunIrradiance > 0 && sunVisible(hit.point, hit.normal, scene.boxes, scene.sunDirection)) {
        result = diffuseRadiance(hit.albedo, directIrradiance(hit.normal, scene.sunDirection, scene.sunIrradiance))
    }

    if (depth <= 0) return result

    const bounceDirection = cosineHemisphereSample(hit.normal, random)
    const bounceOrigin = add(hit.point, scale(hit.normal, RAY_EPSILON * 10))
    const incoming = tracePath(bounceOrigin, bounceDirection, scene, random, depth - 1)
    return addColor(result, multiplyColor(hit.albedo, incoming))
}

/**
 * Create a deterministic uniform random number generator.
 *
 * @param {number} seed Seed value.
 * @returns {() => number} Random number generator in [0, 1).
 */
export const createRandom = (seed = 1) => {
    let state = seed >>> 0
    return () => {
        state += 0x6d2b79f5
        let value = state
        value = Math.imul(value ^ (value >>> 15), value | 1)
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    }
}

/**
 * Evaluate direct and indirect lighting at a surface probe with Monte Carlo
 * path tracing of the diffuse rendering equation.
 *
 * @param {object} probe Surface probe with position, normal, and albedo.
 * @param {object} scene Reference scene.
 * @param {object} [options] Sampling options.
 * @returns {object} Direct/indirect irradiance, radiance, and green spill.
 */
export const computeProbe = (probe, scene, options = {}) => {
    const { samples = DEFAULT_SAMPLES, maxBounces = DEFAULT_MAX_BOUNCES, seed = 1 } = options
    const random = createRandom(seed)
    const origin = add(probe.position, scale(probe.normal, RAY_EPSILON * 10))

    let directE = zeroColor()
    if (scene.sunIrradiance > 0 && sunVisible(probe.position, probe.normal, scene.boxes, scene.sunDirection)) {
        directE = directIrradiance(probe.normal, scene.sunDirection, scene.sunIrradiance)
    }

    let indirectE = zeroColor()
    for (let sample = 0; sample < samples; sample++) {
        const direction = cosineHemisphereSample(probe.normal, random)
        const incoming = tracePath(origin, direction, scene, random, maxBounces)
        indirectE = addColor(indirectE, scaleColor(incoming, Math.PI / samples))
    }

    const totalE = addColor(directE, indirectE)
    const directRadiance = diffuseRadiance(probe.albedo, directE)
    const indirectRadiance = diffuseRadiance(probe.albedo, indirectE)
    const totalRadiance = diffuseRadiance(probe.albedo, totalE)

    return {
        directIrradiance: directE,
        indirectIrradiance: indirectE,
        totalIrradiance: totalE,
        directRadiance,
        indirectRadiance,
        totalRadiance,
        indirectGreenSpill: greenSpill(indirectRadiance),
        totalGreenSpill: greenSpill(totalRadiance),
    }
}
