import { comboFromKeyEvent, formatCombo, isValidCombo } from '../controls/keybind-utils.js'

const requiredModulesMethods = ['get', 'trigger', 'setEnabled', 'subscribe']
const requiredKeybindMethods = ['getBinding', 'bind', 'clearBinding']

const requireMethods = (object, methods, label) => {
    for (const method of methods) {
        if (!object || typeof object[method] !== 'function') {
            throw new TypeError(`${label} must provide ${method}()`)
        }
    }
}

const getField = (dialog, name) => {
    const field = dialog.querySelector(`[data-module-settings="${name}"]`)
    if (!field) throw new Error(`Module settings dialog is missing data-module-settings="${name}"`)
    return field
}

/**
 * Connect modules to an independent settings dialog.
 *
 * @param {object} options Dialog wiring and dependencies.
 * @param {HTMLDialogElement} options.dialog Settings dialog element.
 * @param {Element[]} [options.roots] Containers whose contextmenu opens module settings.
 * @param {import('../controls/module-registry.js').ModuleRegistry} options.modules Module registry.
 * @param {{ getBinding: (id: string) => string | null, bind: (id: string, combo: string) => void, clearBinding: (id: string) => boolean }} options.keybinds Keybind accessors.
 * @param {string} [options.itemSelector] Selector for module items inside roots.
 * @returns {{ open: (target: string | import('../controls/module-registry.js').ModuleDescriptor) => void, dispose: () => void }} Dialog controls.
 */
