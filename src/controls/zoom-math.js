/**
 * Compute the zoom multiplier represented by a camera distance.
 *
 * @param {number} baseDistance Default camera distance.
 * @param {number} distance Current camera distance.
 * @returns {number} Zoom relative to the default view.
 */
export const zoomForDistance = (baseDistance, distance) => baseDistance / distance

/**
 * Compute the camera distance needed for a target zoom.
 *
 * @param {number} zoom Desired zoom multiplier.
 * @param {number} baseDistance Default camera distance.
 * @returns {number} Camera distance to apply.
 */
export const distanceForZoom = (zoom, baseDistance) => baseDistance / zoom

/**
 * Compute camera clipping planes that keep the scene visible at any distance.
 *
 * @param {number} distance Current camera distance.
 * @returns {{ near: number, far: number }} Camera clipping planes.
 */
export const clippingPlanesFor = distance => ({
    near: Math.max(distance / 1000, 0.001),
    far: Math.max(distance * 100, 1000),
})

/**
 * Format a zoom multiplier as a compact floating-point number.
 *
 * @param {number} zoom Zoom multiplier to display.
 * @returns {string} Formatted number with up to four significant digits.
 */
export const formatZoom = zoom => String(Number(zoom.toPrecision(4)))
