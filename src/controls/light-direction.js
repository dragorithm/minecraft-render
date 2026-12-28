import { parseTimeToTick } from '../state/time-of-day.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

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

// The sun elevation adds a vertical light component, so the camera needs a
// matching downward pitch offset to keep the cast shadow visible around the body.
const shadowVisibilityPitchOffset = 22.5
const shadowVisibilityYaw = 20
const widerShadowVisibilityYaw = 30
const topLightingPitch = 20
const underLightingPitch = -20

const frontLightingTick = parseTimeToTick('06:30')
const sideLightingTick = parseTimeToTick('07:55')
const backlightingTick = parseTimeToTick('17:30')

const sunElevationDegrees = tick => {
    const angle = (tick / TICKS_PER_DAY) * Math.PI * 2
    return (Math.asin(Math.sin(angle)) * 180) / Math.PI
}

const frontLightingPitch = sunElevationDegrees(frontLightingTick) + shadowVisibilityPitchOffset
const backlightingPitch = sunElevationDegrees(backlightingTick) + shadowVisibilityPitchOffset

/**
 * Named lighting-direction presets.
 *
 * @type {Map<string, LightDirectionPreset>}
 */
export const LIGHT_DIRECTIONS = new Map([
    ['FrontLighting', new LightDirectionPreset(shadowVisibilityYaw, frontLightingPitch, frontLightingTick, 0)],
    ['Front-SideLighting', new LightDirectionPreset(0, 0, parseTimeToTick('09:00'), 45)],
    ['SideLighting', new LightDirectionPreset(90, frontLightingPitch, sideLightingTick, 45)],
    ['Backlighting', new LightDirectionPreset(widerShadowVisibilityYaw, backlightingPitch, backlightingTick, 0)],
    ['TopLighting', new LightDirectionPreset(0, topLightingPitch, parseTimeToTick('12:00'), 0)],
    ['UnderLighting', new LightDirectionPreset(0, underLightingPitch, parseTimeToTick('00:00'), 0)],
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
