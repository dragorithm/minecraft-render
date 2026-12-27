const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const sunButton = document.getElementById('clickgui-sun')
const roleButton = document.getElementById('clickgui-role')
const roleWarning = document.getElementById('clickgui-role-warning')

/**
 * Connect the top-right ClickGUI button and the module panels.
 *
 * @param {import('./sun-state.js').default} sun Shared sun state.
 * @param {(visible: boolean) => void} setRoleVisible Toggle the character visibility.
 * @returns {(available: boolean) => void} Update the Role warning when skin availability changes.
 */
const setupClickGui = (sun, setRoleVisible) => {
    openButton.addEventListener('click', () => dialog.showModal())

    sun.subscribe(state => {
        sunButton.setAttribute('aria-pressed', String(state.enabled))
    })
    sunButton.addEventListener('click', () => sun.setEnabled(!sun.enabled))

    let roleVisible = true
    roleButton.addEventListener('click', () => {
        roleVisible = !roleVisible
        roleButton.setAttribute('aria-pressed', String(roleVisible))
        setRoleVisible(roleVisible)
    })

    return available => {
        roleWarning.hidden = available
    }
}

export default setupClickGui
