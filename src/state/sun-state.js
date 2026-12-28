export const SUN_INTENSITY = 3.5

// Three.js Sky keeps lighting the sun down to this elevation (~2.3 degrees below the horizon).
const SUN_HORIZON_Y = Math.cos(1.6110731556870734)

/**
 * Convert a sun direction's vertical component into a direct-light factor.
 * The sun is fully bright at and above the horizon, then fades through the
 * same twilight band used by the sky shader before it turns off.
 *
 * @param {number} y Vertical component of the unit sun direction.
 * @returns {number} Direct-light factor between 0 and 1.
 */
export const sunLightFactor = y => {
    if (y >= 0) return 1
    if (y <= SUN_HORIZON_Y) return 0
    return 1 - y / SUN_HORIZON_Y
}

/**
 * Shared sun switch and time-of-day state.
 *
 * Effects registered with subscribe() are called with this instance whenever
 * the sun state changes. Only setEnabled() and setTick() may change the state.
 *
 * @constructor
 */
export default function SunState() {
    /** @type {boolean} */
    this.enabled = true
    /** @type {number} */
    this.tick = 0
    /** @type {boolean} */
    this.underLight = false
    /** @type {Set<(state: SunState) => void>} */
    this.effects = new Set()
}

/**
 * Notify every registered effect with the current state.
 *
 * @this {SunState}
 */
SunState.prototype.notify = function () {
    for (const effect of this.effects) effect(this)
}

/**
 * Enable or disable the sun.
 *
 * @this {SunState}
 * @param {boolean} enabled New sun state.
 */
SunState.prototype.setEnabled = function (enabled) {
    if (enabled === this.enabled) return
    this.enabled = enabled
    this.notify()
}

/**
 * Set the current time.
 *
 * @this {SunState}
 * @param {number} tick Time tick within a day.
 */
SunState.prototype.setTick = function (tick) {
    if (tick === this.tick) return
    this.tick = tick
    this.underLight = false
    this.notify()
}

/**
 * Enable or disable the under lighting used by the lighting-direction presets.
 *
 * @this {SunState}
 * @param {boolean} underLight New under-light state.
 */
SunState.prototype.setUnderLight = function (underLight) {
    if (underLight === this.underLight) return
    this.underLight = underLight
    this.notify()
}

/**
 * Register an effect and run it immediately with the current state.
 *
 * @this {SunState}
 * @param {(state: SunState) => void} effect Callback invoked on every change.
 * @returns {() => void} Function that removes the effect.
 */
SunState.prototype.subscribe = function (effect) {
    this.effects.add(effect)
    effect(this)
    return () => this.effects.delete(effect)
}
