const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const sunButton = document.getElementById('clickgui-sun')

/**
 * Connect the top-right ClickGUI button and the module panels.
 *
 * @param {import('./sun-state.js').default} sun Shared sun state.
 */
const setupClickGui = sun => {
    openButton.addEventListener('click', () => dialog.showModal())

    sun.subscribe(state => {
        sunButton.setAttribute('aria-pressed', String(state.enabled))
    })
    sunButton.addEventListener('click', () => sun.setEnabled(!sun.enabled))
}

export default setupClickGui
