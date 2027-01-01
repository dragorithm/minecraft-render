import test from 'node:test'
import assert from 'node:assert/strict'
import { clippingPlanesFor, distanceForZoom, formatZoom, zoomForDistance } from '../src/controls/zoom-math.js'

test('defaults to a zoom of one', () => {
    assert.equal(zoomForDistance(63.4, 63.4), 1)
})

test('wheel distance changes zoom', () => {
    assert.equal(zoomForDistance(63.4, 126.8), 0.5)
    assert.equal(zoomForDistance(63.4, 31.7), 2)
})

test('computes the camera distance for a target zoom', () => {
    assert.equal(distanceForZoom(0.001, 63.4), 63400)
    assert.equal(distanceForZoom(0.5, 63.4), 126.8)
    assert.equal(zoomForDistance(63.4, distanceForZoom(2, 63.4)), 2)
    assert.equal(zoomForDistance(63.4, distanceForZoom(0.25, 63.4)), 0.25)
})

test('formats zoom values as compact floating-point numbers', () => {
    assert.equal(formatZoom(1), '1')
    assert.equal(formatZoom(0.25), '0.25')
    assert.equal(formatZoom(0.001), '0.001')
    assert.equal(formatZoom(1.5000001), '1.5')
    assert.equal(formatZoom(0.123456), '0.1235')
})

test('keeps the scene inside the clipping planes at any wheel distance', () => {
    assert.deepEqual(clippingPlanesFor(63.4), { near: 0.0634, far: 6340 })
    assert.deepEqual(clippingPlanesFor(2560), { near: 2.56, far: 256000 })
    assert.ok(clippingPlanesFor(0).near > 0)
    assert.ok(clippingPlanesFor(0).far < Infinity)
})
