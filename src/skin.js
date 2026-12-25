const canvas = document.getElementById('skin-viewer')
const status = document.getElementById('status')

let skinSource = null

/**
 * Replace the skin used by the 2D fallback renderer.
 *
 * @param {string} source Image URL or data URL.
 */
export const setSkinSource = source => {
    skinSource = source
}

/**
 * Draw the skin in 2D when WebGL is unavailable.
 */
const drawSkin = async () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const context = canvas.getContext('2d')
    if (skinSource === null) {
        context.clearRect(0, 0, canvas.width, canvas.height)
        status.textContent = 'WebGL is unavailable. Load a skin with the Skin button.'
        status.hidden = false
        return
    }

    const image = new Image()

    await new Promise((resolve, reject) => {
        image.addEventListener('load', resolve, { once: true })
        image.addEventListener('error', () => reject(new Error('Failed to load skin image')), { once: true })
        image.src = skinSource
    })

    const scale = Math.max(1, Math.floor(Math.min(canvas.width / 20, canvas.height / 40)))
    const offsetX = (canvas.width - 16 * scale) / 2
    const offsetY = (canvas.height - 32 * scale) / 2
    const parts = [
        [8, 8, 8, 8, 4, 0],
        [40, 8, 8, 8, 4, 0],
        [44, 20, 4, 12, 0, 8],
        [44, 36, 4, 12, 0, 8],
        [20, 20, 8, 12, 4, 8],
        [20, 36, 8, 12, 4, 8],
        [36, 52, 4, 12, 12, 8],
        [52, 52, 4, 12, 12, 8],
        [4, 20, 4, 12, 4, 20],
        [4, 36, 4, 12, 4, 20],
        [20, 52, 4, 12, 8, 20],
        [4, 52, 4, 12, 8, 20],
    ]

    context.imageSmoothingEnabled = false

    for (const [sx, sy, sw, sh, dx, dy] of parts) {
        context.drawImage(image, sx, sy, sw, sh, offsetX + dx * scale, offsetY + dy * scale, sw * scale, sh * scale)
    }

    status.textContent = 'WebGL is unavailable; showing a 2D preview.'
    status.hidden = false
}

export default drawSkin
