import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, DirectionalLight, Group, Mesh, MeshStandardMaterial, PCFShadowMap, Scene, ShaderMaterial } from 'three'
import setupShadows from '../src/scene/shadows.js'

const createScene = () => {
    const scene = new Scene()
    const sunLight = new DirectionalLight(0xffffff, 1)
    const floor = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial())
    const character = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial())
    const sky = new Mesh(new BoxGeometry(1, 1, 1), new ShaderMaterial())
    const group = new Group()
    group.add(character)

    scene.add(sunLight, floor, group, sky)
    const renderer = { shadowMap: { enabled: false, type: 0, needsUpdate: false } }
    return { scene, sunLight, floor, character, sky, renderer }
}

test('enables sun shadows by default and configures the shadow camera', () => {
    const { scene, sunLight, floor, character, sky, renderer } = createScene()

    const setEnabled = setupShadows(renderer, scene, sunLight, floor)

    assert.equal(typeof setEnabled, 'function')
    assert.equal(renderer.shadowMap.enabled, true)
    assert.equal(renderer.shadowMap.type, PCFShadowMap)
    assert.equal(renderer.shadowMap.needsUpdate, true)
    assert.equal(sunLight.castShadow, true)
    assert.equal(sunLight.shadow.mapSize.x, 1024)
    assert.equal(sunLight.shadow.mapSize.y, 1024)
    assert.equal(sunLight.shadow.camera.left, -64)
    assert.equal(sunLight.shadow.camera.right, 64)
    assert.equal(sunLight.shadow.camera.far, 500)
    assert.equal(sunLight.shadow.camera.up.z, 1)
    assert.equal(floor.castShadow, false)
    assert.equal(floor.receiveShadow, true)
    assert.equal(character.castShadow, true)
    assert.equal(character.receiveShadow, true)
    assert.equal(sky.castShadow, false)
    assert.equal(sky.receiveShadow, false)
})

test('toggles shadows off and back on', () => {
    const { scene, sunLight, floor, character, renderer } = createScene()
    const setEnabled = setupShadows(renderer, scene, sunLight, floor)

    setEnabled(false)
    assert.equal(renderer.shadowMap.enabled, false)
    assert.equal(sunLight.castShadow, false)
    assert.equal(floor.castShadow, false)
    assert.equal(floor.receiveShadow, false)
    assert.equal(character.castShadow, false)
    assert.equal(character.receiveShadow, false)

    setEnabled(true)
    assert.equal(renderer.shadowMap.enabled, true)
    assert.equal(sunLight.castShadow, true)
    assert.equal(floor.receiveShadow, true)
    assert.equal(character.castShadow, true)
    assert.equal(character.receiveShadow, true)
})

test('returns a safe no-op when WebGL setup is unavailable', () => {
    const setEnabled = setupShadows(null, null, null, null)

    assert.doesNotThrow(() => setEnabled(true))
    assert.doesNotThrow(() => setEnabled(false))
})
