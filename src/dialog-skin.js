import skinRequest from './skin-request.js'

const dialog = document.getElementById('dialog-skin')
const openButton = document.getElementById('skin-button')
const localFileButton = document.getElementById('skin-local-file')
const fileInput = document.getElementById('skin-file')
const urlInput = document.getElementById('skin-url')
const doneButton = document.getElementById('skin-done')
const playerInput = document.getElementById('skin-player')
const parseButton = document.getElementById('skin-parse')
const errorMessage = document.getElementById('skin-error')

let previousFocus = null

const clearError = () => {
    errorMessage.textContent = ''
    errorMessage.hidden = true
}

const showError = error => {
    errorMessage.textContent = error instanceof Error ? error.message : 'Skin request failed'
    errorMessage.hidden = false
}

const closeDialog = () => {
    if (!dialog.open) return
    clearError()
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
    const applyBlob = async blob => onSkinFile(await readFile(blob))

    const loadFromUrl = async () => {
        const url = urlInput.value.trim()
        if (url === '') return

        clearError()
        try {
            await applyBlob(await skinRequest.fetchSkin(url))
            urlInput.value = ''
            closeDialog()
        } catch (error) {
            showError(error)
        }
    }

    openButton.addEventListener('click', () => {
        previousFocus = document.activeElement
        clearError()
        dialog.showModal()
        localFileButton.focus()
    })

    localFileButton.addEventListener('click', () => fileInput.click())

    fileInput.addEventListener('change', async () => {
        const [file] = fileInput.files ?? []
        if (!file) return

        clearError()
        try {
            await applyBlob(file)
            closeDialog()
        } catch (error) {
            showError(error)
        } finally {
            fileInput.value = ''
        }
    })

    parseButton.addEventListener('click', async () => {
        const username = playerInput.value.trim()
        if (username === '') return

        clearError()
        try {
            urlInput.value = await skinRequest.getPlayerSkin(username)
        } catch (error) {
            showError(error)
        }
    })

    playerInput.addEventListener('input', clearError)

    doneButton.addEventListener('click', loadFromUrl)

    urlInput.addEventListener('input', clearError)

    urlInput.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        doneButton.click()
    })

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
