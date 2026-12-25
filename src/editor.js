const editor = document.getElementById('editor')

let current = null

/**
 * Commit or cancel the active edit and hide the input.
 *
 * @param {boolean} commit Whether to apply the current input value.
 */
const finishEditing = commit => {
    if (!current) return

    const { onCommit } = current
    current = null
    editor.hidden = true

    if (commit) onCommit(editor.value)
    editor.value = ''
}

/**
 * Show the centred input and apply its value when the user confirms or blurs it.
 *
 * @param {object} options Editor options.
 * @param {string} options.value Initial value to display.
 * @param {string} options.label Accessible label for the input.
 * @param {(value: string) => void} options.onCommit Callback receiving the confirmed value.
 */
const openEditor = ({ value, label, onCommit }) => {
    current = { onCommit }
    editor.value = value
    editor.setAttribute('aria-label', label)
    editor.hidden = false
    editor.focus()
    editor.select()
}

editor.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault()
        finishEditing(true)
    } else if (event.key === 'Escape') {
        event.preventDefault()
        finishEditing(false)
    }
})

editor.addEventListener('blur', () => finishEditing(true))

export default openEditor
