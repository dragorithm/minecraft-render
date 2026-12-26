const dialog = document.getElementById('dialog-about')
const openButton = document.getElementById('about-button')
const closeButton = document.getElementById('about-close')

/**
 * Connect the About button with its dialog.
 */
const setupAbout = () => {
    openButton.addEventListener('click', () => dialog.showModal())
    closeButton.addEventListener('click', () => dialog.close())

    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close()
    })
}

export default setupAbout
