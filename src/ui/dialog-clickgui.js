const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const roleButton = document.getElementById('clickgui-role')
const roleWarning = document.getElementById('clickgui-role-warning')
const roleTooltip = document.getElementById('clickgui-role-tooltip')
const roleWrap = roleButton.closest('.clickgui-module-wrap')
const moduleButtons = document.querySelectorAll('.clickgui-module[data-module-id]')

/**
 * Connect the top-right ClickGUI button and the module panels.
 *
 * @param {import('../controls/module-registry.js').ModuleRegistry} modules Module registry.
 * @returns {(available: boolean) => void} Update the Role warning when skin availability changes.
 */
const setupClickGui = modules => {
    const openClickGui = () => {
        if (!dialog.open) dialog.showModal()
    }

    openButton.addEventListener('click', openClickGui)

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
