import createClickGuiModules from '../controls/clickgui-modules.js'
import setupKeybinds from '../controls/keybinds.js'
import setupClickGuiModuleDialog from './dialog-clickgui-module.js'

const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const roleButton = document.getElementById('clickgui-role')
const roleWarning = document.getElementById('clickgui-role-warning')
const roleTooltip = document.getElementById('clickgui-role-tooltip')
const roleWrap = roleButton.closest('.clickgui-module-wrap')
const fpsReducerButton = document.getElementById('clickgui-fps-reducer')
const shadowButton = document.getElementById('clickgui-shadow')
const overlayButton = document.getElementById('clickgui-overlay')
const moduleButtons = document.querySelectorAll('.clickgui-module[data-module-id]')

/**
 * Connect the top-right ClickGUI button and the module panels.
 *
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 * @param {import('../state/redstone-lamp-state.js').default} lamps Shared redstone lamp state.
 * @param {import('../controls/solar-panel.js').default} solarPanel Solar panel controller.
 * @param {(visible: boolean) => void} setRoleVisible Toggle the character visibility.
 * @param {(name: string) => void} applyLightDirection Apply a one-shot lighting-direction preset.
 * @param {(enabled: boolean) => void} setFpsReducer Toggle on-demand rendering.
 * @param {(enabled: boolean) => void} setShadows Toggle cast shadows.
 * @param {(visible: boolean) => void} setOverlayVisible Toggle the main-screen overlays.
 * @returns {(available: boolean) => void} Update the Role warning when skin availability changes.
 */
const setupClickGui = (sun, lamps, solarPanel, setRoleVisible, applyLightDirection, setFpsReducer, setShadows, setOverlayVisible) => {
    const openClickGui = () => {
        if (!dialog.open) dialog.showModal()
    }

    openButton.addEventListener('click', openClickGui)

    const modules = createClickGuiModules({
        sun,
        lamps,
        solarPanel,
        setRoleVisible,
        applyLightDirection,
        setFpsReducer,
        setShadows,
        setOverlayVisible,
        openClickGui,
        roleVisible: roleButton.getAttribute('aria-pressed') === 'true',
        fpsReducerEnabled: fpsReducerButton.getAttribute('aria-pressed') === 'true',
        shadowsEnabled: shadowButton.getAttribute('aria-pressed') === 'true',
        overlayVisible: overlayButton.getAttribute('aria-pressed') === 'true',
    })

    for (const button of moduleButtons) {
        const module = modules.get(button.dataset.moduleId)
        if (!module) continue
        button.addEventListener('click', () => modules.trigger(module))
    }

    modules.subscribe(() => {
        for (const button of moduleButtons) {
            const module = modules.get(button.dataset.moduleId)
            if (!module || module.type !== 'toggle') continue
            button.setAttribute('aria-pressed', String(module.getEnabled()))
        }
    })

    const keybinds = setupKeybinds(modules)
    setupClickGuiModuleDialog(modules, keybinds)

    let roleHovered = false
    let roleFocused = false
    let warningPinned = false

    const syncTooltip = () => {
        roleTooltip.hidden = roleWarning.hidden || !(roleHovered || roleFocused || warningPinned)
    }

    roleWrap.addEventListener('mouseenter', () => {
        roleHovered = true
        syncTooltip()
    })
    roleWrap.addEventListener('mouseleave', () => {
        roleHovered = false
        syncTooltip()
    })
    roleWrap.addEventListener('focusin', () => {
        roleFocused = true
        syncTooltip()
    })
    roleWrap.addEventListener('focusout', () => {
        roleFocused = false
        syncTooltip()
    })
    roleWarning.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()
        warningPinned = !warningPinned
        if (!warningPinned) {
            roleHovered = false
            roleFocused = false
        }
        syncTooltip()
    })
    document.addEventListener('pointerdown', event => {
        if (!warningPinned || roleWrap.contains(event.target)) return
        warningPinned = false
        syncTooltip()
    })
    dialog.addEventListener('close', () => {
        warningPinned = false
        roleHovered = false
        roleFocused = false
        syncTooltip()
    })

    syncTooltip()

    return available => {
        roleWarning.hidden = available
        if (available) warningPinned = false
        syncTooltip()
    }
}

export default setupClickGui
