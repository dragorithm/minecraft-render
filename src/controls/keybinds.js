import {
    buildComboLookup,
    comboFromKeyEvent,
    isModifierCode,
    isValidCombo,
    parseStoredBindings,
    serializeBindings,
} from './keybind-utils.js'

const STORAGE_KEY = 'minecraft-render:keybinds'

const isEditableTarget = target => target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]') !== null

/**
 * Load confirmed keybinds, match them globally, and trigger every bound module.
 *
 * @param {ReturnType<import('./clickgui-modules.js').default>} modules ClickGUI module registry.
 * @returns {{ getBinding: (id: string) => string | null, setBinding: (id: string, combo: string) => boolean, clearBinding: (id: string) => boolean }} Keybind accessors.
 */
const setupKeybinds = modules => {
    const validIds = new Set(modules.modules.map(module => module.id))

    const load = () => {
        try {
            return parseStoredBindings(window.localStorage.getItem(STORAGE_KEY), validIds)
        } catch {
            return new Map()
        }
    }

    let bindings = load()
    let lookup = new Map()
    const heldKeys = new Set()

    const rebuildLookup = () => {
        lookup = buildComboLookup(bindings, validIds)
    }

    const persist = () => {
        try {
            window.localStorage.setItem(STORAGE_KEY, serializeBindings(bindings))
        } catch {
            // Storage can be unavailable in private browsing; keep the in-memory binding.
        }
    }

    const setBinding = (id, combo) => {
        if (!modules.get(id) || !isValidCombo(combo)) return false
        bindings.set(id, combo)
        rebuildLookup()
        persist()
        return true
    }

    const getBinding = id => bindings.get(id) ?? null

    const clearBinding = id => {
        if (!bindings.delete(id)) return false
        rebuildLookup()
        persist()
        return true
    }

    document.addEventListener(
        'keydown',
        event => {
            if (event.code && !isModifierCode(event.code)) heldKeys.add(event.code)
            if (event.repeat || isEditableTarget(event.target)) return
            if (document.querySelector('dialog[open]')) return

            const combo = comboFromKeyEvent(event, heldKeys)
            if (!combo) return

            const ids = lookup.get(combo)
            if (!ids) return

            event.preventDefault()
            for (const id of ids) {
                const module = modules.get(id)
                if (module) modules.trigger(module)
            }
        },
        true,
    )

    document.addEventListener(
        'keyup',
        event => {
            heldKeys.delete(event.code)
        },
        true,
    )
    window.addEventListener('blur', () => heldKeys.clear())

    rebuildLookup()

    return { getBinding, setBinding, clearBinding }
}

export default setupKeybinds
