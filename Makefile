# Every task has a target here, and CI runs the same ones. They run in Git Bash on Windows too.
.DEFAULT_GOAL := help
SHELL := bash

.PHONY: help setup up down dev dev-steady seeds dev-www dev-sudo content lore test test-go test-web test-shapes bench lint fmt build build-go build-web desktop images places

## help: list the targets
help:
	@grep -E '^## ' $(MAKEFILE_LIST) | sed 's/^## /  /'

## setup: what a fresh clone needs
setup:
	pnpm install --frozen-lockfile

## up: start a Postgres, an object storage and a mailbox for development (compose.yml); the server brings its own Postgres if you don't
up:
	docker compose up -d --wait

## down: stop it, and keep its data
down:
	docker compose down

## dev: the server and the game on :3000
dev:
	cd web/play && pnpm dev

## dev-steady: the same, from a client built once, for playing while somebody works on the code
dev-steady:
	cd web/play && pnpm dev --steady

## seeds: stand your homes from .private/seeds in the game that runs on :3000, yours (home.json) for the first DEV_ACCOUNT (OVER=1 begins its game anew)
seeds:
	cd web/play && pnpm run seeds $(if $(OVER),--over)

## dev-www: the public site on :4322
dev-www: export PLAY_URL ?= http://localhost:3000
dev-www: export OPEN ?= true
dev-www:
	cd web/www && pnpm dev

## dev-sudo: the console on :3101, signed in as the first DEV_ACCOUNT of .env.local, over the database there
dev-sudo:
	cd web/sudo && pnpm dev

## content: write down the rules of the story, goods and fluids for the server, after changing them in web/play/src/rules
content:
	cd web/play && pnpm run content

## lore: check what is written in content/lore, hand it to the game and the site, and list where there is room
lore:
	cd web/play && GAPS=1 pnpm run lore

## places: ask the map about the places the story goes to, and write them down in content/places (ONLY=eiffel for one)
places:
	go run ./cmd/exoverse places content/places $(ONLY)

## test: every test
test: test-go test-web

test-go:
	go test ./...

test-web:
	pnpm -r --if-present test

## test-shapes: the tests of the server again, with every domain in a program of its own, and with two servers behind one address
test-shapes:
	EXOVERSE_TEST_SHAPE=parts go test -timeout 20m ./internal/server
	EXOVERSE_TEST_SHAPE=twice go test -timeout 20m ./internal/server

## bench: how long players wait for an answer (PROGRAMS=old.exe,here compares a program you built before with the source as it is)
bench:
	EXOVERSE_BENCH="$(or $(PROGRAMS),here)" go test -count=1 -v -run TestHowLongPlayersWait ./internal/server

## lint: formatting, vet and types, changing nothing
lint:
	@out="$$(gofmt -l cmd internal content)"; if [ -n "$$out" ]; then echo "gofmt needed (make fmt):"; echo "$$out"; exit 1; fi
	go vet ./...
	pnpm -r --if-present typecheck

## fmt: format the Go code
fmt:
	gofmt -w cmd internal content

## build: the game and the site, then the server (bin/exoverse)
build: build-web build-go

build-go:
	CGO_ENABLED=0 go build -trimpath -o bin/ ./cmd/exoverse

build-web:
	pnpm -r --if-present build
	EXOVERSE_BUILT="$(CURDIR)/web/play/out" go test -count=1 -run TestNoInlineScriptSlipsIn ./internal/server

## desktop: the game in a window of its own, desktop/target/release/Exoverse (docs/desktop.md); needs Rust
desktop:
	cd desktop && cargo build --release --locked

## images: the container images, exoverse and exoverse-www
images:
	docker build -f .docker/play.Dockerfile -t exoverse .
	docker build -f .docker/www.Dockerfile -t exoverse-www .
