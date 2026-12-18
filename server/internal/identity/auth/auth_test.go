package auth_test

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/zihuangning/goalflow/server/internal/identity/auth"
	"github.com/golang-jwt/jwt/v5"
)

func TestIssueAndParseWithIssuerAudience(t *testing.T) {
	svc := auth.New(auth.Options{
		Secret:    "test-secret-at-least-32-chars!!",
		Issuer:    "ea-api",
		Audience:  "ea-client",
		AccessTTL: time.Hour,
	})
	tok, err := svc.Issue("member_1", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	id, _, err := svc.Parse(context.Background(), tok)
	if err != nil {
		t.Fatal(err)
	}
	if id != "member_1" {
		t.Fatalf("id=%q", id)
	}
}

func TestRejectWrongAudience(t *testing.T) {
	issuer := auth.New(auth.Options{
		Secret:   "test-secret-at-least-32-chars!!",
		Issuer:   "ea-api",
		Audience: "ea-client",
	})
	tok, err := issuer.Issue("member_1", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	parser := auth.New(auth.Options{
		Secret:   "test-secret-at-least-32-chars!!",
		Issuer:   "ea-api",
		Audience: "other-client",
	})
	if _, _, err := parser.Parse(context.Background(), tok); err == nil {
		t.Fatal("expected audience rejection")
	}
}

func TestRejectNoneAlgorithm(t *testing.T) {
	svc := auth.New(auth.Options{
		Secret:   "test-secret-at-least-32-chars!!",
		Issuer:   "ea-api",
		Audience: "ea-client",
	})
	claims := jwt.MapClaims{"memberId": "x", "sub": "x", "iss": "ea-api", "aud": "ea-client"}
	bad := jwt.NewWithClaims(jwt.SigningMethodNone, claims)
	tok, err := bad.SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatal(err)
	}
	if _, _, err := svc.Parse(context.Background(), tok); err == nil {
		t.Fatal("expected alg rejection")
	} else if !strings.Contains(err.Error(), "令牌") && !strings.Contains(err.Error(), "算法") {
		t.Logf("rejected with: %v", err)
	}
}
