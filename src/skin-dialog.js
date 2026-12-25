const dialog = document.getElementById('skin-dialog')
const openButton = document.getElementById('skin-button')
const localFileButton = document.getElementById('skin-local-file')
const fileInput = document.getElementById('skin-file')
const urlInput = document.getElementById('skin-url')
const cancelButton = document.getElementById('skin-cancel')
const doneButton = document.getElementById('skin-done')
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
            const response = await fetch(url)
            if (!response.ok) throw new Error(`Skin request failed: ${response.status}`)
            await applyBlob(await response.blob())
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

    doneButton.addEventListener('click', loadFromUrl)

    urlInput.addEventListener('input', clearError)

    urlInput.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        doneButton.click()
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
