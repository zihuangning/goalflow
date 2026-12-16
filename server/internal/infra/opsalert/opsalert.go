package opsalert

import (
	"context"
	"log/slog"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/nikoksr/notify"
	"github.com/nikoksr/notify/service/dingding"
	"github.com/nikoksr/notify/service/telegram"
)

// Alerter sends ops notifications with optional per-key cooldown.
type Alerter interface {
	Enabled() bool
	Send(ctx context.Context, title, body string) error
	Notify(ctx context.Context, key, title, body string) error
}

// Options configures outbound ops alert channels (all optional except Enabled).
type Options struct {
	Enabled           bool
	Cooldown          time.Duration
	DingTalkToken     string
	DingTalkSecret    string
	TelegramToken     string
	TelegramChatIDs   []int64
	SlackWebhooks     []string
	DeliveryFailAt    int
	SyncFailAt        int
	HTTP5xxThreshold  int
	HTTP5xxWindow     time.Duration
}

type noop struct{}

func (noop) Enabled() bool { return false }
func (noop) Send(context.Context, string, string) error { return nil }
func (noop) Notify(context.Context, string, string, string) error { return nil }

// Service fans out subject/body via github.com/nikoksr/notify.
type Service struct {
	n        *notify.Notify
	cooldown *cooldown
	log      *slog.Logger
}

var (
	defaultAlerter Alerter = noop{}
	defaultMu      sync.RWMutex
)

// SetDefault registers the process-wide alerter (api/worker startup).
func SetDefault(a Alerter) {
	defaultMu.Lock()
	defer defaultMu.Unlock()
	if a == nil {
		defaultAlerter = noop{}
		return
	}
	defaultAlerter = a
}

// Default returns the process-wide alerter.
func Default() Alerter {
	defaultMu.RLock()
	defer defaultMu.RUnlock()
	return defaultAlerter
}

func (s *Service) Enabled() bool { return s != nil && s.n != nil }

func (s *Service) Send(ctx context.Context, title, body string) error {
	if !s.Enabled() {
		return nil
	}
	if err := s.n.Send(ctx, title, body); err != nil {
		if s.log != nil {
			s.log.Warn("ops_alert_send_failed", "title", title, "err", err.Error())
		}
		return err
	}
	return nil
}

func (s *Service) Notify(ctx context.Context, key, title, body string) error {
	if !s.Enabled() {
		return nil
	}
	if key != "" && s.cooldown != nil && !s.cooldown.peek(key) {
		return nil
	}
	if err := s.Send(ctx, title, body); err != nil {
		return err
	}
	if key != "" && s.cooldown != nil {
		s.cooldown.commit(key)
	}
	return nil
}

// New builds an alerter from options. Missing credentials → noop (no error).
func New(opts Options, log *slog.Logger) (Alerter, error) {
	if !opts.Enabled {
		return noop{}, nil
	}
	services := make([]notify.Notifier, 0, 4)
	if token := strings.TrimSpace(opts.DingTalkToken); token != "" {
		services = append(services, dingding.New(&dingding.Config{
			Token:  token,
			Secret: strings.TrimSpace(opts.DingTalkSecret),
		}))
	}
	if tgToken := strings.TrimSpace(opts.TelegramToken); tgToken != "" && len(opts.TelegramChatIDs) > 0 {
		tg, err := telegram.New(tgToken)
		if err != nil {
			if log != nil {
				log.Warn("ops_alert_telegram_init_failed", "err", err.Error())
			}
		} else {
			for _, id := range opts.TelegramChatIDs {
				tg.AddReceivers(id)
			}
			services = append(services, tg)
		}
	}
	for _, url := range opts.SlackWebhooks {
		url = strings.TrimSpace(url)
		if url != "" {
			services = append(services, slackWebhook{url: url})
		}
	}
	if len(services) == 0 {
		if log != nil {
			log.Warn("ops_alert_no_channels", "note", "OPS_ALERT_ENABLED but no DingTalk/Telegram/Slack webhook configured")
		}
		return noop{}, nil
	}
	n := notify.New()
	n.UseServices(services...)
	window := opts.Cooldown
	if window <= 0 {
		window = 15 * time.Minute
	}
	return &Service{n: n, cooldown: newCooldown(window), log: log}, nil
}

// ParseChatIDs parses comma-separated Telegram chat IDs.
func ParseChatIDs(raw string) []int64 {
	parts := strings.Split(raw, ",")
	out := make([]int64, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		id, err := strconv.ParseInt(p, 10, 64)
		if err != nil {
			continue
		}
		out = append(out, id)
	}
	return out
}

// ParseCSV splits comma-separated non-empty strings.
func ParseCSV(raw string) []string {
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
