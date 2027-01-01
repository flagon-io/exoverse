package world

import "testing"

// Towns and public places on either side: none of them is anybody's home.
func TestHomesInTheStates(t *testing.T) {
	for name, c := range map[string]struct {
		at LatLon
		in bool
	}{
		"Denver": {LatLon{Lat: 39.74, Lon: -104.99}, true}, "New York": {LatLon{Lat: 40.71, Lon: -74.01}, true}, "Los Angeles": {LatLon{Lat: 34.05, Lon: -118.24}, true}, "Miami": {LatLon{Lat: 25.76, Lon: -80.19}, true},
		"Key West": {LatLon{Lat: 24.555, Lon: -81.78}, true}, "Nantucket": {LatLon{Lat: 41.28, Lon: -70.1}, true}, "New Orleans": {LatLon{Lat: 29.95, Lon: -90.07}, true}, "Houston": {LatLon{Lat: 29.76, Lon: -95.37}, true},
		"San Francisco": {LatLon{Lat: 37.77, Lon: -122.42}, true}, "Portland": {LatLon{Lat: 45.52, Lon: -122.68}, true}, "Seattle": {LatLon{Lat: 47.61, Lon: -122.33}, true}, "Boston": {LatLon{Lat: 42.36, Lon: -71.06}, true},
		"Chicago": {LatLon{Lat: 41.88, Lon: -87.63}, true}, "Hatteras": {LatLon{Lat: 35.22, Lon: -75.69}, true}, "Eureka": {LatLon{Lat: 40.8, Lon: -124.16}, true}, "Marquette": {LatLon{Lat: 46.54, Lon: -87.4}, true},
		"Anchorage": {LatLon{Lat: 61.22, Lon: -149.9}, true}, "Nome": {LatLon{Lat: 64.5, Lon: -165.4}, true}, "Sitka": {LatLon{Lat: 57.05, Lon: -135.33}, true}, "Unalaska": {LatLon{Lat: 53.87, Lon: -166.53}, true},
		"Honolulu": {LatLon{Lat: 21.31, Lon: -157.86}, true}, "San Juan": {LatLon{Lat: 18.4, Lon: -66.06}, true},
		"Toronto": {LatLon{Lat: 43.65, Lon: -79.38}, false}, "Montreal": {LatLon{Lat: 45.5, Lon: -73.57}, false}, "Vancouver": {LatLon{Lat: 49.28, Lon: -123.12}, false}, "Calgary": {LatLon{Lat: 51.05, Lon: -114.07}, false},
		"Halifax": {LatLon{Lat: 44.65, Lon: -63.58}, false}, "Whitehorse": {LatLon{Lat: 60.72, Lon: -135.06}, false}, "Monterrey": {LatLon{Lat: 25.69, Lon: -100.32}, false}, "Mexico City": {LatLon{Lat: 19.43, Lon: -99.13}, false},
		"Havana": {LatLon{Lat: 23.11, Lon: -82.37}, false}, "Nassau": {LatLon{Lat: 25.04, Lon: -77.35}, false}, "Rome": {LatLon{Lat: 41.89, Lon: 12.49}, false}, "Tokyo": {LatLon{Lat: 35.68, Lon: 139.69}, false}, "at sea": {LatLon{Lat: 10, Lon: -30}, false},
	} {
		if in, _ := inStates(c.at); in != c.in {
			t.Errorf("%s: %v", name, in)
		}
	}
	// next to a border the map has the last word
	for name, at := range map[string]LatLon{"Detroit": {Lat: 42.33, Lon: -83.05}, "El Paso": {Lat: 31.76, Lon: -106.49}, "San Ysidro": {Lat: 32.55, Lon: -117.04}, "Niagara Falls": {Lat: 43.09, Lon: -79.06}, "Blaine": {Lat: 48.99, Lon: -122.75}, "Hyder": {Lat: 55.92, Lon: -130.02}, "Laredo": {Lat: 27.51, Lon: -99.5}, "Sault Ste. Marie": {Lat: 46.5, Lon: -84.35}, "Skagway": {Lat: 59.46, Lon: -135.31}, "Point Roberts": {Lat: 48.985, Lon: -123.06}} {
		if _, sure := inStates(at); sure {
			t.Errorf("%s: too sure of itself", name)
		}
	}
}
