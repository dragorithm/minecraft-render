import { diffuseRadiance, directIrradiance } from './brdf.js'
import { scaleColor } from './color.js'

/**
 * Direct irradiance received by the horizontal grass plane as linear RGB.
 *
 * @param {number[]} sunDirection Unit direction towards the sun.
 * @param {number} sunIrradiance Sun irradiance normal to the rays.
 * @returns {number[]} Linear RGB irradiance.
 */
export const grassDirectIrradiance = (sunDirection, sunIrradiance) => directIrradiance([0, 1, 0], sunDirection, sunIrradiance)

/**
 * Radiance leaving an infinite uniform Lambertian grass plane.
 *
 * @param {number[]} grassAlbedo Linear RGB grass albedo.
 * @param {number[]} sunDirection Unit direction towards the sun.
 * @param {number} sunIrradiance Sun irradiance normal to the rays.
 * @returns {number[]} Linear RGB radiance.
 */
export const grassRadiance = (grassAlbedo, sunDirection, sunIrradiance) =>
    diffuseRadiance(grassAlbedo, grassDirectIrradiance(sunDirection, sunIrradiance))

/**
 * Indirect irradiance on an unoccluded vertical surface above an infinite
 * uniform Lambertian grass plane. The lower hemisphere supplies half of the
 * cosine-weighted integral, giving pi / 2 times the grass radiance.
 *
 * @param {number[]} grassRadianceValue Linear RGB grass radiance.
 * @returns {number[]} Linear RGB irradiance.
 */
export const verticalIndirectIrradiance = grassRadianceValue => scaleColor(grassRadianceValue, Math.PI / 2)

/**
 * Indirect radiance leaving an unoccluded vertical Lambertian surface above
 * an infinite uniform grass plane.
 *
 * @param {number[]} faceAlbedo Linear RGB albedo of the vertical surface.
 * @param {number[]} grassRadianceValue Linear RGB grass radiance.
 * @returns {number[]} Linear RGB radiance.
 */
export const verticalIndirectRadiance = (faceAlbedo, grassRadianceValue) =>
    diffuseRadiance(faceAlbedo, verticalIndirectIrradiance(grassRadianceValue))
