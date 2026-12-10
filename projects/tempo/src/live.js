// The live algorithm: an average of the last few intervals in which the newer ones count for more,
// so the reading follows a change of tempo within a few taps.

// How many of the most recent intervals make up the average.
// More of them gives a steadier reading that is slower to follow a change of tempo.
const INTERVAL_COUNT = 8

// A straight ramp: the newest interval weighs INTERVAL_COUNT, the next one 1 less, and the oldest that is kept weighs 1.
// Halving at each step (1/2, 1/4, 1/8...) follows a tempo change sooner, but the last two intervals
// then make up three quarters of the reading, so it jumps around with every early or late tap.
// An interval's age is its index in intervals.
const weight_at = age => INTERVAL_COUNT - age

const to_bpm = ms => 60000 / ms

// Starts a measurement. A gap reset_after_beats times as long as the average interval is a pause and not a beat.
export default ({ reset_after_beats }) => {
	// In ms, newest first, at most INTERVAL_COUNT of them
	let intervals = []

	const average_interval = () => {
		let weighted_sum = 0
		let total_weight = 0

		intervals.forEach((ms, age) => {
			weighted_sum += ms * weight_at(age)
			total_weight += weight_at(age)
		})

		return weighted_sum / total_weight
	}

	return {
		// Takes the ms between one tap and the next, and returns the reading that main.js shows
		add_interval: ms => {
			const is_pause = intervals.length > 0 && ms > average_interval() * reset_after_beats

			// The tap that ends a pause is the first of a new measurement, so the old intervals go
			intervals = is_pause
				? []
				: [ ms, ...intervals ].slice(0, INTERVAL_COUNT)

			return {
				bpm: intervals.length ? to_bpm(average_interval()) : null,
				intervals: intervals.map((ms, age) => ({
					bpm: to_bpm(ms),
					weight: weight_at(age) / weight_at(0),
				})),
			}
		},
	}
}
