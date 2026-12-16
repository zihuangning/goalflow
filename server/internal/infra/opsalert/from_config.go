package opsalert

import (
	"log/slog"
	"time"

	"github.com/zihuangning/goalflow/server/internal/platform/config"
)

// FromConfig builds an alerter from server config / env.
func FromConfig(cfg config.Config, log *slog.Logger) (Alerter, error) {
	window := time.Duration(cfg.OpsAlertCooldownMin) * time.Minute
	if cfg.OpsAlertCooldownMin <= 0 {
		window = 15 * time.Minute
	}
	httpWindow := time.Duration(cfg.OpsAlertHTTP5xxWindowSec) * time.Second
	if cfg.OpsAlertHTTP5xxWindowSec <= 0 {
		httpWindow = 5 * time.Minute
	}
	return New(Options{
		Enabled:          cfg.OpsAlertEnabled,
		Cooldown:         window,
		DingTalkToken:    cfg.OpsAlertDingTalkToken,
		DingTalkSecret:   cfg.OpsAlertDingTalkSecret,
		TelegramToken:    cfg.OpsAlertTelegramToken,
		TelegramChatIDs:  ParseChatIDs(cfg.OpsAlertTelegramChatIDs),
		SlackWebhooks:    ParseCSV(cfg.OpsAlertSlackWebhooks),
		DeliveryFailAt:   cfg.OpsAlertDeliveryFailThreshold,
		SyncFailAt:       cfg.OpsAlertSyncFailThreshold,
		HTTP5xxThreshold: cfg.OpsAlertHTTP5xxThreshold,
		HTTP5xxWindow:    httpWindow,
	}, log)
}

// Thresholds from config with defaults.
func DeliveryFailThreshold(cfg config.Config) int {
	if cfg.OpsAlertDeliveryFailThreshold > 0 {
		return cfg.OpsAlertDeliveryFailThreshold
	}
	return 5
}

func SyncFailThreshold(cfg config.Config) int {
	if cfg.OpsAlertSyncFailThreshold > 0 {
		return cfg.OpsAlertSyncFailThreshold
	}
	return 2
}

func HTTP5xxThreshold(cfg config.Config) int {
	if cfg.OpsAlertHTTP5xxThreshold > 0 {
		return cfg.OpsAlertHTTP5xxThreshold
	}
	return 20
}

func HTTP5xxWindow(cfg config.Config) time.Duration {
	if cfg.OpsAlertHTTP5xxWindowSec > 0 {
		return time.Duration(cfg.OpsAlertHTTP5xxWindowSec) * time.Second
	}
	return 5 * time.Minute
}
