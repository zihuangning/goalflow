package validation_test

import (
	"testing"

	"github.com/zihuangning/goalflow/server/internal/platform/validation"
)

func TestIDRejectsRedisHashTagCharacters(t *testing.T) {
	for _, value := range []string{"member{evil}", "member\nx", "", string(make([]byte, 129))} {
		if validation.ID(value, "id") == nil {
			t.Fatalf("expected invalid id %q", value)
		}
	}
	if err := validation.ID("member_01:a", "id"); err != nil {
		t.Fatal(err)
	}
}

func TestClockAndWeekdays(t *testing.T) {
	if validation.Clock("23:59") != nil {
		t.Fatal("23:59 should be valid")
	}
	if validation.Clock("99:99") == nil {
		t.Fatal("99:99 should be invalid")
	}
	if validation.Weekdays([]int{1, 3, 5}) != nil {
		t.Fatal("weekdays should be valid")
	}
	if validation.Weekdays([]int{1, 1}) == nil {
		t.Fatal("duplicates should be invalid")
	}
}

func TestPageLimits(t *testing.T) {
	page, size, err := validation.Page(0, 0)
	if err != nil || page != 1 || size != 20 {
		t.Fatalf("defaults: page=%d size=%d err=%v", page, size, err)
	}
	if _, _, err := validation.Page(1, 51); err == nil {
		t.Fatal("pageSize 51 should be rejected")
	}
}
