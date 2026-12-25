import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]
const CHANNELS = new Map([
    [0, 1],
    [2, 3],
    [3, 1],
    [4, 2],
    [6, 4],
])

const paeth = (a, b, c) => {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    if (pa <= pb && pa <= pc) return a
    if (pb <= pc) return b
    return c
}

/**
 * Decode a non-interlaced 8-bit PNG into RGBA pixels.
 *
 * @param {Buffer} bytes PNG file bytes.
 * @returns {{ width: number, height: number, data: Uint8Array }} Decoded image.
 */
export const decodePng = bytes => {
    for (let i = 0; i < SIGNATURE.length; i++) {
        if (bytes[i] !== SIGNATURE[i]) throw new Error('Invalid PNG signature')
    }

    let width = 0
    let height = 0
    let bitDepth = 0
    let colorType = 0
    let interlace = 0
    let palette = null
    let transparency = null
    const idat = []

    for (let offset = 8; offset < bytes.length;) {
        const length = bytes.readUInt32BE(offset)
        const type = bytes.toString('ascii', offset + 4, offset + 8)
        const data = bytes.subarray(offset + 8, offset + 8 + length)
        offset += 12 + length

        if (type === 'IHDR') {
            width = data.readUInt32BE(0)
            height = data.readUInt32BE(4)
            bitDepth = data[8]
            colorType = data[9]
            interlace = data[12]
        } else if (type === 'PLTE') {
            palette = data
        } else if (type === 'tRNS') {
            transparency = data
        } else if (type === 'IDAT') {
            idat.push(data)
        } else if (type === 'IEND') {
            break
        }
    }

    if (bitDepth !== 8 || interlace !== 0) throw new Error('Only non-interlaced 8-bit PNG files are supported')
    const channels = CHANNELS.get(colorType)
    if (!channels) throw new Error(`Unsupported PNG color type: ${colorType}`)

    const raw = inflateSync(Buffer.concat(idat))
    const stride = width * channels
    const pixels = Buffer.alloc(height * stride)
    let input = 0

    for (let y = 0; y < height; y++) {
        const filter = raw[input++]
        for (let x = 0; x < stride; x++) {
            const value = raw[input++]
            const left = x >= channels ? pixels[y * stride + x - channels] : 0
            const up = y > 0 ? pixels[(y - 1) * stride + x] : 0
            const upLeft = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0
            let prediction = 0
            if (filter === 1) prediction = left
            else if (filter === 2) prediction = up
            else if (filter === 3) prediction = (left + up) >> 1
            else if (filter === 4) prediction = paeth(left, up, upLeft)
            else if (filter !== 0) throw new Error(`Unsupported PNG filter: ${filter}`)
            pixels[y * stride + x] = (value + prediction) & 0xff
        }
    }

    const data = new Uint8Array(width * height * 4)
    for (let i = 0; i < width * height; i++) {
        if (colorType === 3) {
            const index = pixels[i]
            data[i * 4] = palette[index * 3]
            data[i * 4 + 1] = palette[index * 3 + 1]
            data[i * 4 + 2] = palette[index * 3 + 2]
            data[i * 4 + 3] = transparency && index < transparency.length ? transparency[index] : 255
        } else if (colorType === 0) {
            const value = pixels[i]
            data.set([value, value, value, 255], i * 4)
        } else if (colorType === 2) {
            data.set([pixels[i * 3], pixels[i * 3 + 1], pixels[i * 3 + 2], 255], i * 4)
        } else if (colorType === 4) {
            const value = pixels[i * 2]
            data.set([value, value, value, pixels[i * 2 + 1]], i * 4)
        } else {
            data.set(pixels.subarray(i * 4, i * 4 + 4), i * 4)
        }
    }

    return { width, height, data }
}

/**
 * Read and decode a PNG file.
 *
 * @param {string | URL} path Path or URL to the PNG file.
 * @returns {{ width: number, height: number, data: Uint8Array }} Decoded image.
 */
export const readPng = path => decodePng(readFileSync(path))
