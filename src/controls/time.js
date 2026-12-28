import openEditor from '../ui/dialog-editor.js'
import TICKS_PER_DAY from '../state/time-cycle.js'
import { formatTime, tryParseTimeToTick } from '../state/time-of-day.js'

const TICKS_PER_HALF_DAY = TICKS_PER_DAY / 2
const TIME_STEP = 100

const timeSlider = document.getElementById('time')
const timeLabel = document.getElementById('time-label')
const timeSliderRoot = document.getElementById('time-slider')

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
                const tick = tryParseTimeToTick(value)
                if (tick === null) return 'Enter H:m or minutes'

                updateTime(tick)
            },
        })
    })

    updateTime(Number(timeSlider.value))

    return updateTime
}

export default setupTime
