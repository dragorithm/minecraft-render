/**
 * One-shot viewing presets for each lighting direction.
 *
 * @typedef {object} LightDirectionPreset
 * @property {number} yaw Camera yaw in degrees.
 * @property {number} pitch Camera pitch in degrees.
 * @property {number} tick Sun time tick.
 * @property {number} rotation Character rotation in degrees.
 */

/** @type {Record<string, LightDirectionPreset>} */
export const LIGHT_DIRECTIONS = {
    FrontLighting: { yaw: 0, pitch: 0, tick: 0, rotation: 0 },
    'Front-SideLighting': { yaw: 45, pitch: 0, tick: 0, rotation: 0 },
    SideLighting: { yaw: 90, pitch: 0, tick: 0, rotation: 45 },
    Backlighting: { yaw: 180, pitch: 5, tick: 500, rotation: 180 },
    TopLighting: { yaw: 0, pitch: 20, tick: 6000, rotation: 0 },
    UnderLighting: { yaw: 0, pitch: -20, tick: 18000, rotation: 0 },
}

/**
 * Apply one lighting-direction preset to the camera, sun, and character.
 *
 * @param {string} name Preset name.
 * @param {object} controls Control setters.
 * @param {(yaw: number, pitch: number) => void} [controls.setCameraAngles] Set the camera yaw and pitch.
 * @param {(tick: number) => void} controls.setTime Set the sun time.
 * @param {(rotation: number) => void} controls.setRotation Set the character rotation.
 * @returns {boolean} Whether the preset was found and applied.
 */
export const applyLightDirection = (name, { setCameraAngles, setTime, setRotation }) => {
    const preset = LIGHT_DIRECTIONS[name]
    if (!preset) return false

    setTime(preset.tick)
    setCameraAngles?.(preset.yaw, preset.pitch)
    setRotation(preset.rotation)
    return true
}
