const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const sunButton = document.getElementById('clickgui-sun')
const roleButton = document.getElementById('clickgui-role')
const roleWarning = document.getElementById('clickgui-role-warning')
const roleTooltip = document.getElementById('clickgui-role-tooltip')
const roleWrap = roleButton.closest('.clickgui-module-wrap')
const redstoneLampButton = document.getElementById('clickgui-redstone-lamp')
const fpsReducerButton = document.getElementById('clickgui-fps-reducer')
const lightDirectionButtons = document.querySelectorAll('[data-light-direction]')

/**
 * Connect the top-right ClickGUI button and the module panels.
 *
 * @param {import('./sun-state.js').default} sun Shared sun state.
 * @param {(visible: boolean) => void} setRoleVisible Toggle the character visibility.
 * @param {(name: string) => void} applyLightDirection Apply a one-shot lighting-direction preset.
 * @param {(lit: boolean) => void} setRedstoneLamps Toggle the redstone lamps.
 * @param {(enabled: boolean) => void} setFpsReducer Toggle on-demand rendering.
 * @returns {(available: boolean) => void} Update the Role warning when skin availability changes.
 */
const setupClickGui = (sun, setRoleVisible, applyLightDirection, setRedstoneLamps, setFpsReducer) => {
    openButton.addEventListener('click', () => dialog.showModal())

    sun.subscribe(state => {
        sunButton.setAttribute('aria-pressed', String(state.enabled))
    })
    sunButton.addEventListener('click', () => sun.setEnabled(!sun.enabled))

    let roleVisible = true
    let redstoneLampsLit = false
    let fpsReducerEnabled = fpsReducerButton.getAttribute('aria-pressed') === 'true'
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
        redstoneLampsLit = !redstoneLampsLit
        redstoneLampButton.setAttribute('aria-pressed', String(redstoneLampsLit))
        setRedstoneLamps(redstoneLampsLit)
    })

    fpsReducerButton.addEventListener('click', () => {
        fpsReducerEnabled = !fpsReducerEnabled
        fpsReducerButton.setAttribute('aria-pressed', String(fpsReducerEnabled))
        setFpsReducer(fpsReducerEnabled)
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
