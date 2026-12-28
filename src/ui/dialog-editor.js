const dialog = document.getElementById('dialog-editor')
const title = document.getElementById('dialog-editor-title')
const input = document.getElementById('dialog-editor-input')
const error = document.getElementById('dialog-editor-error')
const applyButton = document.getElementById('dialog-editor-apply')
const cancelButton = document.getElementById('dialog-editor-cancel')

let current = null

const clearError = () => {
    error.textContent = ''
    error.hidden = true
}

const applyEdit = () => {
    const message = current.onCommit(input.value)
    if (message) {
        error.textContent = message
        error.hidden = false
        input.focus()
        return
    }
    dialog.close()
}

/**
 * Open the editor dialog for one value.
 *
 * The commit callback may return an error message to keep the dialog open.
 *
 * @param {object} options Editor options.
 * @param {string} options.value Initial value to display.
 * @param {string} options.label Dialog title and input label.
 * @param {(value: string) => string | void} options.onCommit Callback that applies the confirmed value.
 */
const openEditor = ({ value, label, onCommit }) => {
    current = { onCommit }
    title.textContent = label
    input.value = value
    clearError()
    dialog.showModal()
    input.focus()
    input.select()
}

applyButton.addEventListener('click', applyEdit)
cancelButton.addEventListener('click', () => dialog.close())

input.addEventListener('input', clearError)
input.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    applyEdit()
})

dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
})

dialog.addEventListener('close', () => {
    current = null
    clearError()
})

export default openEditor
