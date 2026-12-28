const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const sunButton = document.getElementById('clickgui-sun')
const roleButton = document.getElementById('clickgui-role')
const roleWarning = document.getElementById('clickgui-role-warning')
const roleTooltip = document.getElementById('clickgui-role-tooltip')
const roleWrap = roleButton.closest('.clickgui-module-wrap')
const redstoneLampButton = document.getElementById('clickgui-redstone-lamp')
const fpsReducerButton = document.getElementById('clickgui-fps-reducer')
const solarPanelButton = document.getElementById('clickgui-solar-panel')
const shadowButton = document.getElementById('clickgui-shadow')
const lightDirectionButtons = document.querySelectorAll('[data-light-direction]')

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
 * @returns {(available: boolean) => void} Update the Role warning when skin availability changes.
 */
const setupClickGui = (sun, lamps, solarPanel, setRoleVisible, applyLightDirection, setFpsReducer, setShadows) => {
    openButton.addEventListener('click', () => dialog.showModal())

    sun.subscribe(state => {
        sunButton.setAttribute('aria-pressed', String(state.enabled))
    })
    sunButton.addEventListener('click', () => sun.setEnabled(!sun.enabled))

    lamps.subscribe(state => {
        redstoneLampButton.setAttribute('aria-pressed', String(state.lit))
    })

    solarPanel.subscribe(panel => {
        solarPanelButton.setAttribute('aria-pressed', String(panel.enabled))
    })

    let roleVisible = true
    let fpsReducerEnabled = fpsReducerButton.getAttribute('aria-pressed') === 'true'
    let shadowsEnabled = shadowButton.getAttribute('aria-pressed') === 'true'
    let roleHovered = false
    let roleFocused = false
    let warningPinned = false

    const syncTooltip = () => {
        roleTooltip.hidden = roleWarning.hidden || !(roleHovered || roleFocused || warningPinned)
    }

    roleButton.addEventListener('click', () => {
        roleVisible = !roleVisible
        roleButton.setAttribute('aria-pressed', String(roleVisible))
        setRoleVisible(roleVisible)
    })

    redstoneLampButton.addEventListener('click', () => {
        solarPanel.setEnabled(false)
        lamps.setLit(!lamps.lit)
    })

    solarPanelButton.addEventListener('click', () => {
        solarPanel.setEnabled(!solarPanel.enabled)
    })

    fpsReducerButton.addEventListener('click', () => {
        fpsReducerEnabled = !fpsReducerEnabled
        fpsReducerButton.setAttribute('aria-pressed', String(fpsReducerEnabled))
        setFpsReducer(fpsReducerEnabled)
    })

    shadowButton.addEventListener('click', () => {
        shadowsEnabled = !shadowsEnabled
        shadowButton.setAttribute('aria-pressed', String(shadowsEnabled))
        setShadows(shadowsEnabled)
    })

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

    for (const button of lightDirectionButtons) {
        button.addEventListener('click', () => {
            applyLightDirection(button.dataset.lightDirection)
        })
    }

    syncTooltip()

    return available => {
        roleWarning.hidden = available
        if (available) warningPinned = false
        syncTooltip()
    }
}

export default setupClickGui
