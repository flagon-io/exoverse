package story

// Bowling is counted as in web/play/src/rules/play/bowling.ts: a game comes in ball by ball, and what it came to is worked out here.
const (
	pins      = 10
	frames    = 10
	paidGames = 5 // of one day
)

// totalOf is what a game came to. It is false for one that isn't over, or that can't be.
func totalOf(rolls []int) (int, bool) {
	at := func(i int) int {
		if i < len(rolls) {
			return rolls[i]
		}
		return -1
	}
	sum, i := 0, 0
	for range frames - 1 {
		a, b := at(i), at(i+1)
		switch {
		case a == pins:
			sum += a + max(0, b) + max(0, at(i+2))
			i++
		case a < 0 || b < 0 || a+b > pins:
			return 0, false
		case a+b == pins:
			sum += pins + max(0, at(i+2))
			i += 2
		default:
			sum += a + b
			i += 2
		}
	}
	// the last one has a third ball, for whoever cleared the lane in it
	a, b, c := at(i), at(i+1), at(i+2)
	if a < 0 || b < 0 || (a < pins && a+b > pins) {
		return 0, false
	}
	if a+b < pins {
		return sum + a + b, len(rolls) == i+2
	}
	if c < 0 || len(rolls) != i+3 || (a == pins && b < pins && b+c > pins) {
		return 0, false
	}
	return sum + a + b + c, true
}

// paysFor is what a game pays, by what it came to.
func paysFor(total int) int {
	pays := total / 10
	for _, more := range [][2]int{{100, 5}, {150, 10}, {200, 25}, {300, 200}} {
		if total >= more[0] {
			pays += more[1]
		}
	}
	return pays
}
