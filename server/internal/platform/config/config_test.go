package config_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/zihuangning/goalflow/server/internal/platform/config"
)

func TestLoadDefaultLocalJSONFromRepo(t *testing.T) {
	// Run from server/ (go test ./internal/platform/config).
	t.Setenv("CONFIG_FILE", "")
	t.Setenv("APP_ENV", "local")
	t.Setenv("JWT_SECRET", "dev-change-me")
	cfg, err := config.Load()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.IsLocal() {
		t.Fatalf("app_env=%q", cfg.AppEnv)
	}
	if cfg.JWTSecret != "dev-change-me" {
		t.Fatalf("expected local.json jwt, got %q", cfg.JWTSecret)
	}
}

func TestLoadFromYAMLAndEnvOverride(t *testing.T) {
	dir := t.TempDir()
	cfgPath := filepath.Join(dir, "config.yaml")
	content := []byte("app_env: local\nhttp_addr: \":9090\"\nlog_level: debug\nseed_on_start: false\ndata_dir: data\n")
	if err := os.WriteFile(cfgPath, content, 0o644); err != nil {
		t.Fatal(err)
	}
	t.Setenv("CONFIG_FILE", cfgPath)
	t.Setenv("HTTP_ADDR", ":7070")
	t.Setenv("JWT_SECRET", "from-env")
	t.Setenv("APP_ENV", "local")
	t.Setenv("DEV_AUTH_ENABLED", "false")
	t.Setenv("LOG_LEVEL", "debug")
	t.Setenv("SEED_ON_START", "false")

	cfg, err := config.Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.HTTPAddr != ":7070" {
		t.Fatalf("env should override yaml, got %q", cfg.HTTPAddr)
	}
	if cfg.JWTSecret != "from-env" {
		t.Fatalf("jwt=%q", cfg.JWTSecret)
	}
	if cfg.LogLevel != "debug" {
		t.Fatalf("log_level=%q", cfg.LogLevel)
	}
	if cfg.SeedOnStart {
		t.Fatal("expected seed_on_start false from yaml")
	}
	if !cfg.IsLocal() {
		t.Fatalf("app_env=%q", cfg.AppEnv)
	}
}

func TestProdRejectsDevAuthAndWeakSecret(t *testing.T) {
	cfg := config.Config{
		AppEnv:          string(config.AppEnvProd),
		DevAuthEnabled:  true,
		JWTSecret:       "dev-change-me",
		JWTIssuer:       "ea",
		JWTAudience:     "client",
		JWTAccessTTLMin: 60,
	}
	err := cfg.ValidateRuntime()
	if err == nil || !strings.Contains(err.Error(), "DEV_AUTH") {
		t.Fatalf("expected DEV_AUTH rejection, got %v", err)
	}

	cfg.DevAuthEnabled = false
	err = cfg.ValidateRuntime()
	if err == nil || !strings.Contains(err.Error(), "JWT_SECRET") {
		t.Fatalf("expected weak JWT rejection, got %v", err)
	}

	cfg.JWTSecret = strings.Repeat("a", 32)
	cfg.JWTIssuer = ""
	err = cfg.ValidateRuntime()
	if err == nil || !strings.Contains(err.Error(), "jwt_issuer") {
		t.Fatalf("expected issuer/audience rejection, got %v", err)
	}

	cfg.JWTIssuer = "ea-api"
	cfg.JWTAudience = "ea-client"
	// Prod now hard-gates on SMS: without a gateway (and without the explicit
	// downgrade switch) the server must refuse to start.
	if err := cfg.ValidateRuntime(); err == nil || !strings.Contains(err.Error(), "SMS") {
		t.Fatalf("expected prod SMS gateway rejection, got %v", err)
	}
	cfg.SMSAllowNoGateway = true
	for _, secret := range []string{"", strings.Repeat("s", 15), " " + strings.Repeat("s", 15)} {
		cfg.GoalflowSyncSecret = secret
		if err := cfg.ValidateRuntime(); err == nil || !strings.Contains(err.Error(), "GOALFLOW_SYNC_SECRET") {
			t.Fatalf("expected sync secret rejection for length %d, got %v", len(secret), err)
		}
	}
	cfg.GoalflowSyncSecret = strings.Repeat("s", 16)
	if err := cfg.ValidateRuntime(); err != nil {
		t.Fatalf("prod should start when SMS downgrade is explicitly allowed: %v", err)
	}
	cfg.SMSAllowNoGateway = false
	cfg.SMSProvider = "aliyun"
	if err := cfg.ValidateRuntime(); err == nil || !strings.Contains(err.Error(), "sms_sign_name") {
		t.Fatalf("expected aliyun credentials rejection, got %v", err)
	}
	cfg.SMSSignName, cfg.SMSTemplateCode, cfg.AliyunAccessKeyID, cfg.AliyunAccessKeySecret = "sign", "SMS_x", "key", "secret"
	if err := cfg.ValidateRuntime(); err != nil {
		t.Fatalf("prod should start with a fully configured SMS gateway: %v", err)
	}
}

