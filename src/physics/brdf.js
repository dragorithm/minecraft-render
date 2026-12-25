import { add, cross, dot, normalize, scale } from './math.js'

/**
 * Lambertian BRDF for a linear RGB albedo.
 *
 * @param {number[]} albedo Linear RGB albedo.
 * @returns {number[]} Linear RGB BRDF values.
 */
export const lambertianBrdf = albedo => albedo.map(value => value / Math.PI)

/**
 * Direct irradiance received by a surface from a directional sun.
 *
 * @param {number[]} normal Surface normal.
 * @param {number[]} sunDirection Unit direction from the surface towards the sun.
 * @param {number} sunIrradiance Sun irradiance normal to the rays.
 * @returns {number[]} Linear RGB irradiance.
 */
export const directIrradiance = (normal, sunDirection, sunIrradiance) => {
    const irradiance = sunIrradiance * Math.max(0, dot(normal, sunDirection))
    return [irradiance, irradiance, irradiance]
}

/**
 * Reflected radiance from a Lambertian surface for a given irradiance.
 *
 * @param {number[]} albedo Linear RGB albedo.
 * @param {number[]} irradiance Linear RGB irradiance.
 * @returns {number[]} Linear RGB radiance.
 */
export const diffuseRadiance = (albedo, irradiance) => irradiance.map((value, index) => (albedo[index] * value) / Math.PI)

/**
 * Sample a cosine-weighted direction from the hemisphere around a normal.
 *
 * @param {number[]} normal Surface normal.
 * @param {() => number} random Uniform random number generator.
 * @returns {number[]} Unit direction in world space.
 */
export const cosineHemisphereSample = (normal, random) => {
    const phi = 2 * Math.PI * random()
    const radius = Math.sqrt(random())
    const local = [Math.cos(phi) * radius, Math.sqrt(Math.max(0, 1 - radius * radius)), Math.sin(phi) * radius]
    const reference = Math.abs(normal[1]) < 0.999 ? [0, 1, 0] : [1, 0, 0]
    const tangent = normalize(cross(reference, normal))
    const bitangent = cross(normal, tangent)
    return normalize(add(add(scale(tangent, local[0]), scale(bitangent, local[2])), scale(normal, local[1])))
}
