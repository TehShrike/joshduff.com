// The steady algorithm: a plain average of every interval since the measurement began.
// Each tap moves the reading less than the one before it did, so it settles on one number,
// and it is slow to follow a change of tempo.

const to_bpm = ms => 60000 / ms

// Starts a measurement. A gap reset_after_beats times as long as the average interval is a pause and not a beat.
export default ({ reset_after_beats }) => {
	// In ms, newest first, every one since the measurement began
	let intervals = []

	const average_interval = () => intervals.reduce((sum, ms) => sum + ms, 0) / intervals.length

	return {
		// Takes the ms between one tap and the next, and returns the reading that main.js shows
		add_interval: ms => {
			const is_pause = intervals.length > 0 && ms > average_interval() * reset_after_beats

			// The tap that ends a pause is the first of a new measurement, so the old intervals go.
			// Nothing else ever leaves this average: a pause counted as a beat would be in it for good.
			intervals = is_pause
				? []
				: [ ms, ...intervals ]

			return {
				bpm: intervals.length ? to_bpm(average_interval()) : null,
				intervals: intervals.map(ms => ({ bpm: to_bpm(ms), weight: 1 })),
			}
		},
	}
}
