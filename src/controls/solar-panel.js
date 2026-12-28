import { sunLightFactor } from '../state/sun-state.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

export const SOLAR_PANEL_BRIGHTNESS_THRESHOLD = 0.5

/**
 * Calculate the current sunlight brightness from the shared sun state.
 *
 * @param {import('../state/sun-state.js').default} sun Current sun state.
 * @returns {number} Brightness between 0 and 1.
 */
export const sunBrightness = sun => {
    if (!sun.enabled) return 0

    const angle = ((sun.tick % TICKS_PER_DAY) / TICKS_PER_DAY) * Math.PI * 2
    return sunLightFactor(Math.sin(angle))
}

/**
 * Automatically switch the redstone lamps on when sunlight is low.
 *
 * Effects registered with subscribe() are called with this instance whenever
 * the enabled state changes. Only setEnabled() may change the state.
 *
 * @constructor
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 * @param {import('../state/redstone-lamp-state.js').default} lamps Shared redstone lamp state.
 * @param {boolean} [enabled] Whether solar control starts enabled.
 */
export default function SolarPanel(sun, lamps, enabled = true) {
    /** @type {import('../state/sun-state.js').default} */
    this.sun = sun
    /** @type {import('../state/redstone-lamp-state.js').default} */
    this.lamps = lamps
    /** @type {boolean} */
    this.enabled = enabled
    /** @type {Set<(solarPanel: SolarPanel) => void>} */
    this.effects = new Set()
    /** @type {() => void} */
    this.onSunChange = () => this.apply()

    sun.subscribe(this.onSunChange)
}

/**
 * Notify every registered effect with the current solar panel state.
 *
 * @this {SolarPanel}
 */
SolarPanel.prototype.notify = function () {
    for (const effect of this.effects) effect(this)
}

/**
 * Apply the current sunlight brightness to the redstone lamps when enabled.
 *
 * @this {SolarPanel}
 */
SolarPanel.prototype.apply = function () {
    if (!this.enabled) return
    this.lamps.setLit(sunBrightness(this.sun) < SOLAR_PANEL_BRIGHTNESS_THRESHOLD)
}

/**
 * Enable or disable automatic lamp control.
 *
 * @this {SolarPanel}
 * @param {boolean} enabled New solar panel state.
 */
SolarPanel.prototype.setEnabled = function (enabled) {
    if (enabled === this.enabled) return
    this.enabled = enabled
    if (enabled) this.apply()
    this.notify()
}

/**
 * Register an effect and run it immediately with the current state.
 *
 * @this {SolarPanel}
 * @param {(solarPanel: SolarPanel) => void} effect Callback invoked on every enable-state change.
 * @returns {() => void} Function that removes the effect.
 */
SolarPanel.prototype.subscribe = function (effect) {
    this.effects.add(effect)
    effect(this)
    return () => this.effects.delete(effect)
}
