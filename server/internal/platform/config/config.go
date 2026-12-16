package config

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/spf13/viper"
)

// AppEnv distinguishes local联调 vs production hardening.
type AppEnv string

const (
	AppEnvLocal AppEnv = "local"
	AppEnvProd  AppEnv = "prod"
)

// Config is loaded via Viper: config/local.json | config/prod.json (by APP_ENV) + env overrides for secrets.
type Config struct {
	AppEnv                          string `mapstructure:"app_env"`
	HTTPAddr                        string `mapstructure:"http_addr"`
	RedisAddr                       string `mapstructure:"redis_addr"`
	RedisPassword                   string `mapstructure:"redis_password"`
	RedisDB                         int    `mapstructure:"redis_db"`
	JWTSecret                       string `mapstructure:"jwt_secret"`
	JWTIssuer                       string `mapstructure:"jwt_issuer"`
	JWTAudience                     string `mapstructure:"jwt_audience"`
	JWTAccessTTLMin                 int    `mapstructure:"jwt_access_ttl_minutes"`
	JWTRefreshTTLMin                int    `mapstructure:"jwt_refresh_ttl_minutes"`
	LogLevel                        string `mapstructure:"log_level"`
	LogFormat                       string `mapstructure:"log_format"`
	DevAuthEnabled                  bool   `mapstructure:"dev_auth_enabled"`
	WeChatAppID                     string `mapstructure:"wechat_app_id"`
	WeChatAppSecret                 string `mapstructure:"wechat_app_secret"`
	SubscribeTemplateIDs            string `mapstructure:"subscribe_template_ids"`
	AppOAuthSecret                  string `mapstructure:"app_oauth_secret"`
	AdminSecret                     string `mapstructure:"admin_secret"`
	GmEnabled                       bool   `mapstructure:"gm_enabled"`
	GmOperatorAllowlist             string `mapstructure:"gm_operator_allowlist"`
	RateIPPerMin                    int    `mapstructure:"rate_ip_per_min"`
	RateMemberPerMin                int    `mapstructure:"rate_member_per_min"`
	RateEndpointPerMin              int    `mapstructure:"rate_endpoint_per_min"`
	QuotaAdviceDaily                int    `mapstructure:"quota_advice_daily"`
	QuotaDailyCardDaily             int    `mapstructure:"quota_daily_card_daily"`
	QuotaReportDaily                int    `mapstructure:"quota_report_daily"`
	WorkerGroup                     string `mapstructure:"worker_group"`
	WorkerConsumer                  string `mapstructure:"worker_consumer"`
	EvidenceSyncEnabled             bool   `mapstructure:"evidence_sync_enabled"`
	EvidenceSyncQuery               string `mapstructure:"evidence_sync_query"`
	EvidenceSyncIntervalMin         int    `mapstructure:"evidence_sync_interval_minutes"`
	EvidenceSyncPageSize            int    `mapstructure:"evidence_sync_page_size"`
	EvidenceSyncWindowHours         int    `mapstructure:"evidence_sync_window_hours"`
	EvidenceSyncLeaseTTLSec         int    `mapstructure:"evidence_sync_lease_ttl_seconds"`
	EvidenceSyncOperationTimeoutSec int    `mapstructure:"evidence_sync_operation_timeout_seconds"`
	EvidenceFeedScanLimit           int    `mapstructure:"evidence_feed_scan_limit"`
	EvidenceSourcesCSV              string `mapstructure:"evidence_sources_csv"`
	AuthoritativeJournalsCSV        string `mapstructure:"authoritative_journals_csv"`
	EvidencePlainSummaryLLMEnabled  bool   `mapstructure:"evidence_plain_summary_llm_enabled"`
	LLMAPIBase                      string `mapstructure:"llm_api_base"`
	LLMAPIKey                       string `mapstructure:"llm_api_key"`
	LLMModel                        string `mapstructure:"llm_model"`
	LLMTimeoutSec                   int    `mapstructure:"llm_timeout_seconds"`
	SeedOnStart                     bool   `mapstructure:"seed_on_start"`
	DataDir                         string `mapstructure:"data_dir"`
	ResearchCSV                     string `mapstructure:"research_csv"`
	CatalogCSV                      string `mapstructure:"catalog_csv"`
	MemberTagCategoriesCSV          string `mapstructure:"member_tag_categories_csv"`
	MemberTagsCSV                   string `mapstructure:"member_tags_csv"`
	ConfigFile                      string `mapstructure:"config_file"`
	MaxRequestBody                  int64  `mapstructure:"max_request_body_bytes"`
	ReadTimeoutSec                  int    `mapstructure:"read_timeout_seconds"`
	WriteTimeoutSec                 int    `mapstructure:"write_timeout_seconds"`
	IdleTimeoutSec                  int    `mapstructure:"idle_timeout_seconds"`
	MaxHeaderBytes                  int    `mapstructure:"max_header_bytes"`
	SMSProvider                     string `mapstructure:"sms_provider"`
	SMSSignName                     string `mapstructure:"sms_sign_name"`
	SMSTemplateCode                 string `mapstructure:"sms_template_code"`
	AliyunAccessKeyID               string `mapstructure:"aliyun_access_key_id"`
	AliyunAccessKeySecret           string `mapstructure:"aliyun_access_key_secret"`
	SMSAllowNoGateway               bool   `mapstructure:"sms_allow_no_gateway"`
	HouseholdSeedMode               string `mapstructure:"household_seed_mode"`
	AdviceLLMEnabled                bool   `mapstructure:"advice_llm_enabled"`
	PushProvider                    string `mapstructure:"push_provider"`
	FCMServerKey                    string `mapstructure:"fcm_server_key"`
	OTPTestPhonesCSV                string `mapstructure:"otp_test_phones"`
	OpsAlertEnabled                 bool   `mapstructure:"ops_alert_enabled"`
	OpsAlertDingTalkToken           string `mapstructure:"ops_alert_dingtalk_token"`
	OpsAlertDingTalkSecret          string `mapstructure:"ops_alert_dingtalk_secret"`
	OpsAlertTelegramToken           string `mapstructure:"ops_alert_telegram_token"`
	OpsAlertTelegramChatIDs         string `mapstructure:"ops_alert_telegram_chat_ids"`
	OpsAlertSlackWebhooks           string `mapstructure:"ops_alert_slack_webhooks"`
	OpsAlertCooldownMin             int    `mapstructure:"ops_alert_cooldown_minutes"`
	OpsAlertDeliveryFailThreshold   int    `mapstructure:"ops_alert_delivery_fail_threshold"`
	OpsAlertSyncFailThreshold       int    `mapstructure:"ops_alert_sync_fail_threshold"`
	OpsAlertHTTP5xxThreshold        int    `mapstructure:"ops_alert_http_5xx_threshold"`
	OpsAlertHTTP5xxWindowSec        int    `mapstructure:"ops_alert_http_5xx_window_seconds"`
	GoalflowSyncSecret              string `mapstructure:"goalflow_sync_secret"`
	GoalflowCORSOrigins             string `mapstructure:"goalflow_cors_allowed_origins"`
	GoalflowStateTTLDays            int    `mapstructure:"goalflow_state_ttl_days"`
}