const setupModuleSettings = ({ dialog, roots = [], modules, keybinds, itemSelector = '[data-module-id]' }) => {
    if (
        !dialog ||
        typeof dialog.querySelector !== 'function' ||
        typeof dialog.showModal !== 'function' ||
        typeof dialog.close !== 'function'
    ) {
        throw new TypeError('Module settings requires a dialog element')
    }
    if (!Array.isArray(roots)) throw new TypeError('Module settings roots must be an array')
    for (const root of roots) {
        if (
            !root ||
            typeof root.addEventListener !== 'function' ||
            typeof root.removeEventListener !== 'function' ||
            typeof root.contains !== 'function'
        ) {
            throw new TypeError('Module settings roots must be elements')
        }
    }
    if (typeof itemSelector !== 'string' || itemSelector.length === 0) {
        throw new TypeError('Module settings itemSelector must be a non-empty string')
    }
    requireMethods(modules, requiredModulesMethods, 'Module registry')
    requireMethods(keybinds, requiredKeybindMethods, 'Keybinds')

    const title = getField(dialog, 'title')
    const description = getField(dialog, 'description')
    const toggleWrap = getField(dialog, 'toggle-wrap')
    const toggle = getField(dialog, 'toggle')
    const applyButton = getField(dialog, 'apply')
    const keybindInput = getField(dialog, 'keybind')
    const confirmButton = getField(dialog, 'confirm')
    const clearButton = getField(dialog, 'clear')
    const errorText = getField(dialog, 'error')

    let currentModule = null
    let recording = false
    let draftCombo = null
    const chordKeys = new Set()
    let chordOpen = false
    const listeners = []

    const listen = (target, type, handler) => {
        target.addEventListener(type, handler)
        listeners.push([target, type, handler])
    }

    const clearError = () => {
        errorText.textContent = ''
        errorText.hidden = true
    }

    const setError = message => {
        errorText.textContent = message
        errorText.hidden = false
    }

    const showSavedBinding = () => {
        const combo = keybinds.getBinding(currentModule.id)
        keybindInput.value = combo ? formatCombo(combo) : ''
        keybindInput.placeholder = 'Press keys'
        clearButton.disabled = combo === null
    }

    const beginRecording = () => {
        if (!currentModule) return
        recording = true
        draftCombo = null
        chordKeys.clear()
        chordOpen = false
        keybindInput.value = ''
        keybindInput.placeholder = 'Press keys'
        confirmButton.disabled = true
        clearError()
    }

    const stopRecording = () => {
        recording = false
        chordKeys.clear()
        chordOpen = false
    }

    const cancelRecording = () => {
        stopRecording()
        draftCombo = null
        showSavedBinding()
        confirmButton.disabled = true
    }

    const resolveModule = target => {
        const module = typeof target === 'string' ? modules.get(target) : target
        if (!module || typeof module.id !== 'string') throw new Error(`Unknown module: ${String(target)}`)
        return module
    }

    const open = target => {
        const module = resolveModule(target)
        currentModule = module
        stopRecording()
        draftCombo = null
        title.textContent = module.name
        description.textContent = module.description

        const isToggle = module.type === 'toggle'
        toggleWrap.hidden = !isToggle
        applyButton.hidden = isToggle
        if (isToggle) toggle.checked = module.getEnabled()

        showSavedBinding()
        confirmButton.disabled = true
        clearError()
        if (!dialog.open) dialog.showModal()
    }

    for (const root of roots) {
        listen(root, 'contextmenu', event => {
            const target = event.target instanceof Element ? event.target.closest(itemSelector) : null
            if (!target || !root.contains(target)) return

            const module = modules.get(target.dataset.moduleId)
            if (!module) return

            event.preventDefault()
            open(module)
        })
    }

    const unsubscribe = modules.subscribe(() => {
        if (!dialog.open || !currentModule || currentModule.type !== 'toggle') return
        toggle.checked = currentModule.getEnabled()
    })

    listen(toggle, 'change', () => {
        if (!currentModule) return
        modules.setEnabled(currentModule, toggle.checked)
    })

    listen(applyButton, 'click', () => {
        if (!currentModule) return
        modules.trigger(currentModule)
    })

    listen(keybindInput, 'focus', beginRecording)
    listen(keybindInput, 'click', () => {
        if (!recording) beginRecording()
    })

    listen(keybindInput, 'keydown', event => {
        if (!recording) return

        event.preventDefault()
        event.stopPropagation()

        if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
            cancelRecording()
            return
        }
        if (event.repeat) return

        if (!chordOpen) chordKeys.clear()
        chordKeys.add(event.code)
        chordOpen = true
        const combo = comboFromKeyEvent(event, chordKeys)
        if (!combo) return

        draftCombo = combo
        keybindInput.value = formatCombo(combo)
        confirmButton.disabled = false
    })

    listen(keybindInput, 'keyup', event => {
        if (!recording) return
        chordKeys.delete(event.code)
        if (chordKeys.size === 0) chordOpen = false
    })

    listen(keybindInput, 'blur', () => {
        if (!recording) return
        stopRecording()
        if (!draftCombo) {
            showSavedBinding()
            confirmButton.disabled = true
        }
    })

    listen(confirmButton, 'click', () => {
        if (!currentModule || !draftCombo) return
        if (!isValidCombo(draftCombo)) {
            setError('Unable to save this shortcut')
            return
        }
        keybinds.bind(currentModule.id, draftCombo)

        draftCombo = null
        showSavedBinding()
        confirmButton.disabled = true
        clearError()
    })

    listen(clearButton, 'click', () => {
        if (!currentModule) return
        keybinds.clearBinding(currentModule.id)
        stopRecording()
        draftCombo = null
        showSavedBinding()
        confirmButton.disabled = true
        clearError()
    })

    listen(dialog, 'click', event => {
        if (event.target === dialog) dialog.close()
    })

    listen(dialog, 'close', () => {
        recording = false
        draftCombo = null
        currentModule = null
        clearError()
    })

    const dispose = () => {
        stopRecording()
        draftCombo = null
        currentModule = null
        for (const [target, type, handler] of listeners.splice(0)) {
            target.removeEventListener(type, handler)
        }
        unsubscribe()
        if (dialog.open) dialog.close()
    }

    return { open, dispose }
}

export default setupModuleSettings
