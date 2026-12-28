import { parseTimeToTick } from '../state/time-of-day.js'

/**
 * One-shot viewing preset for a lighting direction.
 *
 * @constructor
 * @param {number} yawDegrees Camera yaw in degrees.
 * @param {number} pitchDegrees Camera pitch in degrees.
 * @param {number} sunTick Sun time tick.
 * @param {number} rotationDegrees Character rotation in degrees.
 */
export default function LightDirectionPreset(yawDegrees, pitchDegrees, sunTick, rotationDegrees) {
    /** @type {number} */
    this.yawDegrees = yawDegrees
    /** @type {number} */
    this.pitchDegrees = pitchDegrees
    /** @type {number} */
    this.sunTick = sunTick
    /** @type {number} */
    this.rotationDegrees = rotationDegrees
}

/**
 * Apply this preset to the camera, sun, and character.
 *
 * @this {LightDirectionPreset}
 * @param {object} controls Control setters.
 * @param {(yaw: number, pitch: number) => void} [controls.setCameraAngles] Set the camera yaw and pitch.
 * @param {(tick: number) => void} controls.setTime Set the sun time.
 * @param {(rotation: number) => void} controls.setRotation Set the character rotation.
 */
LightDirectionPreset.prototype.apply = function ({ setCameraAngles, setTime, setRotation }) {
    setTime(this.sunTick)
    setCameraAngles?.(this.yawDegrees, this.pitchDegrees)
    setRotation(this.rotationDegrees)
}

/**
 * Named lighting-direction presets.
 *
 * @type {Map<string, LightDirectionPreset>}
 */
export const LIGHT_DIRECTIONS = new Map([
    ['FrontLighting', new LightDirectionPreset(0, 0, parseTimeToTick('06:00'), 0)],
    ['Front-SideLighting', new LightDirectionPreset(45, 0, parseTimeToTick('06:00'), 0)],
    ['SideLighting', new LightDirectionPreset(90, 0, parseTimeToTick('06:00'), 45)],
    ['Backlighting', new LightDirectionPreset(180, 5, parseTimeToTick('06:30'), 180)],
    ['TopLighting', new LightDirectionPreset(0, 20, parseTimeToTick('12:00'), 0)],
    ['UnderLighting', new LightDirectionPreset(0, -20, parseTimeToTick('00:00'), 0)],
])

/**
 * Apply a lighting-direction preset.
 *
 * @param {string} name Preset name.
 * @param {object} controls Control setters.
 * @param {(yaw: number, pitch: number) => void} [controls.setCameraAngles] Set the camera yaw and pitch.
 * @param {(tick: number) => void} controls.setTime Set the sun time.
 * @param {(rotation: number) => void} controls.setRotation Set the character rotation.
 * @returns {boolean} Whether the preset was found and applied.
 */
export const applyLightDirection = (name, controls) => {
    const preset = LIGHT_DIRECTIONS.get(name)
    if (!preset) return false

    preset.apply(controls)
    return true
}
