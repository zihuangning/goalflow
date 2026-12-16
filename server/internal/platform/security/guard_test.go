package security_test

import (
	"testing"

	"github.com/zihuangning/goalflow/server/internal/platform/security"
)

func TestDefaultLimitsPositive(t *testing.T) {
	l := security.DefaultLimits()
	if l.IPPerMin <= 0 || l.MemberPerMin <= 0 || l.EndpointPerMin <= 0 {
		t.Fatalf("%+v", l)
	}
	if l.QuotaAdvice <= 0 || l.QuotaReport <= 0 {
		t.Fatalf("quotas %+v", l)
	}
}
