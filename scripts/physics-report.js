import { measureAlbedos } from '../src/physics/albedo.js'
import { grassDirectIrradiance, grassRadiance } from '../src/physics/analytic.js'
import { computeProbe, createProbes, createScene } from '../src/physics/reference.js'

const TICKS = [0, 3000, 6000, 9000, 12000, 18000]
const SAMPLES = Number(process.env.PHYSICS_SAMPLES ?? 4096)

const formatColor = color => `(${color.map(value => value.toFixed(2)).join(', ')})`

const formatTime = tick => {
    const minutes = Math.round((6 * 60 + (tick / 1000) * 60) % (24 * 60)) % (24 * 60)
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
    return `${hours}:${String(minutes % 60).padStart(2, '0')}`
}

const albedos = measureAlbedos()
console.log(`grass linear albedo: ${formatColor(albedos.grass)}`)
console.log(`skin linear albedo:  ${formatColor(albedos.skin)}`)
console.log(`samples per probe:   ${SAMPLES}`)

for (const tick of TICKS) {
    const scene = createScene({ grassAlbedo: albedos.grass, skinAlbedo: albedos.skin, tick })
    const grassE = grassDirectIrradiance(scene.sunDirection, scene.sunIrradiance)
    const grassL = grassRadiance(albedos.grass, scene.sunDirection, scene.sunIrradiance)

    console.log(`\ntick ${tick} (${formatTime(tick)}) sun ${formatColor(scene.sunDirection)}`)
    console.log(`  grass direct E: ${formatColor(grassE)}`)
    console.log(`  grass radiance: ${formatColor(grassL)}`)

    createProbes(albedos.skin).forEach((probe, index) => {
        const result = computeProbe(probe, scene, { samples: SAMPLES, seed: 1234 + index })
        console.log(
            `  ${probe.name.padEnd(8)} directE=${formatColor(result.directIrradiance)} indirectE=${formatColor(result.indirectIrradiance)} totalL=${formatColor(result.totalRadiance)} spill=${result.totalGreenSpill.toFixed(2)}`,
        )
    })
}
