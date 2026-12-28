import {
    applyDefaultBindings,
    buildComboLookup,
    comboFromKeyEvent,
    isModifierCode,
    parseStoredBindings,
    serializeBindings,
} from './keybind-utils.js'

const STORAGE_KEY = 'minecraft-render:keybinds'
const SEEDED_DEFAULTS_KEY = 'minecraft-render:keybinds-defaults'

const isEditableTarget = target => target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]') !== null

/**
 * Load confirmed keybinds, match them globally, and trigger every bound module.
 *
 * @param {ReturnType<import('./clickgui-modules.js').default>} modules ClickGUI module registry.
 * @returns {{ getBinding: (id: string) => string | null, bind: (id: string, combo: string) => void, clearBinding: (id: string) => boolean }} Keybind accessors.
 */
const setupKeybinds = modules => {
    const validIds = new Set(modules.modules.map(module => module.id))

    const defaultBindings = Object.fromEntries(
        modules.modules.filter(module => module.defaultBinding).map(module => [module.id, module.defaultBinding]),
    )

    const persistSeededDefaults = seededIds => {
        try {
            window.localStorage.setItem(SEEDED_DEFAULTS_KEY, JSON.stringify([...seededIds]))
        } catch {
            // Storage can be unavailable in private browsing; defaults still work in memory.
        }
    }

    const load = () => {
        let stored = new Map()
        let seededIds = new Set()
        try {
            stored = parseStoredBindings(window.localStorage.getItem(STORAGE_KEY), validIds)
            const storedSeeded = JSON.parse(window.localStorage.getItem(SEEDED_DEFAULTS_KEY) ?? '[]')
            if (Array.isArray(storedSeeded)) seededIds = new Set(storedSeeded.filter(id => typeof id === 'string'))
        } catch {
            // Fall back to in-memory defaults when storage is unavailable.
        }

        const result = applyDefaultBindings(stored, defaultBindings, seededIds)
        if (result.changed) {
            try {
                window.localStorage.setItem(STORAGE_KEY, serializeBindings(result.bindings))
            } catch {
                // Storage can be unavailable in private browsing; keep the in-memory binding.
            }
            persistSeededDefaults(result.seededIds)
        }
        return result.bindings
    }

    let bindings = load()
    let lookup = new Map()
    const heldKeys = new Set()

    const rebuildLookup = () => {
        lookup = buildComboLookup(bindings)
    }

    const persist = () => {
        try {
            window.localStorage.setItem(STORAGE_KEY, serializeBindings(bindings))
        } catch {
            // Storage can be unavailable in private browsing; keep the in-memory binding.
        }
    }

    const bind = (id, combo) => {
        bindings.set(id, combo)
        rebuildLookup()
        persist()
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

    return { getBinding, bind, clearBinding }
}

export default setupKeybinds
