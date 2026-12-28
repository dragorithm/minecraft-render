const MODIFIER_ORDER = ['Ctrl', 'LCtrl', 'RCtrl', 'Alt', 'LAlt', 'RAlt', 'Shift', 'LShift', 'RShift', 'Meta', 'LMeta', 'RMeta']
const MODIFIER_LABELS = new Map([
    ['Ctrl', 'Ctrl'],
    ['LCtrl', 'LeftCtrl'],
    ['RCtrl', 'RightCtrl'],
    ['Alt', 'Alt'],
    ['LAlt', 'LeftAlt'],
    ['RAlt', 'RightAlt'],
    ['Shift', 'Shift'],
    ['LShift', 'LeftShift'],
    ['RShift', 'RightShift'],
    ['Meta', 'Meta'],
    ['LMeta', 'LeftMeta'],
    ['RMeta', 'RightMeta'],
])
const SIDE_VARIANTS = new Map([
    ['Ctrl', ['LCtrl', 'RCtrl']],
    ['Alt', ['LAlt', 'RAlt']],
    ['Shift', ['LShift', 'RShift']],
    ['Meta', ['LMeta', 'RMeta']],
])
const MODIFIER_CODES = new Set(['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight', 'MetaLeft', 'MetaRight'])
const MODIFIER_SIDES = [
    { flag: 'ctrlKey', generic: 'Ctrl', leftCode: 'ControlLeft', leftToken: 'LCtrl', rightCode: 'ControlRight', rightToken: 'RCtrl' },
    { flag: 'altKey', generic: 'Alt', leftCode: 'AltLeft', leftToken: 'LAlt', rightCode: 'AltRight', rightToken: 'RAlt' },
    { flag: 'shiftKey', generic: 'Shift', leftCode: 'ShiftLeft', leftToken: 'LShift', rightCode: 'ShiftRight', rightToken: 'RShift' },
    { flag: 'metaKey', generic: 'Meta', leftCode: 'MetaLeft', leftToken: 'LMeta', rightCode: 'MetaRight', rightToken: 'RMeta' },
]

const KEY_LABELS = new Map([
    ['Space', 'Space'],
    ['Escape', 'Esc'],
    ['ArrowUp', 'Up'],
    ['ArrowDown', 'Down'],
    ['ArrowLeft', 'Left'],
    ['ArrowRight', 'Right'],
    ['Minus', '-'],
    ['Equal', '='],
    ['BracketLeft', '['],
    ['BracketRight', ']'],
    ['Backslash', '\\'],
    ['Semicolon', ';'],
    ['Quote', "'"],
    ['Backquote', '`'],
    ['Comma', ','],
    ['Period', '.'],
    ['Slash', '/'],
])

/**
 * Check whether a keyboard code names one of the modifier keys.
 *
 * @param {string} code Keyboard event code.
 * @returns {boolean} Whether the code is a modifier key.
 */
export const isModifierCode = code => MODIFIER_CODES.has(code)

const isModifierToken = token => MODIFIER_LABELS.has(token)

/**
 * Build the canonical combination string for a keyboard event.
 *
 * @param {Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>} event Keyboard event.
 * @param {Iterable<string>} [heldCodes] Other non-modifier keys currently held.
 * @returns {string | null} Canonical combination, or null for a modifier-only event.
 */
export const comboFromKeyEvent = (event, heldCodes = []) => {
    if (!event.code) return null

    const held = new Set(heldCodes)
    if (!isModifierCode(event.code)) held.add(event.code)

    const keys = [...held].filter(code => !isModifierCode(code)).sort()
    const parts = []

    for (const side of MODIFIER_SIDES) {
        const leftHeld = held.has(side.leftCode) || event.code === side.leftCode
        const rightHeld = held.has(side.rightCode) || event.code === side.rightCode
        if (leftHeld) parts.push(side.leftToken)
        if (rightHeld) parts.push(side.rightToken)
        if (event[side.flag] && !leftHeld && !rightHeld) parts.push(side.generic)
    }

    parts.push(...keys)
    return parts.length === 0 ? null : parts.join('+')
}

/**
 * Check that a stored combination has ordered modifiers followed by sorted unique keys.
 *
 * @param {string} combo Candidate combination string.
 * @returns {boolean} Whether the combination is valid.
 */
