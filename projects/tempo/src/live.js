const WINDOW_SIZE = 8

// Linear decay instead of halving so the reading doesn't jump with every slightly off tap
const weight_at = age => WINDOW_SIZE - age

const to_bpm = ms => 60_000 / ms

export default ({ reset_after_beats }) => {
	let intervals_ms = []

	const average_interval = () => {
		let weighted_sum = 0
		let total_weight = 0

		intervals_ms.forEach((ms, age) => {
			weighted_sum += ms * weight_at(age)
			total_weight += weight_at(age)
		})

		return weighted_sum / total_weight
	}

	return {
		add_interval: ms => {
			const is_pause = intervals_ms.length > 0 && ms > average_interval() * reset_after_beats

			intervals_ms = is_pause
				? []
				: [ ms, ...intervals_ms ].slice(0, WINDOW_SIZE)

			return {
				bpm: intervals_ms.length ? to_bpm(average_interval()) : null,
				intervals: intervals_ms.map((interval_ms, age) => ({
					bpm: to_bpm(interval_ms),
					weight: weight_at(age) / weight_at(0),
				})),
			}
		},
	}
}
