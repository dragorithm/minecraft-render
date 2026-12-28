/**
 * Compute the effective zoom multiplier from the camera's projection zoom and distance.
 *
 * @param {number} projectionZoom Camera projection zoom.
 * @param {number} baseDistance Default camera distance.
 * @param {number} distance Current camera distance.
 * @returns {number} Effective zoom relative to the default view.
 */
export const effectiveZoom = (projectionZoom, baseDistance, distance) => (projectionZoom * baseDistance) / distance

/**
 * Compute the projection zoom needed for a target effective zoom.
 *
 * @param {number} targetZoom Desired effective zoom multiplier.
 * @param {number} baseDistance Default camera distance.
 * @param {number} distance Current camera distance.
 * @returns {number} Camera projection zoom to apply.
 */
export const projectionZoomFor = (targetZoom, baseDistance, distance) => (targetZoom * distance) / baseDistance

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