export const isValidCombo = combo => {
    if (typeof combo !== 'string' || combo === '') return false

    const tokens = combo.split('+')
    if (tokens.some(token => token === '')) return false

    let index = 0
    while (index < tokens.length && isModifierToken(tokens[index])) index += 1

    const modifiers = tokens.slice(0, index)
    const modifierRanks = modifiers.map(modifier => MODIFIER_ORDER.indexOf(modifier))
    if (modifierRanks.some((rank, rankIndex) => rankIndex > 0 && rank <= modifierRanks[rankIndex - 1])) return false

    const keys = tokens.slice(index)
    if (keys.some(key => isModifierToken(key) || isModifierCode(key))) return false
    if (new Set(keys).size !== keys.length) return false
    return [...keys].sort().every((key, keyIndex) => key === keys[keyIndex])
}

const formatKeyCode = code => {
    if (code.startsWith('Key')) return code.slice(3)
    if (code.startsWith('Digit')) return code.slice(5)
    if (code.startsWith('Numpad')) return `Num${code.slice(6)}`
    return KEY_LABELS.get(code) ?? code
}

/**
 * Turn a canonical combination into a readable label.
 *
 * @param {string} combo Canonical combination string.
 * @returns {string} Readable label, or an empty string for an invalid combination.
 */
export const formatCombo = combo => {
    if (!isValidCombo(combo)) return ''
    const tokens = combo.split('+')
    let index = 0
    while (index < tokens.length && isModifierToken(tokens[index])) index += 1
    const modifiers = tokens.slice(0, index).map(modifier => MODIFIER_LABELS.get(modifier) ?? modifier)
    const keys = tokens.slice(index).map(formatKeyCode)
    return [...modifiers, ...keys].join('+')
}

/**
 * Read valid module bindings from serialized localStorage JSON.
 *
 * @param {string | null} raw Serialized binding object.
 * @param {Set<string>} validIds Module IDs that still exist.
 * @returns {Map<string, string>} Module ID to combination string.
 */
export const parseStoredBindings = (raw, validIds) => {
    const bindings = new Map()
    if (!raw) return bindings

    let stored
    try {
        stored = JSON.parse(raw)
    } catch {
        return bindings
    }
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return bindings

    for (const [id, combo] of Object.entries(stored)) {
        if (validIds.has(id) && isValidCombo(combo)) bindings.set(id, combo)
    }
    return bindings
}

/**
 * Serialize module bindings for localStorage.
 *
 * @param {Map<string, string>} bindings Module ID to combination string.
 * @returns {string} Serialized JSON object.
 */
export const serializeBindings = bindings => JSON.stringify(Object.fromEntries(bindings))

/**
 * Group module IDs by their combination so duplicated shortcuts can trigger together.
 *
 * Bindings must already be validated at their input boundary.
 *
 * @param {Map<string, string>} bindings Module ID to combination string.
 * @returns {Map<string, Set<string>>} Combination to matching module IDs.
 */
export const buildComboLookup = bindings => {
    const lookup = new Map()
    const expandTokens = tokens => {
        if (tokens.length === 0) return [[]]
        const [token, ...rest] = tokens
        const variants = SIDE_VARIANTS.get(token)
        const options = variants ? [token, ...variants] : [token]
        return options.flatMap(option => expandTokens(rest).map(restTokens => [option, ...restTokens]))
    }

    for (const [id, combo] of bindings) {
        for (const tokens of expandTokens(combo.split('+'))) {
            const expanded = tokens.join('+')
            const ids = lookup.get(expanded) ?? new Set()
            ids.add(id)
            lookup.set(expanded, ids)
        }
    }
    return lookup
}

/**
 * Add trusted default bindings for modules whose current default has not been applied.
 *
 * Programmatic defaults are assumed to be valid and are not checked here.
 * A module whose default changed gets the new default when it has no explicit binding.
 *
 * @param {Map<string, string>} bindings Current confirmed bindings.
 * @param {Record<string, string>} defaults Default combinations keyed by module ID.
 * @param {Map<string, string>} seededDefaults Default combinations already applied, keyed by module ID.
 * @returns {{ bindings: Map<string, string>, seededDefaults: Map<string, string>, changed: boolean }} Updated bindings and default markers.
 */
export const applyDefaultBindings = (bindings, defaults, seededDefaults) => {
    const merged = new Map(bindings)
    const seeded = new Map(seededDefaults)
    let changed = false

    for (const [id, combo] of Object.entries(defaults)) {
        if (seeded.get(id) === combo) continue
        if (!merged.has(id)) merged.set(id, combo)
        seeded.set(id, combo)
        changed = true
    }

    return { bindings: merged, seededDefaults: seeded, changed }
}
