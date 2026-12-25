const timeSlider = document.getElementById('time')
const timeLabel = document.getElementById('time-label')

/**
 * Convert a tick value into a 24-hour time string.
 *
 * @param {number} tick Tick value within a day.
 * @returns {string} Time formatted as HH:MM.
 */
const formatTime = tick => {
    const totalMinutes = (6 * 60 + (tick / 1000) * 60) % (24 * 60)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = Math.floor(totalMinutes % 60)
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Connect the time slider to the page and broadcast tick changes.
 */
const setupTime = () => {
    const updateTime = () => {
        const tick = Number(timeSlider.value)
        timeLabel.textContent = formatTime(tick)
        window.dispatchEvent(new CustomEvent('time-change', { detail: tick }))
    }

    timeSlider.addEventListener('input', updateTime)
    updateTime()
}

export default setupTime
