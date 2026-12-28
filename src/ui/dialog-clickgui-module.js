import { comboFromKeyEvent, formatCombo, isModifierCode, isValidCombo } from '../controls/keybind-utils.js'

const dialog = document.getElementById('dialog-clickgui-module')
const clickGui = document.getElementById('dialog-clickgui')
const title = document.getElementById('clickgui-module-title')
const description = document.getElementById('clickgui-module-description')
const toggleWrap = document.getElementById('clickgui-module-toggle-wrap')
const toggle = document.getElementById('clickgui-module-toggle')
const applyButton = document.getElementById('clickgui-module-apply')
const keybindInput = document.getElementById('clickgui-module-keybind')
const confirmButton = document.getElementById('clickgui-module-confirm')
const clearButton = document.getElementById('clickgui-module-clear')
const errorText = document.getElementById('clickgui-module-keybind-error')

/**
 * Connect right-clicked ClickGUI modules to their settings dialog.
 *
 * @param {ReturnType<import('../controls/clickgui-modules.js').default>} modules ClickGUI module registry.
 * @param {{ getBinding: (id: string) => string | null, bind: (id: string, combo: string) => void, clearBinding: (id: string) => boolean }} keybinds Keybind accessors.
 */
const setupClickGuiModuleDialog = (modules, keybinds) => {
    let currentModule = null
    let recording = false
    let draftCombo = null
    const chordKeys = new Set()
    let chordOpen = false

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

    const open = module => {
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
        dialog.showModal()
    }

    clickGui.addEventListener('contextmenu', event => {
        const target = event.target instanceof Element ? event.target.closest('.clickgui-module[data-module-id]') : null
        if (!target) return

        const module = modules.get(target.dataset.moduleId)
        if (!module) return

        event.preventDefault()
        open(module)
    })

    modules.subscribe(() => {
        if (!dialog.open || !currentModule || currentModule.type !== 'toggle') return
        toggle.checked = currentModule.getEnabled()
    })

    toggle.addEventListener('change', () => {
        if (!currentModule) return
        modules.setEnabled(currentModule, toggle.checked)
    })

    applyButton.addEventListener('click', () => {
        if (!currentModule) return
        modules.trigger(currentModule)
    })

    keybindInput.addEventListener('focus', beginRecording)
    keybindInput.addEventListener('click', () => {
        if (!recording) beginRecording()
    })

    keybindInput.addEventListener('keydown', event => {
        if (!recording) return

        event.preventDefault()
        event.stopPropagation()

        if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
            cancelRecording()
            return
        }
        if (event.repeat || isModifierCode(event.code)) return

        if (!chordOpen) chordKeys.clear()
        chordKeys.add(event.code)
        chordOpen = true
        const combo = comboFromKeyEvent(event, chordKeys)
        if (!combo) return

        draftCombo = combo
        keybindInput.value = formatCombo(combo)
        confirmButton.disabled = false
    })

    keybindInput.addEventListener('keyup', event => {
        if (!recording || isModifierCode(event.code)) return
        chordKeys.delete(event.code)
        if (chordKeys.size === 0) chordOpen = false
    })

    keybindInput.addEventListener('blur', () => {
        if (!recording) return
        stopRecording()
        if (!draftCombo) {
            showSavedBinding()
            confirmButton.disabled = true
        }
    })

    confirmButton.addEventListener('click', () => {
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

    clearButton.addEventListener('click', () => {
        if (!currentModule) return
        keybinds.clearBinding(currentModule.id)
        stopRecording()
        draftCombo = null
        showSavedBinding()
        confirmButton.disabled = true
        clearError()
    })

    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close()
    })

    dialog.addEventListener('close', () => {
        recording = false
        draftCombo = null
        currentModule = null
        clearError()
    })
}

export default setupClickGuiModuleDialog
