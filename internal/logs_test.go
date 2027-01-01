package internal_test

import (
	"go/ast"
	"go/parser"
	"go/token"
	"io/fs"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

// An error can have an address, a name or a tile in its text, so a log gets web.Kind of it. The files of capitals and buildings are in the repository,
// and whoever adds one has to read what is wrong with it.
func TestLogsHaveNoTextOfErrors(t *testing.T) {
	seen := 0
	for _, dir := range []string{".", "../cmd"} {
		err := filepath.WalkDir(dir, func(file string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || !strings.HasSuffix(file, ".go") || strings.HasSuffix(file, "_test.go") || slices.Contains([]string{"capitals.go", "modeled.go"}, filepath.Base(file)) {
				return err
			}
			set := token.NewFileSet()
			in, err := parser.ParseFile(set, file, nil, 0)
			if err != nil {
				return err
			}
			ast.Inspect(in, func(n ast.Node) bool {
				call, ok := n.(*ast.CallExpr)
				if !ok {
					return true
				}
				do, ok := call.Fun.(*ast.SelectorExpr)
				if !ok || !slices.Contains([]string{"Debug", "Info", "Warn", "Error"}, do.Sel.Name) || len(call.Args) == 0 {
					return true
				}
				seen++
				for i, a := range call.Args[1:] {
					key, _ := call.Args[i].(*ast.BasicLit)
					if key == nil || (key.Value != `"error"` && key.Value != `"err"`) {
						if v, is := a.(*ast.Ident); !is || v.Name != "err" {
							continue
						}
					}
					if name := called(a); name != "Kind" {
						t.Errorf("%s: an error goes into a log as it is: use web.Kind", set.Position(a.Pos()))
					}
				}
				return true
			})
			return nil
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	if seen < 40 {
		t.Errorf("found only %d lines that go into a log", seen)
	}
}

func called(e ast.Expr) string {
	call, ok := e.(*ast.CallExpr)
	if !ok {
		return ""
	}
	switch f := call.Fun.(type) {
	case *ast.SelectorExpr:
		return f.Sel.Name
	case *ast.Ident:
		return f.Name
	}
	return ""
}
