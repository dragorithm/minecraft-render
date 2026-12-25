const TICKS_PER_HALF_DAY = 12000
const TICKS_PER_DAY = 24000
const TIME_STEP = 100

const timeSlider = document.getElementById('time')
const timeLabel = document.getElementById('time-label')
const timeSliderRoot = document.getElementById('time-slider')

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
    let activeHalf = 0

    const updateTime = (tick, half) => {
        if (half === undefined) {
            if (tick < TICKS_PER_HALF_DAY) half = 0
            else if (tick > TICKS_PER_HALF_DAY) half = 1
            else half = activeHalf
        }

        activeHalf = half
        const progress = (tick - half * TICKS_PER_HALF_DAY) / TICKS_PER_HALF_DAY

        timeSlider.value = String(tick)
        timeSliderRoot.dataset.active = half === 1 ? 'night' : 'day'
        timeSliderRoot.style.setProperty('--time-progress', progress)
        timeLabel.textContent = formatTime(tick)
        window.dispatchEvent(new CustomEvent('time-change', { detail: tick }))
    }

    const getTickFromPointer = (event, half) => {
        const rect = timeSlider.getBoundingClientRect()
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left - 1) / (rect.width - 2)))
        const offset = Math.round((ratio * TICKS_PER_HALF_DAY) / TIME_STEP) * TIME_STEP
        if (half === 0) return Math.min(offset, TICKS_PER_HALF_DAY)
        return TICKS_PER_HALF_DAY + Math.min(offset, TICKS_PER_HALF_DAY)
    }

    let dragHalf = null

    timeSlider.addEventListener('input', () => updateTime(Number(timeSlider.value)))

    timeSlider.addEventListener('pointerdown', event => {
        if (event.button !== 0) return
        event.preventDefault()
        timeSlider.focus()

        const rect = timeSlider.getBoundingClientRect()
        dragHalf = event.clientY - rect.top < rect.height / 2 ? 0 : 1
        timeSlider.setPointerCapture(event.pointerId)
        updateTime(getTickFromPointer(event, dragHalf), dragHalf)
    })

    timeSlider.addEventListener('pointermove', event => {
        if (dragHalf === null) return
        updateTime(getTickFromPointer(event, dragHalf), dragHalf)
    })

    const endDrag = event => {
        if (dragHalf === null) return
        dragHalf = null
        if (timeSlider.hasPointerCapture(event.pointerId)) timeSlider.releasePointerCapture(event.pointerId)
    }

    timeSlider.addEventListener('pointerup', endDrag)
    timeSlider.addEventListener('pointercancel', endDrag)
    updateTime(Number(timeSlider.value))
}

export default setupTime
