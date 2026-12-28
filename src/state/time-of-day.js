import TICKS_PER_DAY from './time-cycle.js'

const MINUTES_PER_DAY = 24 * 60
const TICKS_PER_MINUTE = TICKS_PER_DAY / MINUTES_PER_DAY
const DAY_START_MINUTES = 6 * 60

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
 * Check whether an entered time is a valid H:m or minutes string.
 *
 * @param {string} timeInput Trimmed time text.
 * @returns {boolean} Whether the time input is valid.
 */
const isValidTime = timeInput => {
    if (isDigits(timeInput)) return true

    const parts = timeInput.split(':')
    if (parts.length !== 2) return false

    const [hoursText, minutesText] = parts
    if (hoursText.length > 2 || minutesText.length > 2) return false
    if ((hoursText !== '' && !isDigits(hoursText)) || (minutesText !== '' && !isDigits(minutesText))) return false

    const hours = hoursText === '' ? 0 : Number(hoursText)
    const minutes = minutesText === '' ? 0 : Number(minutesText)
    return hours < 24 && minutes < 60
}

/**
 * Parse a clock time into minutes since midnight without validating the input.
 * Plain digits are treated as minutes; colon input is treated as H:m, with each
 * side up to two digits and either missing side treated as zero.
 *
 * Use tryParseTimeToTick for user-entered values.
 *
 * @param {string} minutesOrClockText Valid H:m clock text or minutes since midnight.
 * @returns {number} Minutes since midnight.
 */
export const parseTimeToMinutes = minutesOrClockText => {
    const trimmedTime = minutesOrClockText.trim()
    if (isDigits(trimmedTime)) return Number(trimmedTime) % MINUTES_PER_DAY

    const [hoursText, minutesText] = trimmedTime.split(':')
    const hours = hoursText === '' ? 0 : Number(hoursText)
    const minutes = minutesText === '' ? 0 : Number(minutesText)
    return hours * 60 + minutes
}

/**
 * Convert a valid clock time into a sun tick within a day without validating it.
 *
 * @param {string} minutesOrClockText Valid "06:00"-style clock text or minutes since midnight.
 * @returns {number} Sun tick.
 */
export const parseTimeToTick = minutesOrClockText => {
    const minutes = parseTimeToMinutes(minutesOrClockText)
    return Math.round(((minutes - DAY_START_MINUTES + MINUTES_PER_DAY) % MINUTES_PER_DAY) * TICKS_PER_MINUTE)
}

/**
 * Validate user-entered time text and convert it into a sun tick.
 *
 * @param {string} minutesOrClockText User-entered "06:00"-style clock text or minutes since midnight.
 * @returns {number | null} Sun tick, or null when the input is invalid.
 */
export const tryParseTimeToTick = minutesOrClockText => {
    if (!isValidTime(minutesOrClockText.trim())) return null
    return parseTimeToTick(minutesOrClockText)
}

/**
 * Convert a tick value into a 24-hour time string.
 *
 * @param {number} sunTick Tick value within a day.
 * @returns {string} Time formatted as HH:MM.
 */
export const formatTime = sunTick => {
    const totalMinutes = Math.round((DAY_START_MINUTES + (sunTick / TICKS_PER_DAY) * MINUTES_PER_DAY) % MINUTES_PER_DAY) % MINUTES_PER_DAY
    const hours = Math.floor(totalMinutes / 60)
    const minutes = Math.floor(totalMinutes % 60)
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}
