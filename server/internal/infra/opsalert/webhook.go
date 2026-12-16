package opsalert

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// slackWebhook posts {"text": "..."} — works for Slack Incoming Webhooks and similar.
type slackWebhook struct {
	url    string
	client *http.Client
}

func (s slackWebhook) Send(ctx context.Context, subject, message string) error {
	if strings.TrimSpace(s.url) == "" {
		return nil
	}
	body, err := json.Marshal(map[string]string{
		"text": strings.TrimSpace(subject + "\n" + message),
	})
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.url, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	client := s.client
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("webhook status %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	return nil
}
