const dialog = document.getElementById('skin-dialog')
const openButton = document.getElementById('skin-button')
const localFileButton = document.getElementById('skin-local-file')
const fileInput = document.getElementById('skin-file')
const urlInput = document.getElementById('skin-url')
const cancelButton = document.getElementById('skin-cancel')

let previousFocus = null

const closeDialog = () => {
    if (!dialog.open) return
    dialog.close()
    previousFocus?.focus()
}

const readFile = file =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.addEventListener('load', () => resolve(reader.result))
        reader.addEventListener('error', () => reject(reader.error))
        reader.readAsDataURL(file)
    })

/**
 * Connect the top-right Skin button and its upload dialog to the viewer.
 *
 * @param {(source: string) => Promise<void>} onSkinFile Apply an uploaded skin source.
 */
const setupSkinDialog = onSkinFile => {
    openButton.addEventListener('click', () => {
        previousFocus = document.activeElement
        dialog.showModal()
        localFileButton.focus()
    })

    localFileButton.addEventListener('click', () => fileInput.click())

    fileInput.addEventListener('change', async () => {
        const [file] = fileInput.files ?? []
        if (!file) return

        try {
            await onSkinFile(await readFile(file))
        } finally {
            fileInput.value = ''
            closeDialog()
        }
    })

    cancelButton.addEventListener('click', closeDialog)

    dialog.addEventListener('cancel', event => {
        event.preventDefault()
        closeDialog()
    })

    dialog.addEventListener('click', event => {
        if (event.target === dialog) closeDialog()
    })

    dialog.addEventListener('focusout', event => {
        if (dialog.open && event.relatedTarget && !dialog.contains(event.relatedTarget)) closeDialog()
    })
}

export default setupSkinDialog
