const dialog = document.getElementById('dialog-clickgui')
const openButton = document.getElementById('clickgui-button')
const sunButton = document.getElementById('clickgui-sun')

let sunEnabled = true

const setSunEnabled = enabled => {
    if (enabled === sunEnabled) return

    sunEnabled = enabled
    sunButton.setAttribute('aria-pressed', String(enabled))
    window.dispatchEvent(new CustomEvent('sun-change', { detail: enabled }))
}

/**
 * Connect the About dialog's ClickGUI button and the module panels.
 */
const setupClickGui = () => {
    openButton.addEventListener('click', () => dialog.showModal())

    sunButton.addEventListener('click', () => setSunEnabled(!sunEnabled))
}

export default setupClickGui
