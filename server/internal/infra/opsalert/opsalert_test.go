package opsalert

import (
	"context"
	"testing"
	"time"
)

func TestCooldownSuppressesDuplicateKey(t *testing.T) {
	c := newCooldown(50 * time.Millisecond)
	if !c.peek("k") {
		t.Fatal("first peek")
	}
	c.commit("k")
	if c.peek("k") {
		t.Fatal("second peek should be suppressed")
	}
	if !c.peek("other") {
		t.Fatal("different key should pass")
	}
	c.commit("other")
	time.Sleep(60 * time.Millisecond)
	if !c.peek("k") {
		t.Fatal("after window should pass")
	}
}

func TestNoopAlerter(t *testing.T) {
	var a Alerter = noop{}
	if a.Enabled() {
		t.Fatal("noop disabled")
	}
	if err := a.Notify(context.Background(), "x", "t", "b"); err != nil {
		t.Fatal(err)
	}
}

func TestNewDisabledReturnsNoop(t *testing.T) {
	a, err := New(Options{Enabled: false}, nil)
	if err != nil {
		t.Fatal(err)
	}
	if a.Enabled() {
		t.Fatal("expected noop")
	}
}