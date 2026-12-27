export const SUN_INTENSITY = 3.5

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
