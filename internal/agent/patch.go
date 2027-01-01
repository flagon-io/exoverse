package agent

import (
	"fmt"
	"net/http"
	"slices"
	"strconv"
	"strings"

	"github.com/flagon-io/exoverse/internal/web"
)

// A home is large, and most changes to it are small. So a part of it can be read and written by where it is: /buildings/house/walls/around.
// It is JSON Pointer, except that what has an id in a list goes by that as well as by its number.

func steps(at string) ([]string, error) {
	if at == "" || at == "/" {
		return nil, nil
	}
	if at[0] != '/' {
		return nil, web.Refuse(http.StatusBadRequest, "%s: a place begins with a slash, as in /buildings/house/walls", at)
	}
	all := strings.Split(at[1:], "/")
	for i := range all {
		all[i] = strings.ReplaceAll(strings.ReplaceAll(all[i], "~1", "/"), "~0", "~")
	}
	return all, nil
}

// indexOf is where in a list something is, or -1.
func indexOf(list []any, step string) int {
	if i := slices.IndexFunc(list, func(v any) bool { o, _ := v.(map[string]any); return o != nil && o["id"] == step }); i >= 0 {
		return i
	}
	if n, err := strconv.Atoi(step); err == nil && n >= 0 && n < len(list) {
		return n
	}
	return -1
}

// at is a part of something.
func at(v any, where string) (any, error) {
	all, err := steps(where)
	for _, step := range all {
		switch in := v.(type) {
		case map[string]any:
			next, ok := in[step]
			if !ok {
				return nil, nowhere(where, step)
			}
			v = next
		case []any:
			i := indexOf(in, step)
			if i < 0 {
				return nil, nowhere(where, step)
			}
			v = in[i]
		default:
			return nil, nowhere(where, step)
		}
	}
	return v, err
}
func nowhere(where, step string) error {
	return web.Refuse(http.StatusNotFound, "%s: there is no %q", where, step)
}

// change is one thing to put somewhere, or to take away.
type change struct {
	At     string `json:"at" jsonschema:"where, such as /buildings/house/walls/around/thick. What is in a list goes by its id or its number, and - is its end"`
	Set    any    `json:"set,omitempty" jsonschema:"what to put there, in place of what there is"`
	Remove bool   `json:"remove,omitempty" jsonschema:"take it away instead"`
}

// changed is something with that done to it.
func changed(v any, c change) (any, error) {
	all, err := steps(c.At)
	if err != nil {
		return nil, err
	}
	if len(all) == 0 {
		return nil, web.Refuse(http.StatusBadRequest, "at: which part of it. To write all of it, use save_home")
	}
	if c.Set == nil && !c.Remove {
		return nil, web.Refuse(http.StatusBadRequest, "%s: say what to set, or remove", c.At)
	}
	return into(v, all, c)
}
func into(v any, all []string, c change) (any, error) {
	step, last := all[0], len(all) == 1
	switch in := v.(type) {
	case map[string]any:
		old, ok := in[step]
		switch {
		case last && c.Remove:
			if !ok {
				return nil, nowhere(c.At, step)
			}
			delete(in, step)
		case last:
			in[step] = c.Set
		case !ok:
			return nil, nowhere(c.At, step)
		default:
			next, err := into(old, all[1:], c)
			if err != nil {
				return nil, err
			}
			in[step] = next
		}
		return in, nil
	case []any:
		i := indexOf(in, step)
		if last && !c.Remove && i < 0 {
			// something new, under the id that it says it has
			if o, _ := c.Set.(map[string]any); step == "-" || o != nil && o["id"] == step {
				return append(in, c.Set), nil
			}
		}
		if i < 0 {
			return nil, nowhere(c.At, step)
		}
		if last && c.Remove {
			return slices.Delete(in, i, i+1), nil
		}
		if last {
			in[i] = c.Set
			return in, nil
		}
		next, err := into(in[i], all[1:], c)
		if err != nil {
			return nil, err
		}
		in[i] = next
		return in, nil
	}
	return nil, nowhere(c.At, step)
}

// outline says what there is in something that is too large to be read at once: the names in it, and the ids in its lists.
func outline(v any, deep int) any {
	switch in := v.(type) {
	case map[string]any:
		if deep == 0 {
			return fmt.Sprintf("%d fields", len(in))
		}
		out := map[string]any{}
		for k, one := range in {
			out[k] = outline(one, deep-1)
		}
		return out
	case []any:
		names, parts := []string{}, map[string]any{}
		for _, one := range in {
			o, _ := one.(map[string]any)
			id, _ := o["id"].(string)
			if id == "" {
				return fmt.Sprintf("%d of them, by number", len(in))
			}
			names = append(names, id)
			if deep > 1 && len(in) < 4 {
				parts[id] = outline(o, deep-1)
			}
		}
		if len(parts) > 0 {
			return parts
		}
		return names
	}
	return v
}
