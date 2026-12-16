package validation

import (
	"fmt"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

const (
	MaxRequestBodyBytes = 64 << 10
	MaxPageSize         = 50
	MaxPage             = 10000
	// MaxPageDepth caps deep scraping of global catalogs (evidence/catalog).
	MaxPageDepth          = 20
	MaxIDLength           = 128
	MaxTitleLength        = 100
	MaxTagLength          = 32
	MaxTags               = 20
	MaxConsentEntries     = 10
	MaxCSVBytes           = 5 << 20
	MaxCSVRows            = 10000
	MaxResearchTitle      = 500
	MaxAbstractLength     = 10000
	MaxPlainSummaryLength = 500
	MaxRetentionEvents    = 10000
	MaxDeliveries         = 1000
	MaxOutboxEntries      = 10000
	MaxReminders          = 100
	MaxReportBodyLength   = 20000
	MaxReportSummary      = 500
	MaxReports            = 1000
)

var safeID = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._:-]*$`)

func String(value, field string, minLen, maxLen int) error {
	n := utf8.RuneCountInString(strings.TrimSpace(value))
	if n < minLen || n > maxLen {
		return fmt.Errorf("%s 长度须在 %d–%d 之间", field, minLen, maxLen)
	}
	return nil
}

func ID(value, field string) error {
	if err := String(value, field, 1, MaxIDLength); err != nil {
		return err
	}
	if !safeID.MatchString(value) || strings.ContainsAny(value, "{}\r\n\t") {
		return fmt.Errorf("%s 格式无效", field)
	}
	return nil
}

func Enum(value, field string, allowed ...string) error {
	for _, item := range allowed {
		if value == item {
			return nil
		}
	}
	return fmt.Errorf("%s 无效", field)
}

func Clock(value string) error {
	t, err := time.Parse("15:04", value)
	if err != nil || t.Format("15:04") != value {
		return fmt.Errorf("time 须为有效 HH:mm")
	}
	return nil
}

func Weekdays(values []int) error {
	if len(values) == 0 || len(values) > 7 {
		return fmt.Errorf("weekdays 数量须在 1–7 之间")
	}
	seen := make(map[int]struct{}, len(values))
	for _, day := range values {
		if day < 0 || day > 6 {
			return fmt.Errorf("weekdays 只能包含 0–6")
		}
		if _, ok := seen[day]; ok {
			return fmt.Errorf("weekdays 不得重复")
		}
		seen[day] = struct{}{}
	}
	return nil
}

func RFC3339(value, field string) error {
	if _, err := time.Parse(time.RFC3339Nano, value); err != nil {
		return fmt.Errorf("%s 须为 RFC3339 时间", field)
	}
	return nil
}

func Page(page, pageSize int) (int, int, error) {
	if page == 0 {
		page = 1
	}
	if pageSize == 0 {
		pageSize = 20
	}
	if page < 1 || page > MaxPage {
		return 0, 0, fmt.Errorf("page 须在 1–%d 之间", MaxPage)
	}
	if pageSize < 1 || pageSize > MaxPageSize {
		return 0, 0, fmt.Errorf("pageSize 须在 1–%d 之间", MaxPageSize)
	}
	return page, pageSize, nil
}

// PageDepth applies a stricter max page for global scrapable lists.
func PageDepth(page, pageSize int) (int, int, error) {
	page, pageSize, err := Page(page, pageSize)
	if err != nil {
		return page, pageSize, err
	}
	if page > MaxPageDepth {
		return page, pageSize, fmt.Errorf("page 须在 1–%d 之间", MaxPageDepth)
	}
	return page, pageSize, nil
}
