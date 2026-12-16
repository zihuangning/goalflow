package httpx

import "testing"

func TestGeneratedErrorCodeCatalog(t *testing.T) {
	if len(ErrorCodeCatalog) != 56 {
		t.Fatalf("catalog length = %d", len(ErrorCodeCatalog))
	}
	definition, ok := ErrorCodeCatalog[RateLimited]
	if !ok {
		t.Fatal("RateLimited missing from generated catalog")
	}
	if definition.Name != "RATE_LIMITED" || definition.HTTPStatus != 429 {
		t.Fatalf("unexpected definition: %+v", definition)
	}
}
