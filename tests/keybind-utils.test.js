import test from 'node:test'
import assert from 'node:assert/strict'
import {
    buildComboLookup,
    comboFromKeyEvent,
    formatCombo,
    applyDefaultBindings,
    isValidCombo,
    parseStoredBindings,
    serializeBindings,
} from '../src/controls/keybind-utils.js'

test('builds canonical combinations from keyboard events', () => {
    assert.equal(comboFromKeyEvent({ code: 'KeyK', ctrlKey: true, altKey: false, shiftKey: true, metaKey: false }), 'Ctrl+Shift+KeyK')
    assert.equal(comboFromKeyEvent({ code: 'KeyK', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }), 'KeyK')
    assert.equal(comboFromKeyEvent({ code: 'ControlLeft', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), 'LCtrl')
    assert.equal(comboFromKeyEvent({ code: 'ControlRight', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }), 'RCtrl')
    assert.equal(comboFromKeyEvent({ code: 'ShiftLeft', ctrlKey: true, altKey: false, shiftKey: true, metaKey: false }), 'Ctrl+LShift')
    assert.equal(comboFromKeyEvent({ code: 'AltRight', ctrlKey: false, altKey: true, shiftKey: false, metaKey: false }), 'RAlt')
    assert.equal(comboFromKeyEvent({ code: 'ShiftRight', ctrlKey: false, altKey: false, shiftKey: true, metaKey: false }), 'RShift')
    assert.equal(
        comboFromKeyEvent({ code: 'ControlLeft', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }, ['ControlLeft']),
        'LCtrl',
    )
    assert.equal(
        comboFromKeyEvent({ code: 'KeyK', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }, ['ControlLeft']),
        'LCtrl+KeyK',
    )
    assert.equal(
        comboFromKeyEvent({ code: 'KeyK', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false }, ['ControlRight']),
        'RCtrl+KeyK',
    )
    assert.equal(comboFromKeyEvent({ code: 'KeyZ', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }, ['KeyX']), 'KeyX+KeyZ')
    assert.equal(comboFromKeyEvent({ code: 'KeyX', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }, ['KeyZ']), 'KeyX+KeyZ')
})

test('validates and formats combinations', () => {
    assert.equal(isValidCombo('Ctrl+Shift+KeyK'), true)
    assert.equal(isValidCombo('Shift+Ctrl+KeyK'), false)
    assert.equal(isValidCombo('ControlLeft'), false)
    assert.equal(formatCombo('Ctrl+Shift+KeyK'), 'Ctrl+Shift+K')
    assert.equal(formatCombo('Alt+Digit1'), 'Alt+1')
    assert.equal(formatCombo('Space'), 'Space')
    assert.equal(formatCombo('Ctrl+ArrowUp'), 'Ctrl+Up')
    assert.equal(formatCombo('KeyX+KeyZ'), 'X+Z')
    assert.equal(formatCombo('Ctrl+KeyX+KeyZ'), 'Ctrl+X+Z')
    assert.equal(isValidCombo('Ctrl'), true)
    assert.equal(isValidCombo('LCtrl'), true)
    assert.equal(isValidCombo('RCtrl+KeyK'), true)
    assert.equal(isValidCombo('LAlt+KeyK'), true)
    assert.equal(isValidCombo('RShift'), true)
    assert.equal(isValidCombo('Ctrl+Shift'), true)
    assert.equal(formatCombo('Ctrl'), 'Ctrl')
    assert.equal(formatCombo('LCtrl'), 'LeftCtrl')
    assert.equal(formatCombo('RCtrl+KeyK'), 'RightCtrl+K')
    assert.equal(formatCombo('LAlt+KeyK'), 'LeftAlt+K')
    assert.equal(formatCombo('RShift+KeyK'), 'RightShift+K')
    assert.equal(formatCombo('Ctrl+Shift'), 'Ctrl+Shift')
    assert.equal(isValidCombo('KeyZ+KeyX'), false)
    assert.equal(isValidCombo('KeyX+KeyX'), false)
})

test('keeps only valid known bindings when parsing storage', () => {
    const validIds = new Set(['sun', 'shadow'])
    const raw = JSON.stringify({
        sun: 'Ctrl+KeyS',
        shadow: 'Shift+KeyH',
        missing: 'KeyX',
        broken: 'Shift+Ctrl+KeyB',
    })

    assert.deepEqual(
        parseStoredBindings(raw, validIds),
        new Map([
            ['sun', 'Ctrl+KeyS'],
            ['shadow', 'Shift+KeyH'],
        ]),
    )
    assert.equal(parseStoredBindings('not json', validIds).size, 0)
    assert.equal(parseStoredBindings('[]', validIds).size, 0)
})

test('round-trips bindings through serialized storage', () => {
    const bindings = new Map([
        ['sun', 'Ctrl+KeyS'],
        ['shadow', 'Ctrl+KeyS'],
    ])
    const raw = serializeBindings(bindings)

    assert.deepEqual(JSON.parse(raw), { sun: 'Ctrl+KeyS', shadow: 'Ctrl+KeyS' })
    assert.deepEqual(parseStoredBindings(raw, new Set(['sun', 'shadow'])), bindings)
})

test('groups duplicated combinations so every bound module can trigger', () => {
    const bindings = new Map([
        ['sun', 'Ctrl+KeyS'],
        ['shadow', 'Ctrl+KeyS'],
        ['role', 'KeyR'],
    ])
    const lookup = buildComboLookup(bindings)

    assert.deepEqual([...lookup.get('Ctrl+KeyS')], ['sun', 'shadow'])
    assert.deepEqual([...lookup.get('LCtrl+KeyS')], ['sun', 'shadow'])
    assert.deepEqual([...lookup.get('RCtrl+KeyS')], ['sun', 'shadow'])
    assert.deepEqual([...lookup.get('KeyR')], ['role'])
})

test('expands legacy generic modifiers to both side-specific variants', () => {
    const lookup = buildComboLookup(new Map([['sun', 'Ctrl+Shift+KeyS']]))

    assert.equal(lookup.size, 9)
    for (const combo of ['Ctrl+Shift+KeyS', 'LCtrl+Shift+KeyS', 'RCtrl+Shift+KeyS', 'LCtrl+LShift+KeyS', 'RCtrl+RShift+KeyS']) {
        assert.deepEqual([...lookup.get(combo)], ['sun'])
    }
})

test('applies each module default binding only once', () => {
    const defaults = { overlay: 'KeyH' }

    const first = applyDefaultBindings(new Map(), defaults, new Map())
    assert.deepEqual(first.bindings, new Map([['overlay', 'KeyH']]))
    assert.equal(first.changed, true)

    const cleared = applyDefaultBindings(new Map(), defaults, first.seededDefaults)
    assert.equal(cleared.bindings.size, 0)
    assert.equal(cleared.changed, false)
})

test('keeps an explicit binding instead of replacing it with the default', () => {
    const result = applyDefaultBindings(new Map([['overlay', 'KeyV']]), { overlay: 'KeyH' }, new Map())

    assert.deepEqual(result.bindings, new Map([['overlay', 'KeyV']]))
    assert.equal(result.changed, true)
})

test('applies a changed default when the module has no explicit binding', () => {
    const result = applyDefaultBindings(new Map(), { clickgui: 'RShift' }, new Map([['clickgui', 'ShiftRight']]))

    assert.deepEqual(result.bindings, new Map([['clickgui', 'RShift']]))
    assert.equal(result.changed, true)
})

test('does not replace an explicit binding when the default changes', () => {
    const result = applyDefaultBindings(new Map([['clickgui', 'KeyV']]), { clickgui: 'RShift' }, new Map([['clickgui', 'ShiftRight']]))

    assert.deepEqual(result.bindings, new Map([['clickgui', 'KeyV']]))
    assert.equal(result.changed, true)
})

test('trusts programmatic default bindings without validating them', () => {
    const result = applyDefaultBindings(new Map(), { overlay: 'Invalid' }, new Map())

    assert.deepEqual(result.bindings, new Map([['overlay', 'Invalid']]))
})

test('builds the lookup from already validated bindings without rechecking them', () => {
    const lookup = buildComboLookup(new Map([['overlay', 'Invalid']]))

    assert.deepEqual([...lookup.get('Invalid')], ['overlay'])
})
