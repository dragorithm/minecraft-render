const MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta']

const MODIFIER_CODES = new Set(['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight', 'MetaLeft', 'MetaRight'])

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

/**
 * Build the canonical combination string for a keyboard event.
 *
 * @param {Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>} event Keyboard event.
 * @param {Iterable<string>} [heldCodes] Other non-modifier keys currently held.
 * @returns {string | null} Canonical combination, or null for a modifier-only event.
 */
export const comboFromKeyEvent = (event, heldCodes = []) => {
    if (!event.code) return null

    const keys = new Set([...heldCodes].filter(code => !isModifierCode(code)))
    if (!isModifierCode(event.code)) keys.add(event.code)
    const sortedKeys = [...keys].sort()

    const parts = []
    if (event.ctrlKey) parts.push('Ctrl')
    if (event.altKey) parts.push('Alt')
    if (event.shiftKey) parts.push('Shift')
    if (event.metaKey) parts.push('Meta')
    parts.push(...sortedKeys)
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
    for (const modifier of MODIFIERS) {
        if (tokens[index] !== modifier) continue
        index += 1
    }

    const keys = tokens.slice(index)
    if (keys.some(key => MODIFIERS.includes(key) || isModifierCode(key))) return false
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
    while (index < tokens.length && MODIFIERS.includes(tokens[index])) index += 1
    const modifiers = tokens.slice(0, index)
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
    for (const [id, combo] of bindings) {
        const ids = lookup.get(combo) ?? new Set()
        ids.add(id)
        lookup.set(combo, ids)
    }
    return lookup
}

/**
 * Add trusted default bindings for modules that have not had defaults applied yet.
 *
 * Programmatic defaults are assumed to be valid and are not checked here.
 *
 * @param {Map<string, string>} bindings Current confirmed bindings.
 * @param {Record<string, string>} defaults Default combinations keyed by module ID.
 * @param {Set<string>} seededIds Module IDs whose defaults were already applied.
 * @returns {{ bindings: Map<string, string>, seededIds: Set<string>, changed: boolean }} Updated bindings and default markers.
 */
export const applyDefaultBindings = (bindings, defaults, seededIds) => {
    const merged = new Map(bindings)
    const seeded = new Set(seededIds)
    let changed = false

    for (const [id, combo] of Object.entries(defaults)) {
        if (seeded.has(id)) continue
        if (!merged.has(id)) merged.set(id, combo)
        seeded.add(id)
        changed = true
    }

    return { bindings: merged, seededIds: seeded, changed }
}
