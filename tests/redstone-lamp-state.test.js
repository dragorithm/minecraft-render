import test from 'node:test'
import assert from 'node:assert/strict'
import RedstoneLampState from '../src/state/redstone-lamp-state.js'

test('starts off and notifies subscribers immediately', () => {
    const lamps = new RedstoneLampState()
    const seen = []

    const unsubscribe = lamps.subscribe(state => seen.push(state.lit))

    assert.equal(lamps.lit, false)
    assert.deepEqual(seen, [false])

    unsubscribe()
})

test('notifies when lit changes and ignores repeated values', () => {
    const lamps = new RedstoneLampState()
    let calls = 0
    lamps.subscribe(() => calls++)
    calls = 0

    lamps.setLit(true)
    assert.equal(lamps.lit, true)
    assert.equal(calls, 1)

    lamps.setLit(true)
    assert.equal(calls, 1)

    lamps.setLit(false)
    assert.equal(lamps.lit, false)
    assert.equal(calls, 2)
})

test('stops notifying unsubscribed effects', () => {
    const lamps = new RedstoneLampState()
    let calls = 0
    const unsubscribe = lamps.subscribe(() => calls++)
    calls = 0

    unsubscribe()
    lamps.setLit(true)

    assert.equal(calls, 0)
})