// OTPTestPhones returns normalized staging/CI phone whitelist (comma-separated in config).
func (c Config) OTPTestPhones() []string {
	raw := strings.TrimSpace(c.OTPTestPhonesCSV)
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

func Load() (Config, error) {
	v := viper.New()
	setDefaults(v)

	v.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))
	v.AutomaticEnv()
	bindEnvs(v)

	if cfgFile := strings.TrimSpace(v.GetString("config_file")); cfgFile != "" {
		v.SetConfigFile(cfgFile)
	} else if resolved := resolveEnvConfigFile(v.GetString("app_env")); resolved != "" {
		v.SetConfigFile(resolved)
	} else {
		v.SetConfigName("config")
		v.SetConfigType("json")
		v.AddConfigPath(".")
		v.AddConfigPath("./server")
		v.AddConfigPath("../config")
		v.AddConfigPath("/etc/ea")
	}

	if err := v.ReadInConfig(); err != nil {
		if _, ok := err.(viper.ConfigFileNotFoundError); ok {
			v.SetConfigType("yaml")
			if errYaml := v.ReadInConfig(); errYaml != nil {
				if _, okYaml := errYaml.(viper.ConfigFileNotFoundError); !okYaml {
					return Config{}, fmt.Errorf("read config: %w", errYaml)
				}
			}
		} else {
			return Config{}, fmt.Errorf("read config: %w", err)
		}
	}

	var cfg Config
	if err := v.Unmarshal(&cfg); err != nil {
		return Config{}, fmt.Errorf("unmarshal config: %w", err)
	}

	cfg.AppEnv = normalizeAppEnv(cfg.AppEnv)
	cfg.LogLevel = strings.ToLower(cfg.LogLevel)
	cfg.LogFormat = strings.ToLower(cfg.LogFormat)
	if cfg.DataDir == "" {
		cfg.DataDir = "data"
	}
	if cfg.ResearchCSV == "" {
		cfg.ResearchCSV = filepath.Join(cfg.DataDir, "research.csv")
	} else if !filepath.IsAbs(cfg.ResearchCSV) {
		cfg.ResearchCSV = filepath.Clean(cfg.ResearchCSV)
	}
	if cfg.CatalogCSV == "" {
		cfg.CatalogCSV = filepath.Join(cfg.DataDir, "catalog.csv")
	} else if !filepath.IsAbs(cfg.CatalogCSV) {
		cfg.CatalogCSV = filepath.Clean(cfg.CatalogCSV)
	}
	if cfg.MemberTagCategoriesCSV == "" {
		cfg.MemberTagCategoriesCSV = filepath.Join(cfg.DataDir, "member-tag-categories.csv")
	} else if !filepath.IsAbs(cfg.MemberTagCategoriesCSV) {
		cfg.MemberTagCategoriesCSV = filepath.Clean(cfg.MemberTagCategoriesCSV)
	}
	if cfg.MemberTagsCSV == "" {
		cfg.MemberTagsCSV = filepath.Join(cfg.DataDir, "member-tags.csv")
	} else if !filepath.IsAbs(cfg.MemberTagsCSV) {
		cfg.MemberTagsCSV = filepath.Clean(cfg.MemberTagsCSV)
	}
	if cfg.EvidenceSourcesCSV == "" {
		cfg.EvidenceSourcesCSV = filepath.Join(cfg.DataDir, "evidence-sources.csv")
	} else if !filepath.IsAbs(cfg.EvidenceSourcesCSV) {
		cfg.EvidenceSourcesCSV = filepath.Clean(cfg.EvidenceSourcesCSV)
	}
	if cfg.AuthoritativeJournalsCSV == "" {
		cfg.AuthoritativeJournalsCSV = filepath.Join(cfg.DataDir, "authoritative-journals.csv")
	} else if !filepath.IsAbs(cfg.AuthoritativeJournalsCSV) {
		cfg.AuthoritativeJournalsCSV = filepath.Clean(cfg.AuthoritativeJournalsCSV)
	}
	if cfg.LLMTimeoutSec <= 0 {
		cfg.LLMTimeoutSec = 30
	}
	cfg.HouseholdSeedMode = strings.ToLower(strings.TrimSpace(cfg.HouseholdSeedMode))
	if cfg.HouseholdSeedMode == "" {
		if cfg.IsProd() {
			cfg.HouseholdSeedMode = "empty"
		} else {
			cfg.HouseholdSeedMode = "demo"
		}
	}
	if cfg.HouseholdSeedMode != "demo" && cfg.HouseholdSeedMode != "empty" {
		return Config{}, fmt.Errorf("household_seed_mode must be demo or empty")
	}
	cfg.PushProvider = strings.ToLower(strings.TrimSpace(cfg.PushProvider))
	if cfg.PushProvider == "" {
		cfg.PushProvider = "noop"
	}
	if cfg.MaxRequestBody <= 0 || cfg.MaxRequestBody > 8<<20 {
		return Config{}, fmt.Errorf("max_request_body_bytes must be between 1 and 8388608")
	}
	if cfg.ReadTimeoutSec <= 0 || cfg.WriteTimeoutSec <= 0 || cfg.IdleTimeoutSec <= 0 {
		return Config{}, fmt.Errorf("HTTP timeouts must be positive")
	}
	if cfg.MaxHeaderBytes < 4096 || cfg.MaxHeaderBytes > 1<<20 {
		return Config{}, fmt.Errorf("max_header_bytes must be between 4096 and 1048576")
	}
	if err := cfg.validateEvidence(); err != nil {
		return Config{}, err
	}
	if cfg.JWTAccessTTLMin <= 0 {
		cfg.JWTAccessTTLMin = 60
	}
	if err := cfg.ValidateRuntime(); err != nil {
		return Config{}, err
	}
	return cfg, nil
}

