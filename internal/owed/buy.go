package owed

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/flagon-io/exoverse/internal/database"
	"github.com/flagon-io/exoverse/internal/secret"
	"github.com/flagon-io/exoverse/internal/web"
)

// Purse is where the money of the players is. Asked twice by the same id, either does it once.
type Purse interface {
	Pay(ctx context.Context, id, account string, change int) (had int, ok bool, err error)
	Undo(ctx context.Context, id, account string) error
}

const (
	pay  = "pay"
	undo = "undo"
	// patience is how long a payment waits for what was bought. After that the money goes back.
	patience = 2 * time.Minute
)

type payment struct {
	ID      string `json:"id"`
	Account string `json:"account"`
	Change  int    `json:"change,omitzero"`
}

// Paying lets this domain pay, and take payments.
func (b *Book) Paying(p Purse) {
	b.purse = p
	b.To(pay, func(ctx context.Context, body jsontext.Value) error {
		var in payment
		if err := json.Unmarshal(body, &in); err != nil {
			return err
		}
		_, _, err := p.Pay(ctx, in.ID, in.Account, in.Change)
		return err
	})
	b.To(undo, func(ctx context.Context, body jsontext.Value) error {
		var in payment
		if err := json.Unmarshal(body, &in); err != nil {
			return err
		}
		return p.Undo(ctx, in.ID, in.Account)
	})
}

// Give owes somebody money, within the transaction that it is for.
func (b *Book) Give(ctx context.Context, account string, much int) error {
	if much <= 0 {
		return nil
	}
	id := secret.ID()
	return b.Owe(ctx, Debt{Account: account, About: "payment " + id, What: pay, Body: payment{id, account, much}})
}

// Till is what somebody has paid for what they are about to get.
type Till struct {
	paid  int
	taken bool
}
type costs struct{ price int }

func (c *costs) Error() string { return fmt.Sprintf("that costs %d", c.price) }

// Take is asked once it is known what it costs. An error means that this wasn't paid, and nothing may happen: Buy sees to it.
func (t *Till) Take(price int) error {
	if price = max(0, price); price != t.paid {
		return &costs{price}
	}
	t.taken = true
	return nil
}

// Buy hands something over for money that is kept in another domain. hand does it in a transaction, and asks the till for the price; it
// can be called several times, and only the last one counts. What costs nothing is handed over right away. For the rest it is written down
// that the money goes back, then it is taken, and handing over crosses that out in the same go: so whatever happens in between, somebody
// has either the thing or their money. free: they get it all the same if they can't pay. short says no to whoever can't.
func (b *Book) Buy(ctx context.Context, account string, free bool, short func(price, had int) error, hand func(ctx context.Context, t *Till) error) error {
	if database.Within(ctx) {
		return errors.New("owed: nothing can be paid for within a transaction")
	}
	price := 0
	for range 5 {
		err := b.buy(ctx, account, price, free, short, hand)
		c, ok := errors.AsType[*costs](err)
		if !ok {
			return err
		}
		price = c.price // it wasn't known yet, or something changed meanwhile
	}
	return web.Refuse(http.StatusConflict, "The price keeps changing. Try again")
}
func (b *Book) buy(ctx context.Context, account string, price int, free bool, short func(price, had int) error, hand func(ctx context.Context, t *Till) error) error {
	id := ""
	if price > 0 {
		id = secret.ID()
		if err := b.Owe(ctx, Debt{ID: id, Account: account, About: "payment " + id, What: undo, Body: payment{ID: id, Account: account}, In: patience}); err != nil {
			return err
		}
		had, ok, err := b.purse.Pay(ctx, id, account, -price)
		if err != nil {
			b.Now(ctx, id) // nobody knows whether it was taken
			return err
		}
		if !ok && !free {
			b.Now(ctx, id)
			return short(price, had)
		}
	}
	err := b.db.Do(ctx, func(ctx context.Context) error {
		if id != "" {
			ours, err := b.Drop(ctx, id)
			if err != nil {
				return err
			}
			if !ours {
				return web.Refuse(http.StatusConflict, "That took too long, and your money is on its way back. Try again")
			}
		}
		t := &Till{paid: price}
		if err := hand(ctx, t); err != nil {
			return err
		}
		if !t.taken && price > 0 {
			return &costs{0}
		}
		return nil
	})
	if err != nil && id != "" {
		b.Now(ctx, id)
	}
	return err
}