func TestLocalAllowsDevAuth(t *testing.T) {
	cfg := config.Config{
		AppEnv:          string(config.AppEnvLocal),
		DevAuthEnabled:  true,
		JWTSecret:       "dev-change-me",
		JWTAccessTTLMin: 10080,
	}
	if err := cfg.ValidateRuntime(); err != nil {
		t.Fatal(err)
	}
}

func TestEvidenceSyncDefaultsAndRangeValidation(t *testing.T) {
	dir := t.TempDir()
	cfgPath := filepath.Join(dir, "config.yaml")
	if err := os.WriteFile(cfgPath, []byte("app_env: local\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	t.Setenv("CONFIG_FILE", cfgPath)
	t.Setenv("APP_ENV", "local")

	cfg, err := config.Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.EvidenceSyncEnabled || cfg.EvidenceSyncIntervalMin != 1440 || cfg.EvidenceSyncPageSize != 25 ||
		cfg.EvidenceSyncWindowHours != 24 || cfg.EvidenceSyncLeaseTTLSec != 60 ||
		cfg.EvidenceSyncOperationTimeoutSec != 120 || cfg.EvidenceFeedScanLimit != 500 {
		t.Fatalf("unexpected evidence defaults: %#v", cfg)
	}

	tests := []struct {
		env, value string
	}{
		{"EVIDENCE_SYNC_INTERVAL_MINUTES", "0"},
		{"EVIDENCE_SYNC_PAGE_SIZE", "101"},
		{"EVIDENCE_SYNC_WINDOW_HOURS", "0"},
		{"EVIDENCE_SYNC_LEASE_TTL_SECONDS", "0"},
		{"EVIDENCE_SYNC_OPERATION_TIMEOUT_SECONDS", "0"},
		{"EVIDENCE_FEED_SCAN_LIMIT", "501"},
	}
	for _, tt := range tests {
		t.Run(tt.env, func(t *testing.T) {
			t.Setenv(tt.env, tt.value)
			if _, err := config.Load(); err == nil {
				t.Fatalf("expected %s=%s to fail", tt.env, tt.value)
			}
		})
	}
}

func TestProdEnabledEvidenceSyncRequiresStrongAdminSecret(t *testing.T) {
	cfg := config.Config{
		GoalflowSyncSecret:    strings.Repeat("s", 16),
		AppEnv:                string(config.AppEnvProd),
		JWTSecret:             strings.Repeat("j", 32),
		JWTIssuer:             "ea-api",
		JWTAudience:           "ea-client",
		JWTAccessTTLMin:       60,
		SMSProvider:           "aliyun",
		SMSSignName:           "sign",
		SMSTemplateCode:       "SMS_x",
		AliyunAccessKeyID:     "key",
		AliyunAccessKeySecret: "secret",
		EvidenceSyncEnabled:   true,
		AdminSecret:           "local-admin-secret",
	}
	if err := cfg.ValidateRuntime(); err == nil || !strings.Contains(err.Error(), "ADMIN_SECRET") {
		t.Fatalf("expected ADMIN_SECRET gate, got %v", err)
	}
	cfg.AdminSecret = strings.Repeat("a", 32)
	if err := cfg.ValidateRuntime(); err != nil {
		t.Fatal(err)
	}
}
