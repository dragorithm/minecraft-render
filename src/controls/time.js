import openEditor from '../ui/dialog-editor.js'
import TICKS_PER_DAY from '../state/time-cycle.js'

const TICKS_PER_HALF_DAY = TICKS_PER_DAY / 2
const TIME_STEP = 100
const MINUTES_PER_DAY = 24 * 60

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
    const totalMinutes = Math.round((6 * 60 + (tick / 1000) * 60) % MINUTES_PER_DAY) % MINUTES_PER_DAY
    const hours = Math.floor(totalMinutes / 60)
    const minutes = Math.floor(totalMinutes % 60)
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Check whether a string contains only digits.
 *
 * @param {string} text Text to check.
 * @returns {boolean} Whether the text is a non-empty run of digits.
 */
const isDigits = text => {
    if (text === '') return false
    for (const char of text) {
        if (char < '0' || char > '9') return false
    }
    return true
}

/**
 * Parse an edited time into minutes since midnight.
 * Plain digits are treated as minutes; colon input is treated as H:m, with
 * each side up to two digits and either missing side treated as zero.
 *
 * @param {string} value Input value to parse.
 * @returns {number | null} Minutes since midnight, or null when invalid.
 */
const parseTime = value => {
    const input = value.trim()

    if (isDigits(input)) return Number(input) % MINUTES_PER_DAY

    const parts = input.split(':')
    if (parts.length !== 2) return null

    const [hoursText, minutesText] = parts
    if (hoursText.length > 2 || minutesText.length > 2) return null
    if ((hoursText !== '' && !isDigits(hoursText)) || (minutesText !== '' && !isDigits(minutesText))) return null

    const hours = hoursText === '' ? 0 : Number(hoursText)
    const minutes = minutesText === '' ? 0 : Number(minutesText)
    if (hours >= 24 || minutes >= 60) return null

    return hours * 60 + minutes
}

/**
 * Connect the time slider to the shared sun state.
 *
 * @param {import('../state/sun-state.js').default} sun Shared sun state.
 * @returns {(tick: number) => void} Function that sets the time by tick.
 */
const setupTime = sun => {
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
        timeSliderRoot.style.setProperty('--slider-progress', progress)
        timeLabel.textContent = formatTime(tick)
        sun.setTick(tick)
    }

    const getTickFromPointer = (event, half) => {
        const rect = timeSlider.getBoundingClientRect()
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left - 1) / (rect.width - 2)))
        const offset = Math.round((ratio * TICKS_PER_HALF_DAY) / TIME_STEP) * TIME_STEP
        if (half === 0) return Math.min(offset, TICKS_PER_HALF_DAY)
        return TICKS_PER_HALF_DAY + Math.min(offset, TICKS_PER_HALF_DAY)
    }

    let dragHalf = null

    timeSlider.addEventListener('input', () => {
        if (dragHalf === null) updateTime(Number(timeSlider.value))
    })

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
        event.preventDefault()
        updateTime(getTickFromPointer(event, dragHalf), dragHalf)
    })

    const endDrag = event => {
        if (dragHalf === null) return
        dragHalf = null
        if (timeSlider.hasPointerCapture(event.pointerId)) timeSlider.releasePointerCapture(event.pointerId)
    }

    timeSlider.addEventListener('pointerup', endDrag)
    timeSlider.addEventListener('pointercancel', endDrag)

    timeLabel.addEventListener('click', event => {
        event.preventDefault()
        event.stopPropagation()

        openEditor({
            value: timeLabel.textContent,
            label: 'Edit time',
            onCommit: value => {
                const minutes = parseTime(value)
                if (minutes === null) return 'Enter H:m or minutes'

                const tick = ((minutes - 6 * 60 + MINUTES_PER_DAY) % MINUTES_PER_DAY) * (1000 / 60)
                updateTime(Math.round(tick))
            },
        })
    })

    updateTime(Number(timeSlider.value))

    return updateTime
}

export default setupTime
