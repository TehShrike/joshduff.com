import live from './live.js'
import steady from './steady.js'

const ALGORITHMS = { live, steady }

const MIN_BPM = 20
const RESET_AFTER_MS = 60_000 / MIN_BPM
// < 2 so a single missed beat resets
const RESET_AFTER_BEATS = 1.75
const MAX_VISIBLE_INTERVALS = 100
const FLASH_MS = 45
const TAPS_TO_HIDE_HINT = 8
const PRIMARY_BUTTON = 0

const NO_READING = { bpm: null, intervals: [] }

const bpm_output = document.getElementById('bpm')
const interval_list = document.getElementById('intervals')
const algorithm_switch = document.getElementById('algorithm')
const pad = document.getElementById('pad')
const flash_layer = document.getElementById('flash')

let measurement = null
let last_tap_at = null
let taps_until_hint_hidden = TAPS_TO_HIDE_HINT

const start_measurement = () => {
	const algorithm = ALGORITHMS[algorithm_switch.querySelector(':checked').value]

	return algorithm({
		reset_after_beats: RESET_AFTER_BEATS,
		max_intervals: MAX_VISIBLE_INTERVALS,
	})
}

const render = ({ bpm, intervals }, { waiting = bpm === null } = {}) => {
	bpm_output.textContent = bpm === null ? '' : Math.round(bpm)
	bpm_output.classList.toggle('waiting', waiting)

	interval_list.innerHTML = intervals
		.slice(0, MAX_VISIBLE_INTERVALS)
		.map(interval => `<li style="opacity: ${interval.weight}">${Math.round(interval.bpm)}</li>`)
		.join('')
}

const tap = event => {
	const since_last_tap = last_tap_at === null ? null : event.timeStamp - last_tap_at

	// Ignore duplicate/same-instant events (e.g. Chrome window-focus click) and avoid 0ms -> Infinity BPM
	if (since_last_tap !== null && since_last_tap <= 0) {
		return
	}

	last_tap_at = event.timeStamp

	if (since_last_tap === null || since_last_tap > RESET_AFTER_MS) {
		measurement = start_measurement()
		render(NO_READING)
	} else {
		render(measurement.add_interval(since_last_tap))
	}

	if (taps_until_hint_hidden > 0) {
		taps_until_hint_hidden -= 1
		pad.style.setProperty('--hint-opacity', taps_until_hint_hidden / TAPS_TO_HIDE_HINT)
	}

	flash_layer.animate({ opacity: [ 1, 0 ] }, FLASH_MS)
}

algorithm_switch.addEventListener('change', () => {
	measurement = null
	last_tap_at = null
	render(NO_READING, { waiting: false })
})

pad.addEventListener('pointerdown', event => {
	if (event.button === PRIMARY_BUTTON && !event.ctrlKey) {
		tap(event)
	}
})

document.addEventListener('keydown', event => {
	if (event.code !== 'Space' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
		return
	}

	event.preventDefault()
	tap(event)
})

// iOS Safari can still double-tap or pinch zoom despite touch-action: none
for (const type of [ 'touchstart', 'touchend', 'gesturestart', 'gesturechange' ]) {
	pad.addEventListener(type, event => event.preventDefault(), { passive: false })
}
