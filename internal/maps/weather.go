package maps

import (
	"encoding/json/v2"
	"fmt"
	"math"
	"net/url"
	"time"

	"github.com/flagon-io/exoverse/internal/web"
)

// Outside is the weather. Cloud: from 0 to 1. Hard: how hard it rains or snows, from 0 to 1. Wind in feet a second, temperature in °F.
type Outside struct {
	Sky         string  `json:"sky"` // clear, cloudy, fog, rain or snow
	Say         string  `json:"say"`
	Hard        float64 `json:"hard"`
	Cloud       float64 `json:"cloud"`
	Wind        float64 `json:"wind"`
	Temperature float64 `json:"temperature"`
	Day         bool    `json:"day"`
	Thunder     bool    `json:"thunder"`
	// Clock is how many seconds its clocks are ahead of Greenwich.
	Clock *float64 `json:"clock"`
}

// readSky is what the numbers of the World Meteorological Organization mean, as far as one can see it.
func readSky(code int) Outside {
	const soft, some, much = 0.35, 0.65, 1
	pick := func(is bool, a, b string) string {
		if is {
			return a
		}
		return b
	}
	is := func(sky, say string, hard float64) Outside { return Outside{Sky: sky, Say: say, Hard: hard} }
	switch {
	case code <= 1:
		return is("clear", pick(code == 0, "Clear", "Mostly clear"), 0)
	case code <= 3:
		return is("cloudy", pick(code == 2, "Some clouds", "Overcast"), 0)
	case code <= 48:
		return is("fog", "Fog", 0)
	case code <= 57:
		// it comes in three strengths, and none of them is worth an umbrella
		return is("rain", "Drizzle", map[int]float64{51: 0.15, 53: 0.2}[code]+map[bool]float64{true: 0.28}[code != 51 && code != 53])
	case code == 63:
		return is("rain", "Rain", some)
	case code == 61 || code == 66:
		return is("rain", "Light rain", soft)
	case code <= 67:
		return is("rain", "Heavy rain", much)
	case code == 71:
		return is("snow", "Light snow", soft)
	case code == 75:
		return is("snow", "Heavy snow", much)
	case code <= 77:
		return is("snow", "Snow", some)
	case code <= 82:
		return is("rain", "Showers", map[int]float64{80: soft, 81: some}[code]+map[bool]float64{true: much}[code != 80 && code != 81])
	case code <= 86:
		return is("snow", "Snow showers", map[bool]float64{true: soft, false: much}[code == 85])
	}
	return is("rain", "Thunderstorm", much)
}

// WeatherAt is what it is like outside, from Open-Meteo, which is free and takes no key. It is asked for the middle of a square a
// quarter of a degree wide, some seventeen miles, and never for the spot itself; and at most every quarter of an hour.
func (m *Maps) WeatherAt(lat, lon float64) (*Outside, error) {
	const square = 0.25
	a, b := (math.Floor(lat/square)+0.5)*square, (math.Floor(lon/square)+0.5)*square
	return m.weather.get(fmt.Sprint(a, " ", b), func() (*Outside, error) {
		q := url.Values{"latitude": {fmt.Sprint(a)}, "longitude": {fmt.Sprint(b)}, "current": {"temperature_2m,weather_code,cloud_cover,wind_speed_10m,is_day"}, "temperature_unit": {"fahrenheit"}, "wind_speed_unit": {"mph"}, "timezone": {"auto"}}
		raw, err := m.get("the weather service", m.cfg.Weather+"?"+q.Encode(), 10*time.Second, mb)
		if err != nil {
			return nil, err
		}
		var got struct {
			Current *struct {
				Temperature float64 `json:"temperature_2m"`
				Code        int     `json:"weather_code"`
				Cloud       float64 `json:"cloud_cover"`
				Wind        float64 `json:"wind_speed_10m"`
				Day         int     `json:"is_day"`
			} `json:"current"`
			Clock *float64 `json:"utc_offset_seconds"`
		}
		if err := json.Unmarshal(raw, &got); err != nil || got.Current == nil {
			return nil, web.Broke("the weather service sent something else", nil)
		}
		c := got.Current
		o := readSky(c.Code)
		o.Cloud, o.Wind, o.Temperature, o.Day, o.Thunder, o.Clock = c.Cloud/100, c.Wind*1.467, c.Temperature, c.Day != 0, c.Code >= 95, got.Clock
		return &o, nil
	})
}
