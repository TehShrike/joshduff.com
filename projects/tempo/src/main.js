import live from './live.js'
import steady from './steady.js'

// The ways to turn intervals into a tempo, under the values of the radio buttons in index.html.
// Each is called with { reset_after_beats } to start a measurement, and gives back { add_interval }.
// add_interval takes the ms between one tap and the next and returns the reading: { bpm, intervals }.
// - bpm is null until there is a tempo
// - intervals is newest first, each one { bpm, weight }: the tempo it would be on its own,
//   and its share of the average as a fraction of the newest one's share
// The intervals are kept inside the measurement. Starting another one is how to forget them.
const ALGORITHMS = { live, steady }

// A gap longer than this starts a new measurement instead of counting as one very slow beat.
// 3000ms is 20 BPM, slower than a metronome goes.
// It is the only limit on the gap after the first tap of a measurement, when there is no beat yet to compare it to.
const RESET_AFTER_MS = 3000

// So does a gap this many times as long as the current beat, which is a pause and not a beat.
// It is a little under 2 because skipping one tap makes a gap of about 2 beats.
// The measurement sees to this one itself, because only it knows the current beat.
const RESET_AFTER_BEATS = 1.75

// The steady algorithm keeps every interval, and the row has room for only the newest of them.
// This many is more than fits across a very wide window.
const INTERVALS_SHOWN = 100

// The pad is lit at the moment of the tap and dark again this much later
const FLASH_MS = 45

// The label on the pad gets darker with each tap, and after this many it is as dark as the pad
const TAPS_UNTIL_LABEL_IS_GONE = 8

const NO_READING = { bpm: null, intervals: [] }

const bpm_output = document.getElementById('bpm')
const interval_list = document.getElementById('intervals')
const algorithm_switch = document.getElementById('algorithm')
const pad = document.getElementById('pad')
const flash_layer = document.getElementById('flash')

// What the selected algorithm gave back. The first tap starts one: there is none before it.
let measurement

// An event.timeStamp: ms on the same clock as performance.now().
// -Infinity makes the next tap the first of a new measurement, because the gap before it is Infinity.
let last_tap_at = -Infinity

let taps_until_label_is_gone = TAPS_UNTIL_LABEL_IS_GONE

// The radio button is read when a measurement starts and not when the page loads,
// because a browser can bring a reloaded page back with the other one checked
const start_measurement = () => {
	const algorithm = ALGORITHMS[algorithm_switch.querySelector(':checked').value]

	return algorithm({ reset_after_beats: RESET_AFTER_BEATS })
}

const render = ({ bpm, intervals }) => {
	bpm_output.textContent = bpm === null ? '' : Math.round(bpm)

	// One tap in and no tempo yet: style.css shows an ellipsis.
	// A newly loaded page has none, because nothing has called render.
	bpm_output.classList.toggle('waiting', bpm === null)

	// Each interval is shown as the tempo it would be on its own, and is as dark as its share of the average
	interval_list.innerHTML = intervals
		.slice(0, INTERVALS_SHOWN)
		.map(interval => `<li style="opacity: ${interval.weight}">${Math.round(interval.bpm)}</li>`)
		.join('')
}

// event.timeStamp is when the press happened, which is earlier than when this code gets to run
const tap = event => {
	const since_last_tap = event.timeStamp - last_tap_at

	// Two taps at the same instant are one tap. Chrome has been seen to report a second one with the same
	// timeStamp when a click also brings its window to the front, and a gap of 0 would be a tempo of Infinity.
	if (since_last_tap <= 0) {
		return
	}

	last_tap_at = event.timeStamp

	// The tap that ends a long gap is the first of a new measurement, and the gap is not an interval
	if (since_last_tap > RESET_AFTER_MS) {
		measurement = start_measurement()
		render(NO_READING)
	} else {
		render(measurement.add_interval(since_last_tap))
	}

	taps_until_label_is_gone = Math.max(0, taps_until_label_is_gone - 1)
	pad.style.setProperty('--label-opacity', taps_until_label_is_gone / TAPS_UNTIL_LABEL_IS_GONE)

	// An experiment: once the label cannot be seen it is taken out of the page as well,
	// to find out whether it is what lets a double tap zoom on a phone
	if (taps_until_label_is_gone === 0) {
		pad.querySelectorAll('.hint').forEach(hint => hint.remove())
	}

	flash_layer.animate({ opacity: [ 1, 0 ] }, FLASH_MS)
}

// The reading on the page came from the other algorithm, so it goes, and the next tap starts a measurement
algorithm_switch.addEventListener('change', () => {
	last_tap_at = -Infinity
	render(NO_READING)

	// The ellipsis says that one tap has been counted, and none has
	bpm_output.classList.remove('waiting')
})

pad.addEventListener('pointerdown', event => {
	// 0 is a finger, a pen tip or the main mouse button
	if (event.button === 0) {
		tap(event)
	}
})

document.addEventListener('keydown', event => {
	// A key that is held down repeats
	if (event.code !== 'Space' || event.repeat) {
		return
	}

	// Space is only ever a tap here: it must not scroll the page, or press the radio button that was clicked last
	event.preventDefault()
	tap(event)
})

// Tapping the pad must never zoom the page, and a quick pair of taps is a double tap. touch-action: none
// in style.css is meant to see to that and does not always, in Safari on an iPhone. So the pad also cancels:
// - each touch as it starts and as it ends, so that Safari makes no tap of it, and so no double tap
// - gesturestart and gesturechange, which only Safari has, and which are how it reports a pinch
// The pointerdown has already fired by then. Touches on the rest of the page are left alone.
for (const type of [ 'touchstart', 'touchend', 'gesturestart', 'gesturechange' ]) {
	pad.addEventListener(type, event => event.preventDefault(), { passive: false })
}
