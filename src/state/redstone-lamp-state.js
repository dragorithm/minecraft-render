/**
 * Shared redstone lamp switch state.
 *
 * Effects registered with subscribe() are called with this instance whenever
 * the lamp state changes. Only setLit() may change the state.
 *
 * @constructor
 */
export default function RedstoneLampState() {
    /** @type {boolean} */
    this.lit = false
    /** @type {Set<(state: RedstoneLampState) => void>} */
    this.effects = new Set()
}

/**
 * Notify every registered effect with the current state.
 *
 * @this {RedstoneLampState}
 */
RedstoneLampState.prototype.notify = function () {
    for (const effect of this.effects) effect(this)
}

/**
 * Enable or disable the redstone lamps.
 *
 * @this {RedstoneLampState}
 * @param {boolean} lit New lamp state.
 */
RedstoneLampState.prototype.setLit = function (lit) {
    if (lit === this.lit) return
    this.lit = lit
    this.notify()
}

/**
 * Register an effect and run it immediately with the current state.
 *
 * @this {RedstoneLampState}
 * @param {(state: RedstoneLampState) => void} effect Callback invoked on every change.
 * @returns {() => void} Function that removes the effect.
 */
RedstoneLampState.prototype.subscribe = function (effect) {
    this.effects.add(effect)
    effect(this)
    return () => this.effects.delete(effect)
}
