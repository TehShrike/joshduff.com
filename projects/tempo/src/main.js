// How many of the most recent intervals make up the average.
// More of them gives a steadier reading that is slower to follow a change of tempo.
const INTERVAL_COUNT = 8

// A gap longer than this starts a new measurement instead of counting as one very slow beat.
// 3000ms is 20 BPM, slower than a metronome goes.
const RESET_AFTER_MS = 3000

// So does a gap this many times as long as the current beat, which is a pause and not a beat.
// It is a little under 2 because skipping one tap makes a gap of about 2 beats.
const RESET_AFTER_BEATS = 1.75

// The pad is lit at the moment of the tap and dark again this much later
const FLASH_MS = 45

const bpmOutput = document.getElementById('bpm')
const intervalList = document.getElementById('intervals')
const pad = document.getElementById('pad')
const flashLayer = document.getElementById('flash')

// In ms, newest first, at most INTERVAL_COUNT of them
let intervals = []

// An event.timeStamp: ms on the same clock as performance.now()
let lastTapAt = -Infinity

// The label on the pad gets darker with each tap, and after this many more it is as dark as the pad
let tapsUntilLabelIsGone = INTERVAL_COUNT

// A straight ramp: the newest interval weighs INTERVAL_COUNT, the next one 1 less, and the oldest that is kept weighs 1.
// Halving at each step (1/2, 1/4, 1/8...) follows a tempo change sooner, but the last two intervals
// then make up three quarters of the reading, so it jumps around with every early or late tap.
// An interval's age is its index in intervals.
const weightAt = age => INTERVAL_COUNT - age

const averageInterval = () => {
	let weightedSum = 0
	let totalWeight = 0

	intervals.forEach((ms, age) => {
		weightedSum += ms * weightAt(age)
		totalWeight += weightAt(age)
	})

	return weightedSum / totalWeight
}

const toBpm = ms => Math.round(60000 / ms)

const render = () => {
	bpmOutput.textContent = intervals.length ? toBpm(averageInterval()) : ''

	// One tap in and no tempo yet: style.css shows an ellipsis.
	// Nothing calls render before the first tap, so a newly loaded page has no ellipsis.
	bpmOutput.classList.toggle('waiting', intervals.length === 0)

	// Each interval is shown as the tempo it would be on its own, and is as dark as its share of the average
	intervalList.innerHTML = intervals
		.map((ms, age) => `<li style="opacity: ${weightAt(age) / weightAt(0)}">${toBpm(ms)}</li>`)
		.join('')
}

// event.timeStamp is when the press happened, which is earlier than when this code gets to run
const tap = event => {
	const sinceLastTap = event.timeStamp - lastTapAt

	// Two taps at the same instant are one tap. Chrome has been seen to report a second one with the same
	// timeStamp when a click also brings its window to the front, and a gap of 0 would be a tempo of Infinity.
	if (sinceLastTap <= 0) {
		return
	}

	lastTapAt = event.timeStamp

	const isPause = sinceLastTap > RESET_AFTER_MS
		|| (intervals.length > 0 && sinceLastTap > averageInterval() * RESET_AFTER_BEATS)

	// The tap that ends a pause is the first of a new measurement, so the old intervals go
	intervals = isPause
		? []
		: [ sinceLastTap, ...intervals ].slice(0, INTERVAL_COUNT)

	tapsUntilLabelIsGone = Math.max(0, tapsUntilLabelIsGone - 1)
	pad.style.setProperty('--label-opacity', tapsUntilLabelIsGone / INTERVAL_COUNT)

	// An experiment: once the label cannot be seen it is taken out of the page as well,
	// to find out whether it is what lets a double tap zoom on a phone
	if (tapsUntilLabelIsGone === 0) {
		pad.querySelectorAll('.hint').forEach(hint => hint.remove())
	}

	flashLayer.animate({ opacity: [ 1, 0 ] }, FLASH_MS)
	render()
}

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

	// Space is only ever a tap here: it must not scroll the page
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