func normalizeAppEnv(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "", "local", "dev", "development":
		return string(AppEnvLocal)
	case "prod", "production":
		return string(AppEnvProd)
	default:
		// Unknown → prod (fail closed)
		return string(AppEnvProd)
	}
}

func (c Config) IsProd() bool {
	return c.AppEnv == string(AppEnvProd)
}

func (c Config) IsLocal() bool {
	return c.AppEnv == string(AppEnvLocal)
}

func (c Config) GmOperatorList() []string {
	raw := strings.Split(c.GmOperatorAllowlist, ",")
	out := make([]string, 0, len(raw))
	for _, s := range raw {
		s = strings.TrimSpace(s)
		if s != "" {
			out = append(out, s)
		}
	}
	return out
}

// SubscribeTemplateIDList parses comma-separated WeChat subscribe template IDs.
func (c Config) SubscribeTemplateIDList() []string {
	raw := strings.Split(c.SubscribeTemplateIDs, ",")
	out := make([]string, 0, len(raw))
	for _, s := range raw {
		s = strings.TrimSpace(s)
		if s != "" {
			out = append(out, s)
		}
	}
	return out
}

// WeakJWTSecrets must never be used in prod.
var WeakJWTSecrets = map[string]struct{}{
	"":              {},
	"dev-change-me": {},
	"change-me":     {},
	"secret":        {},
	"jwt-secret":    {},
	"CHANGE_ME_USE_ENV_JWT_SECRET_MIN_32_CHARS": {},
}

