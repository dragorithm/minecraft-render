const canvas = document.getElementById('skin-viewer')
const downloadButton = document.getElementById('download')

/**
 * Download the current canvas image without any overlay elements.
 */
const downloadImage = () => {
    const link = document.createElement('a')
    link.download = 'minecraft-render.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
}

/**
 * Connect the download button to the canvas export.
 */
const setupDownload = () => {
    downloadButton.addEventListener('click', downloadImage)
}

export default setupDownload
