import { averageLinearColor } from './color.js'
import { readPng } from './png.js'

const grassPath = new URL('../../assets/grass_top.png', import.meta.url)
const skinPath = new URL('../../assets/skin.png', import.meta.url)

/**
 * Measure the linear RGB albedo of the bundled textures.
 *
 * @returns {{ grass: number[], skin: number[] }} Linear RGB albedo values.
 */
export const measureAlbedos = () => ({
    grass: averageLinearColor(readPng(grassPath)),
    skin: averageLinearColor(readPng(skinPath)),
})
