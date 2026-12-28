import test from 'node:test'
import assert from 'node:assert/strict'
import SunState, { sunLightFactor } from '../src/state/sun-state.js'

test('starts enabled at tick zero and calls subscribers immediately', () => {
    const sun = new SunState()
    const seen = []

    const unsubscribe = sun.subscribe(state => seen.push(state))

    assert.equal(sun.enabled, true)
    assert.equal(sun.tick, 0)
    assert.equal(seen.length, 1)
    assert.equal(seen[0], sun)

    unsubscribe()
})

test('notifies when enabled changes and ignores repeated values', () => {
    const sun = new SunState()
    let calls = 0
    sun.subscribe(() => calls++)
    calls = 0

    sun.setEnabled(false)
    assert.equal(sun.enabled, false)
    assert.equal(calls, 1)

    sun.setEnabled(false)
    assert.equal(calls, 1)

    sun.setEnabled(true)
    assert.equal(sun.enabled, true)
    assert.equal(calls, 2)
})

test('notifies when tick changes and ignores repeated values', () => {
    const sun = new SunState()
    let calls = 0
    sun.subscribe(() => calls++)
    calls = 0

    sun.setTick(12000)
    assert.equal(sun.tick, 12000)
    assert.equal(calls, 1)

    sun.setTick(12000)
    assert.equal(calls, 1)

    sun.setTick(0)
    assert.equal(sun.tick, 0)
    assert.equal(calls, 2)
})

test('notifies every subscriber with the same state instance', () => {
    const sun = new SunState()
    const first = []
    const second = []
    sun.subscribe(state => first.push(state))
    sun.subscribe(state => second.push(state))
    first.length = 0
    second.length = 0

    sun.setEnabled(false)

    assert.equal(first.length, 1)
    assert.equal(second.length, 1)
    assert.equal(first[0], sun)
    assert.equal(second[0], sun)
})

test('stops notifying unsubscribed effects', () => {
    const sun = new SunState()
    const seen = []
    const unsubscribe = sun.subscribe(state => seen.push(state.enabled))
    seen.length = 0

    unsubscribe()
    sun.setEnabled(false)

    assert.equal(seen.length, 0)
})

test('clears the under light when time changes', () => {
    const sun = new SunState()
    sun.setUnderLight(true)
    assert.equal(sun.underLight, true)

    sun.setTick(18000)
    assert.equal(sun.underLight, false)

    sun.setUnderLight(true)
    assert.equal(sun.underLight, true)
})

test('fades direct sunlight through the twilight band below the horizon', () => {
    assert.equal(sunLightFactor(1), 1)
    assert.equal(sunLightFactor(0), 1)
    assert.equal(sunLightFactor(-1), 0)

    const twilight = sunLightFactor(-0.02)
    assert.ok(twilight > 0 && twilight < 1)
    assert.ok(sunLightFactor(-0.02) > sunLightFactor(-0.03))
})
