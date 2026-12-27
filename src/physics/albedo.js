import { averageLinearColor } from './color.js'
import { readPng } from './png.js'

const grassPath = new URL('../../assets/grass_top.png', import.meta.url)
// The viewer loads skin textures at runtime, so the reference model uses a neutral skin albedo.
const REFERENCE_SKIN_ALBEDO = [0.5, 0.5, 0.5]

/**
 * Measure the bundled grass albedo and return it with the reference skin albedo.
 *
 * @returns {{ grass: number[], skin: number[] }} Linear RGB albedo values.
 */
export const measureAlbedos = () => ({
    grass: averageLinearColor(readPng(grassPath)),
    skin: REFERENCE_SKIN_ALBEDO,
})
