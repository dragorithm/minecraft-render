import test from 'node:test'
import assert from 'node:assert/strict'
import { formatTime, parseTimeToMinutes, parseTimeToTick, tryParseTimeToTick } from '../src/state/time-of-day.js'
import { LIGHT_DIRECTIONS } from '../src/controls/light-direction.js'

test('parses valid clock times and plain minutes since midnight without validating', () => {
    assert.equal(parseTimeToMinutes('18:30'), 1110)
    assert.equal(parseTimeToMinutes('6:30'), 390)
    assert.equal(parseTimeToMinutes('06:00'), 360)
    assert.equal(parseTimeToMinutes('90'), 90)
})

test('converts valid clock times into sun ticks without validating', () => {
    assert.equal(parseTimeToTick('06:00'), 0)
    assert.equal(parseTimeToTick('06:30'), 500)
    assert.equal(parseTimeToTick('12:00'), 6000)
    assert.equal(parseTimeToTick('18:00'), 12000)
    assert.equal(parseTimeToTick('00:00'), 18000)
})

test('validates external time input only in tryParseTimeToTick', () => {
    assert.equal(tryParseTimeToTick('06:00'), 0)
    assert.equal(tryParseTimeToTick('18:30'), 12500)
    assert.equal(tryParseTimeToTick('90'), 19500)
    assert.equal(tryParseTimeToTick(''), null)
    assert.equal(tryParseTimeToTick('24:00'), null)
    assert.equal(tryParseTimeToTick('12:60'), null)
    assert.equal(tryParseTimeToTick('invalid'), null)
})

test('formats ticks as clock times', () => {
    assert.equal(formatTime(0), '06:00')
    assert.equal(formatTime(6000), '12:00')
    assert.equal(formatTime(12000), '18:00')
    assert.equal(formatTime(18000), '00:00')
})

test('lighting-direction presets match their lighting direction semantics', () => {
    const front = LIGHT_DIRECTIONS.get('FrontLighting')
    assert.equal(formatTime(front.sunTick), '06:30')
    assert.equal(front.yawDegrees, 20)
    assert.ok(Math.abs(front.pitchDegrees - 30) < 1e-9)
    assert.equal(front.rotationDegrees, 0)

    const frontSide = LIGHT_DIRECTIONS.get('Front-SideLighting')
    assert.equal(formatTime(frontSide.sunTick), '09:00')
    assert.equal(frontSide.rotationDegrees, 45)

    const side = LIGHT_DIRECTIONS.get('SideLighting')
    assert.equal(formatTime(side.sunTick), '07:55')
    assert.equal(side.yawDegrees, 90)
    assert.ok(Math.abs(side.pitchDegrees - 30) < 1e-9)
    assert.equal(side.rotationDegrees, 45)

    const back = LIGHT_DIRECTIONS.get('Backlighting')
    assert.equal(formatTime(back.sunTick), '17:30')
    assert.equal(back.yawDegrees, 30)
    assert.ok(Math.abs(back.pitchDegrees - 30) < 1e-9)
    assert.equal(back.rotationDegrees, 0)

    const top = LIGHT_DIRECTIONS.get('TopLighting')
    assert.equal(formatTime(top.sunTick), '12:00')
    assert.equal(top.pitchDegrees, 20)

    const under = LIGHT_DIRECTIONS.get('UnderLighting')
    assert.equal(formatTime(under.sunTick), '00:00')
    assert.equal(under.pitchDegrees, -20)
})
