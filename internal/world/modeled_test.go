package world

import (
	"testing"

	"github.com/flagon-io/exoverse/internal/land"
	"github.com/flagon-io/exoverse/internal/maps"
)

func TestARealBuildingIsNoShopOfOurs(t *testing.T) {
	s := &Service{maps: &maps.Maps{Modeled: map[int64]*maps.Modeled{8: {Name: "A library", High: 89, Raw: []byte(`{}`)}}}}
	all := []land.Building{{ID: 8, Trade: "coffee", Sign: 3, Parts: []land.Part{{}}}, {ID: 16, Trade: "coffee", Sign: 3}}
	s.modeled(all)
	if b := all[0]; b.Trade != "" || b.Sign != 0 || b.Parts != nil || b.High != 89 || b.Made == nil {
		t.Errorf("got %+v", b)
	}
	if b := all[1]; b.Trade != "coffee" || b.Sign != 3 || b.Made != nil {
		t.Errorf("the one next to it: %+v", b)
	}
}
