package land

import "testing"

// What the map says about a walkway wins over how steep the ground is, and stairs.ts goes by these.
func TestWhatTheMapSaysAboutAClimb(t *testing.T) {
	line := []Point{{0, 0}, {0, 30}, {0, 60}}
	for name, c := range map[string]struct {
		tags Tags
		kind string
		want Road
	}{
		"counted steps": {Tags{"highway": "steps", "step_count": "48", "handrail": "yes", "ramp:stroller": "yes"}, "walk", Road{Steps: true, Tread: 1.25, Rail: 1, Slide: true}},
		"bare steps":    {Tags{"highway": "steps", "handrail": "no", "step_count": "many"}, "walk", Road{Steps: true, Rail: -1}},
		"wheelchairs":   {Tags{"highway": "footway", "wheelchair": "yes"}, "walk", Road{Rolls: true}},
		"bicycles":      {Tags{"highway": "path", "bicycle": "designated"}, "walk", Road{Rolls: true}},
		"a cycleway":    {Tags{"highway": "cycleway"}, "walk", Road{Rolls: true}},
		"just a path":   {Tags{"highway": "path", "bicycle": "no", "wheelchair": "no"}, "walk", Road{}},
		"a street":      {Tags{"highway": "residential", "bicycle": "yes"}, "street", Road{}},
	} {
		got := Road{Steps: c.want.Steps, Kind: c.kind}
		climb(&got, c.tags, line)
		if got.Steps != c.want.Steps || got.Tread != c.want.Tread || got.Rail != c.want.Rail || got.Slide != c.want.Slide || got.Rolls != c.want.Rolls {
			t.Errorf("%s: %+v, want %+v", name, got, c.want)
		}
	}
	if w := wide(Tags{"highway": "steps", "width": "3"}); w < 9.8 || w > 9.9 {
		t.Errorf("steps three meters wide are %v feet", w)
	}
}
