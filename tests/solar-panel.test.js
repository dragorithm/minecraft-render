import test from 'node:test'
import assert from 'node:assert/strict'
import SolarPanel, { SOLAR_PANEL_BRIGHTNESS_THRESHOLD, sunBrightness } from '../src/controls/solar-panel.js'
import RedstoneLampState from '../src/state/redstone-lamp-state.js'
import SunState from '../src/state/sun-state.js'

const createPanel = enabled => {
    const sun = new SunState()
    const lamps = new RedstoneLampState()
    const panel = new SolarPanel(sun, lamps, enabled)
    return { sun, lamps, panel }
}

test('calculates brightness from sun elevation and the sun switch', () => {
    const sun = new SunState()
    sun.setTick(6000)
    assert.equal(sunBrightness(sun), 1)

    sun.setTick(12000)
    assert.equal(sunBrightness(sun), 1)

    sun.setTick(18000)
    assert.equal(sunBrightness(sun), 0)

    sun.setTick(6000)
    sun.setEnabled(false)
    assert.equal(sunBrightness(sun), 0)
})

test('switches lamps according to brightness rather than raw time', () => {
    const { sun, lamps, panel } = createPanel()

    assert.equal(panel.enabled, true)
    assert.equal(SOLAR_PANEL_BRIGHTNESS_THRESHOLD, 0.5)
    assert.equal(lamps.lit, false)

    sun.setTick(12050)
    assert.equal(lamps.lit, false)

    sun.setTick(12100)
    assert.equal(lamps.lit, true)

    sun.setTick(6000)
    assert.equal(lamps.lit, false)

    sun.setTick(18000)
    assert.equal(lamps.lit, true)
})

test('treats a disabled sun as zero brightness and restores automatic control', () => {
    const { sun, lamps } = createPanel()
    sun.setTick(6000)
    assert.equal(lamps.lit, false)

    sun.setEnabled(false)
    assert.equal(lamps.lit, true)

    sun.setEnabled(true)
    assert.equal(lamps.lit, false)
})

test('leaves lamps under manual control while disabled', () => {
    const { sun, lamps, panel } = createPanel()
    panel.setEnabled(false)

    sun.setTick(18000)
    assert.equal(lamps.lit, false)

    lamps.setLit(true)
    sun.setTick(6000)
    assert.equal(lamps.lit, true)

    sun.setTick(18000)
    lamps.setLit(false)
    assert.equal(lamps.lit, false)
})

test('applies the current brightness immediately when re-enabled', () => {
    const { sun, lamps, panel } = createPanel()
    panel.setEnabled(false)
    sun.setTick(18000)
    assert.equal(lamps.lit, false)

    panel.setEnabled(true)
    assert.equal(lamps.lit, true)
})

test('notifies when the enabled state changes and ignores repeated values', () => {
    const { panel } = createPanel()
    const seen = []
    panel.subscribe(state => seen.push(state.enabled))

    assert.deepEqual(seen, [true])

    panel.setEnabled(true)
    assert.deepEqual(seen, [true])

    panel.setEnabled(false)
    assert.deepEqual(seen, [true, false])

    panel.setEnabled(true)
    assert.deepEqual(seen, [true, false, true])
})