var weakAdminSecrets = map[string]struct{}{
	"":                   {},
	"change-me":          {},
	"local-admin-secret": {},
	"admin-secret":       {},
	"CHANGE_ME_USE_ENV_ADMIN_SECRET_MIN_32":   {},
}

// ValidateRuntime enforces local vs prod safety gates.
// Prod MUST reject DEV_AUTH and weak JWT secrets; local may use them for联调.
func (c Config) ValidateRuntime() error {
	if c.IsProd() {
		if c.DevAuthEnabled {
			return fmt.Errorf("app_env=prod forbids DEV_AUTH_ENABLED / auth/dev")
		}
		if _, weak := WeakJWTSecrets[c.JWTSecret]; weak || len(c.JWTSecret) < 32 {
			return fmt.Errorf("app_env=prod requires a strong JWT_SECRET (>=32 chars, not a known default)")
		}
		if strings.TrimSpace(c.JWTIssuer) == "" || strings.TrimSpace(c.JWTAudience) == "" {
			return fmt.Errorf("app_env=prod requires jwt_issuer and jwt_audience")
		}
		if c.JWTAccessTTLMin > 24*60 {
			return fmt.Errorf("app_env=prod jwt_access_ttl_minutes must be <= 1440 (24h)")
		}
		if c.EvidenceSyncEnabled {
			if _, weak := weakAdminSecrets[c.AdminSecret]; weak || len(c.AdminSecret) < 32 {
				return fmt.Errorf("app_env=prod with evidence sync enabled requires a strong ADMIN_SECRET (>=32 chars, not a known default)")
			}
		}
		if c.GmEnabled && len(c.GmOperatorList()) == 0 {
			return fmt.Errorf("app_env=prod with GM_ENABLED requires GM_OPERATOR_ALLOWLIST")
		}
		// Prod SMS hard gate: a real user must actually receive the OTP.
		// Without a gateway the code can only be leaked back to the client, so prod
		// refuses to start unless an operator explicitly opts out for controlled smoke.
		if err := c.validateProdSMS(); err != nil {
			return err
		}
		secret := strings.TrimSpace(c.GoalflowSyncSecret)
		if len(secret) < 16 {
			return fmt.Errorf("app_env=prod requires goalflow_sync_secret (>=16 chars) for /api/v1/goalflow/state; inject via env GOALFLOW_SYNC_SECRET")
		}
	}
	return nil
}

