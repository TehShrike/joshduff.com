const to_bpm = ms => 60_000 / ms

export default ({ reset_after_beats, max_intervals = Infinity }) => {
	let sum_ms = 0
	let count = 0
	let recent_intervals_ms = []

	return {
		add_interval: ms => {
			const is_pause = count > 0 && ms > (sum_ms / count) * reset_after_beats

			if (is_pause) {
				sum_ms = 0
				count = 0
				recent_intervals_ms = []
			} else {
				sum_ms += ms
				count += 1
				recent_intervals_ms.unshift(ms)
				if (recent_intervals_ms.length > max_intervals) {
					recent_intervals_ms.length = max_intervals
				}
			}

			return {
				bpm: count > 0 ? to_bpm(sum_ms / count) : null,
				intervals: recent_intervals_ms.map(interval_ms => ({
					bpm: to_bpm(interval_ms),
					weight: 1,
				})),
			}
		},
	}
}
