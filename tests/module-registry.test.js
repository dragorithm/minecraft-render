import test from 'node:test'
import assert from 'node:assert/strict'
import createModuleRegistry from '../src/controls/module-registry.js'

const createRegistry = () => {
    let enabled = true
    const calls = []
    const registry = createModuleRegistry(register => {
        register({
            id: 'toggle',
            name: 'Toggle',
            description: 'A toggle module.',
            type: 'toggle',
            getEnabled: () => enabled,
            setEnabled: value => {
                enabled = value
                calls.push(['toggle', value])
            },
            defaultBinding: 'KeyT',
        })
        register({
            id: 'action',
            name: 'Action',
            description: 'An action module.',
            type: 'action',
            apply: () => calls.push(['action']),
        })
    })

    return { registry, calls, isEnabled: () => enabled }
}

test('registers modules in order and looks them up by id', () => {
    const { registry } = createRegistry()

    assert.deepEqual(
        registry.modules.map(module => module.id),
        ['toggle', 'action'],
    )
    assert.equal(registry.get('toggle').name, 'Toggle')
    assert.equal(registry.get('missing'), undefined)
})

test('rejects duplicate or invalid module definitions', () => {
    const toggle = {
        id: 'toggle',
        name: 'Toggle',
        description: 'A toggle module.',
        type: 'toggle',
        getEnabled: () => true,
        setEnabled: () => {},
    }

    assert.throws(
        () =>
            createModuleRegistry(register => {
                register(toggle)
                register(toggle)
            }),
        /Duplicate module id: toggle/,
    )
    assert.throws(() => createModuleRegistry(register => register({ ...toggle, id: '' })), /non-empty string/)
    assert.throws(
        () => createModuleRegistry(register => register({ ...toggle, getEnabled: undefined })),
        /must provide getEnabled and setEnabled/,
    )
    assert.throws(
        () => createModuleRegistry(register => register({ id: 'bad', name: 'Bad', description: '', type: 'other' })),
        /unsupported type/,
    )
})

test('triggers toggles and actions and notifies subscribers', () => {
    const { registry, calls, isEnabled } = createRegistry()
    let notifications = 0
    registry.subscribe(() => notifications++)
    notifications = 0

    registry.trigger(registry.get('toggle'))
    registry.trigger(registry.get('action'))

    assert.equal(isEnabled(), false)
    assert.deepEqual(calls, [['toggle', false], ['action']])
    assert.equal(notifications, 2)
})

test('sets toggle state without triggering action modules', () => {
    const { registry, calls, isEnabled } = createRegistry()
    let notifications = 0
    registry.subscribe(() => notifications++)
    notifications = 0

    registry.setEnabled(registry.get('toggle'), false)
    registry.setEnabled(registry.get('action'), true)

    assert.equal(isEnabled(), false)
    assert.deepEqual(calls, [['toggle', false]])
    assert.equal(notifications, 1)
})

test('calls subscribers immediately and supports unsubscribe and external notify', () => {
    const { registry } = createRegistry()
    let notifications = 0
    const unsubscribe = registry.subscribe(() => notifications++)

    assert.equal(notifications, 1)
    registry.notify()
    assert.equal(notifications, 2)
    assert.equal(unsubscribe(), true)
    registry.notify()
    assert.equal(notifications, 2)
})