// GoalflowCORSOriginList parses comma-separated allowed browser origins for prod CORS.
func (c Config) GoalflowCORSOriginList() []string {
	raw := strings.TrimSpace(c.GoalflowCORSOrigins)
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

// validateProdSMS enforces that a prod deployment can deliver real SMS OTPs.
func (c Config) validateProdSMS() error {
	if prodSMSProviderReady(c.SMSProvider) {
		if strings.TrimSpace(c.SMSSignName) == "" || strings.TrimSpace(c.SMSTemplateCode) == "" ||
			strings.TrimSpace(c.AliyunAccessKeyID) == "" || strings.TrimSpace(c.AliyunAccessKeySecret) == "" {
			return fmt.Errorf("app_env=prod with sms_provider=%q requires sms_sign_name, sms_template_code, aliyun_access_key_id and aliyun_access_key_secret", c.SMSProvider)
		}
		return nil
	}
	if !c.SMSAllowNoGateway {
		return fmt.Errorf("app_env=prod requires an SMS gateway (e.g. sms_provider=aliyun with full credentials); set SMS_ALLOW_NO_GATEWAY=true only for controlled local/prod smoke tests")
	}
	return nil
}

// prodSMSProviderReady mirrors sms.IsProdReady without importing infra (avoids layer cycles).
func prodSMSProviderReady(provider string) bool {
	switch strings.ToLower(strings.TrimSpace(provider)) {
	case "aliyun", "alicloud", "tencent":
		return true
	default:
		return false
	}
}

func (c Config) validateEvidence() error {
	if n := len([]rune(strings.TrimSpace(c.EvidenceSyncQuery))); n < 1 || n > 2000 {
		return fmt.Errorf("evidence_sync_query length must be between 1 and 2000")
	}
	if c.EvidenceSyncIntervalMin < 1 || c.EvidenceSyncIntervalMin > 10080 {
		return fmt.Errorf("evidence_sync_interval_minutes must be between 1 and 10080")
	}
	if c.EvidenceSyncPageSize < 1 || c.EvidenceSyncPageSize > 100 {
		return fmt.Errorf("evidence_sync_page_size must be between 1 and 100")
	}
	if c.EvidenceSyncWindowHours < 1 || c.EvidenceSyncWindowHours > 720 {
		return fmt.Errorf("evidence_sync_window_hours must be between 1 and 720")
	}
	if c.EvidenceSyncLeaseTTLSec < 1 || c.EvidenceSyncLeaseTTLSec > 3600 {
		return fmt.Errorf("evidence_sync_lease_ttl_seconds must be between 1 and 3600")
	}
	if c.EvidenceSyncOperationTimeoutSec < 1 || c.EvidenceSyncOperationTimeoutSec > 3600 {
		return fmt.Errorf("evidence_sync_operation_timeout_seconds must be between 1 and 3600")
	}
	if c.EvidenceFeedScanLimit < 1 || c.EvidenceFeedScanLimit > 500 {
		return fmt.Errorf("evidence_feed_scan_limit must be between 1 and 500")
	}
	if c.LLMTimeoutSec < 1 || c.LLMTimeoutSec > 300 {
		return fmt.Errorf("llm_timeout_seconds must be between 1 and 300")
	}
	return nil
}

func resolveEnvConfigFile(appEnv string) string {
	name := "local.json"
	if normalizeAppEnv(appEnv) == string(AppEnvProd) {
		name = "prod.json"
	}
	for _, dir := range []string{"config", filepath.Join("server", "config"), filepath.Join("..", "server", "config")} {
		path := filepath.Join(dir, name)
		if _, err := os.Stat(path); err == nil {
			return path
		}
	}
	return ""
}

func setDefaults(v *viper.Viper) {
	v.SetDefault("app_env", "local")
	v.SetDefault("http_addr", ":8081")
	v.SetDefault("redis_addr", "127.0.0.1:6379")
	v.SetDefault("redis_password", "")
	v.SetDefault("redis_db", 0)
	v.SetDefault("jwt_secret", "dev-change-me")
	v.SetDefault("jwt_issuer", "ea-local")
	v.SetDefault("jwt_audience", "ea-client")
	v.SetDefault("jwt_access_ttl_minutes", 60*24*7) // local联调：较长；prod 应覆盖为短 TTL
	v.SetDefault("jwt_refresh_ttl_minutes", 60*24*30)
	v.SetDefault("log_level", "info")
	v.SetDefault("log_format", "json")
	v.SetDefault("dev_auth_enabled", false)
	v.SetDefault("wechat_app_id", "")
	v.SetDefault("wechat_app_secret", "")
	v.SetDefault("subscribe_template_ids", "")
	v.SetDefault("app_oauth_secret", "")
	v.SetDefault("admin_secret", "")
	v.SetDefault("gm_enabled", false)
	v.SetDefault("gm_operator_allowlist", "")
	v.SetDefault("rate_ip_per_min", 120)
	v.SetDefault("rate_member_per_min", 60)
	v.SetDefault("rate_endpoint_per_min", 30)
	v.SetDefault("quota_advice_daily", 20)
	v.SetDefault("quota_daily_card_daily", 60)
	v.SetDefault("quota_report_daily", 10)
	v.SetDefault("worker_group", "reminder-workers")
	v.SetDefault("worker_consumer", "worker-1")
	v.SetDefault("evidence_sync_enabled", false)
	v.SetDefault("evidence_sync_query", "exercise OR nutrition OR sleep")
	v.SetDefault("evidence_sync_interval_minutes", 1440)
	v.SetDefault("evidence_sync_page_size", 25)
	v.SetDefault("evidence_sync_window_hours", 24)
	v.SetDefault("evidence_sync_lease_ttl_seconds", 60)
	v.SetDefault("evidence_sync_operation_timeout_seconds", 120)
	v.SetDefault("evidence_feed_scan_limit", 500)
	v.SetDefault("evidence_sources_csv", "data/evidence-sources.csv")
	v.SetDefault("evidence_plain_summary_llm_enabled", false)
	v.SetDefault("llm_api_base", "")
	v.SetDefault("llm_api_key", "")
	v.SetDefault("llm_model", "gpt-4o-mini")
	v.SetDefault("llm_timeout_seconds", 30)
	v.SetDefault("household_seed_mode", "demo")
	v.SetDefault("advice_llm_enabled", false)
	v.SetDefault("push_provider", "noop")
	v.SetDefault("fcm_server_key", "")
	v.SetDefault("seed_on_start", true)
	v.SetDefault("data_dir", "data")
	v.SetDefault("max_request_body_bytes", 64<<10)
	v.SetDefault("read_timeout_seconds", 10)
	v.SetDefault("write_timeout_seconds", 15)
	v.SetDefault("idle_timeout_seconds", 60)
	v.SetDefault("max_header_bytes", 1<<20)
	v.SetDefault("sms_provider", "noop")
	v.SetDefault("sms_sign_name", "")
	v.SetDefault("sms_template_code", "")
	v.SetDefault("aliyun_access_key_id", "")
	v.SetDefault("aliyun_access_key_secret", "")
	v.SetDefault("ops_alert_enabled", false)
	v.SetDefault("ops_alert_cooldown_minutes", 15)
	v.SetDefault("ops_alert_delivery_fail_threshold", 5)
	v.SetDefault("ops_alert_sync_fail_threshold", 2)
	v.SetDefault("ops_alert_http_5xx_threshold", 20)
	v.SetDefault("ops_alert_http_5xx_window_seconds", 300)
	v.SetDefault("goalflow_sync_secret", "")
	v.SetDefault("goalflow_cors_allowed_origins", "")
	v.SetDefault("goalflow_state_ttl_days", 180)
}

func bindEnvs(v *viper.Viper) {
	_ = v.BindEnv("config_file", "CONFIG_FILE")
	_ = v.BindEnv("app_env", "APP_ENV")
	_ = v.BindEnv("http_addr", "HTTP_ADDR")
	_ = v.BindEnv("redis_addr", "REDIS_ADDR")
	_ = v.BindEnv("redis_password", "REDIS_PASSWORD")
	_ = v.BindEnv("redis_db", "REDIS_DB")
	_ = v.BindEnv("jwt_secret", "JWT_SECRET")
	_ = v.BindEnv("jwt_issuer", "JWT_ISSUER")
	_ = v.BindEnv("jwt_audience", "JWT_AUDIENCE")
	_ = v.BindEnv("jwt_access_ttl_minutes", "JWT_ACCESS_TTL_MINUTES")
	_ = v.BindEnv("jwt_refresh_ttl_minutes", "JWT_REFRESH_TTL_MINUTES")
	_ = v.BindEnv("log_level", "LOG_LEVEL")
	_ = v.BindEnv("log_format", "LOG_FORMAT")
	_ = v.BindEnv("dev_auth_enabled", "DEV_AUTH_ENABLED")
	_ = v.BindEnv("wechat_app_id", "WECHAT_APP_ID")
	_ = v.BindEnv("wechat_app_secret", "WECHAT_APP_SECRET")
	_ = v.BindEnv("subscribe_template_ids", "SUBSCRIBE_TEMPLATE_IDS")
	_ = v.BindEnv("app_oauth_secret", "APP_OAUTH_SECRET")
	_ = v.BindEnv("admin_secret", "ADMIN_SECRET")
	_ = v.BindEnv("gm_enabled", "GM_ENABLED")
	_ = v.BindEnv("gm_operator_allowlist", "GM_OPERATOR_ALLOWLIST")
	_ = v.BindEnv("rate_ip_per_min", "RATE_IP_PER_MIN")
	_ = v.BindEnv("rate_member_per_min", "RATE_MEMBER_PER_MIN")
	_ = v.BindEnv("rate_endpoint_per_min", "RATE_ENDPOINT_PER_MIN")
	_ = v.BindEnv("quota_advice_daily", "QUOTA_ADVICE_DAILY")
	_ = v.BindEnv("quota_daily_card_daily", "QUOTA_DAILY_CARD_DAILY")
	_ = v.BindEnv("quota_report_daily", "QUOTA_REPORT_DAILY")
	_ = v.BindEnv("worker_group", "WORKER_GROUP")
	_ = v.BindEnv("worker_consumer", "WORKER_CONSUMER")
	_ = v.BindEnv("evidence_sync_enabled", "EVIDENCE_SYNC_ENABLED")
	_ = v.BindEnv("evidence_sync_query", "EVIDENCE_SYNC_QUERY")
	_ = v.BindEnv("evidence_sync_interval_minutes", "EVIDENCE_SYNC_INTERVAL_MINUTES")
	_ = v.BindEnv("evidence_sync_page_size", "EVIDENCE_SYNC_PAGE_SIZE")
	_ = v.BindEnv("evidence_sync_window_hours", "EVIDENCE_SYNC_WINDOW_HOURS")
	_ = v.BindEnv("evidence_sync_lease_ttl_seconds", "EVIDENCE_SYNC_LEASE_TTL_SECONDS")
	_ = v.BindEnv("evidence_sync_operation_timeout_seconds", "EVIDENCE_SYNC_OPERATION_TIMEOUT_SECONDS")
	_ = v.BindEnv("evidence_feed_scan_limit", "EVIDENCE_FEED_SCAN_LIMIT")
	_ = v.BindEnv("evidence_sources_csv", "EVIDENCE_SOURCES_CSV")
	_ = v.BindEnv("evidence_plain_summary_llm_enabled", "EVIDENCE_PLAIN_SUMMARY_LLM_ENABLED")
	_ = v.BindEnv("llm_api_base", "LLM_API_BASE")
	_ = v.BindEnv("llm_api_key", "LLM_API_KEY")
	_ = v.BindEnv("llm_model", "LLM_MODEL")
	_ = v.BindEnv("llm_timeout_seconds", "LLM_TIMEOUT_SECONDS")
	_ = v.BindEnv("seed_on_start", "SEED_ON_START")
	_ = v.BindEnv("data_dir", "DATA_DIR")
	_ = v.BindEnv("research_csv", "RESEARCH_CSV")
	_ = v.BindEnv("catalog_csv", "CATALOG_CSV")
	_ = v.BindEnv("member_tag_categories_csv", "MEMBER_TAG_CATEGORIES_CSV")
	_ = v.BindEnv("member_tags_csv", "MEMBER_TAGS_CSV")
	_ = v.BindEnv("max_request_body_bytes", "MAX_REQUEST_BODY_BYTES")
	_ = v.BindEnv("read_timeout_seconds", "READ_TIMEOUT_SECONDS")
	_ = v.BindEnv("write_timeout_seconds", "WRITE_TIMEOUT_SECONDS")
	_ = v.BindEnv("idle_timeout_seconds", "IDLE_TIMEOUT_SECONDS")
	_ = v.BindEnv("max_header_bytes", "MAX_HEADER_BYTES")
	_ = v.BindEnv("sms_provider", "SMS_PROVIDER")
	_ = v.BindEnv("sms_sign_name", "SMS_SIGN_NAME")
	_ = v.BindEnv("sms_template_code", "SMS_TEMPLATE_CODE")
	_ = v.BindEnv("aliyun_access_key_id", "ALIYUN_ACCESS_KEY_ID")
	_ = v.BindEnv("aliyun_access_key_secret", "ALIYUN_ACCESS_KEY_SECRET")
	_ = v.BindEnv("sms_allow_no_gateway", "SMS_ALLOW_NO_GATEWAY")
	_ = v.BindEnv("goalflow_sync_secret", "GOALFLOW_SYNC_SECRET")
	_ = v.BindEnv("goalflow_cors_allowed_origins", "GOALFLOW_CORS_ALLOWED_ORIGINS")
	_ = v.BindEnv("goalflow_state_ttl_days", "GOALFLOW_STATE_TTL_DAYS")
	_ = v.BindEnv("household_seed_mode", "HOUSEHOLD_SEED_MODE")
	_ = v.BindEnv("advice_llm_enabled", "ADVICE_LLM_ENABLED")
	_ = v.BindEnv("push_provider", "PUSH_PROVIDER")
	_ = v.BindEnv("fcm_server_key", "FCM_SERVER_KEY")
	_ = v.BindEnv("otp_test_phones", "OTP_TEST_PHONES")
	_ = v.BindEnv("ops_alert_enabled", "OPS_ALERT_ENABLED")
	_ = v.BindEnv("ops_alert_dingtalk_token", "OPS_ALERT_DINGTALK_TOKEN")
	_ = v.BindEnv("ops_alert_dingtalk_secret", "OPS_ALERT_DINGTALK_SECRET")
	_ = v.BindEnv("ops_alert_telegram_token", "OPS_ALERT_TELEGRAM_TOKEN")
	_ = v.BindEnv("ops_alert_telegram_chat_ids", "OPS_ALERT_TELEGRAM_CHAT_IDS")
	_ = v.BindEnv("ops_alert_slack_webhooks", "OPS_ALERT_SLACK_WEBHOOKS")
	_ = v.BindEnv("ops_alert_cooldown_minutes", "OPS_ALERT_COOLDOWN_MINUTES")
	_ = v.BindEnv("ops_alert_delivery_fail_threshold", "OPS_ALERT_DELIVERY_FAIL_THRESHOLD")
	_ = v.BindEnv("ops_alert_sync_fail_threshold", "OPS_ALERT_SYNC_FAIL_THRESHOLD")
	_ = v.BindEnv("ops_alert_http_5xx_threshold", "OPS_ALERT_HTTP_5XX_THRESHOLD")
	_ = v.BindEnv("ops_alert_http_5xx_window_seconds", "OPS_ALERT_HTTP_5XX_WINDOW_SECONDS")
}
