import test from 'node:test'
import assert from 'node:assert/strict'
import { averageLinearColor, greenSpill, linearToSrgb, srgbToLinear } from '../src/physics/color.js'
import { cosineHemisphereSample, diffuseRadiance, directIrradiance, lambertianBrdf } from '../src/physics/brdf.js'
import { grassDirectIrradiance, grassRadiance, verticalIndirectIrradiance, verticalIndirectRadiance } from '../src/physics/analytic.js'
import { measureAlbedos } from '../src/physics/albedo.js'
import { readPng } from '../src/physics/png.js'
import { computeProbe, createProbes, createRandom, createScene, sunDirectionFromTick } from '../src/physics/reference.js'
import { dot } from '../src/physics/math.js'

const assertColorClose = (actual, expected, tolerance = 1e-6) => {
    for (let index = 0; index < 3; index++) {
        assert.ok(Math.abs(actual[index] - expected[index]) <= tolerance, `${actual[index]} != ${expected[index]}`)
    }
}

test('converts sRGB colors to linear and back', () => {
    assert.equal(srgbToLinear(0), 0)
    assert.equal(srgbToLinear(1), 1)
    assert.ok(Math.abs(srgbToLinear(0.5) - 0.214041) < 1e-5)
    assert.ok(Math.abs(linearToSrgb(srgbToLinear(0.37)) - 0.37) < 1e-9)
})

test('measures the grass and skin albedos from the PNG assets', () => {
    const grass = readPng(new URL('../assets/grass_top.png', import.meta.url))
    const skin = readPng(new URL('../assets/skin.png', import.meta.url))
    assert.equal(grass.width, 16)
    assert.equal(grass.height, 16)
    assert.equal(skin.width, 64)
    assert.equal(skin.height, 64)

    const albedos = measureAlbedos()
    assertColorClose(albedos.grass, [0.039322, 0.799257, 0.017535], 1e-4)
    assert.ok(albedos.grass[1] > albedos.grass[0] && albedos.grass[1] > albedos.grass[2])
    assert.ok(albedos.skin.every(value => value > 0 && value < 1))
})

test('uses a constant Lambertian BRDF and conserves energy', () => {
    const albedo = [0.2, 0.5, 0.8]
    assertColorClose(lambertianBrdf(albedo), [0.2 / Math.PI, 0.5 / Math.PI, 0.8 / Math.PI])
    assertColorClose(diffuseRadiance(albedo, [Math.PI, Math.PI, Math.PI]), albedo)
    assertColorClose(diffuseRadiance(albedo, [0.3, 0.6, 0.9]), [
        (albedo[0] * 0.3) / Math.PI,
        (albedo[1] * 0.6) / Math.PI,
        (albedo[2] * 0.9) / Math.PI,
    ])
})

test('computes direct irradiance from the sun direction and cosine law', () => {
    const sun = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6), 0]
    assertColorClose(grassDirectIrradiance(sun, 1000), [500, 500, 500])
    assertColorClose(directIrradiance([1, 0, 0], sun, 1000), [
        1000 * Math.cos(Math.PI / 6),
        1000 * Math.cos(Math.PI / 6),
        1000 * Math.cos(Math.PI / 6),
    ])
    assertColorClose(directIrradiance([1, 0, 0], [-1, 0, 0], 1000), [0, 0, 0])
})

test('computes the analytic vertical indirect irradiance over an infinite grass plane', () => {
    const albedo = [0.1, 0.7, 0.1]
    const radiance = grassRadiance(albedo, [0, 1, 0], 1000)
    assertColorClose(
        radiance,
        albedo.map(value => (value * 1000) / Math.PI),
    )
    assertColorClose(
        verticalIndirectIrradiance(radiance),
        radiance.map(value => (value * Math.PI) / 2),
    )
    assertColorClose(
        verticalIndirectRadiance([0.5, 0.5, 0.5], radiance),
        radiance.map(value => (0.5 * value) / 2),
    )
})

test('cosine-weighted directions stay in the hemisphere with the expected mean cosine', () => {
    const random = createRandom(7)
    let total = 0
    for (let sample = 0; sample < 20000; sample++) {
        const direction = cosineHemisphereSample([0, 1, 0], random)
        assert.ok(Math.abs(dot(direction, direction) - 1) < 1e-9)
        assert.ok(direction[1] >= 0)
        total += direction[1]
    }
    assert.ok(Math.abs(total / 20000 - 2 / 3) < 0.01)
})

test('matches the analytic grass bounce with an unoccluded Monte Carlo probe', () => {
    const grassAlbedo = [0.1, 0.7, 0.1]
    const scene = createScene({
        grassAlbedo,
        skinAlbedo: [0.5, 0.5, 0.5],
        tick: 6000,
        boxes: [],
    })
    const probe = { position: [0, 0.5, 0], normal: [0, 0, 1], albedo: [0.5, 0.5, 0.5] }
    const result = computeProbe(probe, scene, { samples: 20000, maxBounces: 1, seed: 42 })
    const analytic = verticalIndirectIrradiance(grassRadiance(grassAlbedo, [0, 1, 0], 1000))

    result.indirectIrradiance.forEach((value, index) => {
        const relativeError = Math.abs(value - analytic[index]) / analytic[index]
        assert.ok(relativeError < 0.05, `${index}: ${value} vs ${analytic[index]}`)
    })
})

test('accounts for sun below the horizon and daytime directions', () => {
    assertColorClose(sunDirectionFromTick(0), [1, 0, 0])
    assertColorClose(sunDirectionFromTick(6000), [0, 1, 0])
    assertColorClose(sunDirectionFromTick(12000), [-1, 0, 0])
    const night = createScene({ grassAlbedo: [0.1, 0.7, 0.1], skinAlbedo: [0.5, 0.5, 0.5], tick: 18000 })
    assert.equal(night.sunIrradiance, 0)
    const sunset = createScene({ grassAlbedo: [0.1, 0.7, 0.1], skinAlbedo: [0.5, 0.5, 0.5], tick: 12000 })
    assert.equal(sunset.sunIrradiance, 0)
    assertColorClose(diffuseRadiance([0.5, 0.5, 0.5], directIrradiance([0, 1, 0], night.sunDirection, night.sunIrradiance)), [0, 0, 0])
})

test('green grass bounce spills into the character surface', () => {
    const albedos = measureAlbedos()
    const scene = createScene({ grassAlbedo: albedos.grass, skinAlbedo: albedos.skin, tick: 6000 })
    const probes = createProbes(albedos.skin)
    const back = probes.find(probe => probe.name === 'back')
    const legBack = probes.find(probe => probe.name === 'leg-back')
    const backResult = computeProbe(back, scene, { samples: 4096, seed: 11 })
    const legResult = computeProbe(legBack, scene, { samples: 4096, seed: 12 })

    assert.ok(backResult.indirectIrradiance[1] > backResult.indirectIrradiance[0])
    assert.ok(backResult.indirectIrradiance[1] > backResult.indirectIrradiance[2])
    assert.ok(backResult.totalGreenSpill > 0)
    assert.ok(legResult.indirectIrradiance[1] > 0)
    assert.ok(greenSpill(backResult.indirectIrradiance) > 0)
})
