import test from 'node:test'
import assert from 'node:assert/strict'
import createClickGuiModules from '../src/controls/clickgui-modules.js'
import SolarPanel from '../src/controls/solar-panel.js'
import RedstoneLampState from '../src/state/redstone-lamp-state.js'
import SunState from '../src/state/sun-state.js'

const createModules = overrides => {
    const sun = new SunState()
    const lamps = new RedstoneLampState()
    const solarPanel = new SolarPanel(sun, lamps, false)
    const calls = { role: [], fps: [], shadows: [], light: [], overlay: [], clickgui: [] }

    const modules = createClickGuiModules({
        sun,
        lamps,
        solarPanel,
        setRoleVisible: visible => calls.role.push(visible),
        setFpsReducer: enabled => calls.fps.push(enabled),
        setShadows: enabled => calls.shadows.push(enabled),
        setOverlayVisible: visible => calls.overlay.push(visible),
        openClickGui: () => calls.clickgui.push(true),
        applyLightDirection: name => calls.light.push(name),
        roleVisible: true,
        fpsReducerEnabled: true,
        shadowsEnabled: true,
        overlayVisible: true,
        ...overrides,
    })

    return { modules, sun, lamps, solarPanel, calls }
}

test('toggles module state through the shared trigger', () => {
    const { modules, sun } = createModules()

    modules.trigger(modules.get('sun'))

    assert.equal(sun.enabled, false)
    assert.equal(modules.get('sun').getEnabled(), false)
})

test('toggles local state and notifies subscribers', () => {
    const { modules, calls } = createModules()
    let notifications = 0
    modules.subscribe(() => notifications++)
    notifications = 0

    modules.trigger(modules.get('role'))

    assert.deepEqual(calls.role, [false])
    assert.equal(modules.get('role').getEnabled(), false)
    assert.equal(notifications, 1)
})

test('manually switching the redstone lamp disables solar control', () => {
    const { modules, lamps, solarPanel } = createModules()
    solarPanel.setEnabled(true)

    modules.setEnabled(modules.get('redstone-lamp'), true)

    assert.equal(lamps.lit, true)
    assert.equal(solarPanel.enabled, false)
})

test('runs one-shot lighting-direction actions', () => {
    const { modules, calls } = createModules()

    modules.trigger(modules.get('light-direction:SideLighting'))

    assert.deepEqual(calls.light, ['SideLighting'])
})

test('toggles the main-screen overlay state', () => {
    const { modules, calls } = createModules()

    modules.trigger(modules.get('overlay'))

    assert.deepEqual(calls.overlay, [false])
    assert.equal(modules.get('overlay').getEnabled(), false)
    assert.equal(modules.get('overlay').defaultBinding, 'KeyH')
})

test('opens the ClickGUI through the Control action with Right Shift as its default', () => {
    const { modules, calls } = createModules()

    modules.trigger(modules.get('clickgui'))

    assert.deepEqual(calls.clickgui, [true])
    assert.equal(modules.get('clickgui').type, 'action')
    assert.equal(modules.get('clickgui').defaultBinding, 'RShift')
})
