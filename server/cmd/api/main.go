package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	gfapp "github.com/zihuangning/goalflow/server/internal/goalflow"
	idapp "github.com/zihuangning/goalflow/server/internal/identity/app"
	"github.com/zihuangning/goalflow/server/internal/identity/auth"
	idhttp "github.com/zihuangning/goalflow/server/internal/identity/httpapi"
	idredis "github.com/zihuangning/goalflow/server/internal/identity/infra/redis"
	"github.com/zihuangning/goalflow/server/internal/identity/login"
	"github.com/zihuangning/goalflow/server/internal/infra/opsalert"
	redisdb "github.com/zihuangning/goalflow/server/internal/infra/redis"
	"github.com/zihuangning/goalflow/server/internal/platform/config"
	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/platform/logx"
	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		slog.Error("config_load_failed", "err", err.Error())
		os.Exit(1)
	}
	logger := logx.New(cfg.LogLevel, cfg.LogFormat)
	slog.SetDefault(logger)
	if alerter, err := opsalert.FromConfig(cfg, logger); err != nil {
		logger.Warn("ops_alert_init_failed", "err", err.Error())
	} else {
		opsalert.SetDefault(alerter)
	}

	st := redisdb.New(cfg.RedisAddr, cfg.RedisPassword, cfg.RedisDB)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := st.Ping(ctx); err != nil {
		logger.Error("redis_ping_failed", "err", err.Error())
		os.Exit(1)
	}

	stateTTL := time.Duration(cfg.GoalflowStateTTLDays) * 24 * time.Hour
	api := &gfapp.API{
		Store:      gfapp.NewStore(st.Client(), stateTTL),
		SyncSecret: cfg.GoalflowSyncSecret,
		ProdEnv:    cfg.IsProd(),
	}
	r := chi.NewRouter()
	r.Use(chimw.RealIP)
	if cfg.IsLocal() {
		r.Use(httpx.LocalDevCORSMiddleware)
	} else if origins := cfg.GoalflowCORSOriginList(); len(origins) > 0 {
		r.Use(httpx.AllowedOriginsCORSMiddleware(origins))
	}
	r.Use(httpx.RequestIDMiddleware)
	r.Use(httpx.LoggerMiddleware(logger))
	r.Use(httpx.RecoverMiddleware)
	r.Use(httpx.BodyLimitMiddleware(cfg.MaxRequestBody, nil))
	if cfg.OpsAlertEnabled {
		r.Use(opsalert.SpikeMiddleware(opsalert.Default(), opsalert.HTTP5xxWindow(cfg), opsalert.HTTP5xxThreshold(cfg)))
	}
	api.Routes(r)
	accounts := idredis.NewAdapter(st)
	accessTTL := time.Duration(cfg.JWTAccessTTLMin) * time.Minute
	refreshTTL := time.Duration(cfg.JWTRefreshTTLMin) * time.Minute
	authSvc := auth.New(auth.Options{
		Secret: cfg.JWTSecret, Issuer: cfg.JWTIssuer, Audience: cfg.JWTAudience,
		AccessTTL: accessTTL, RefreshTTL: refreshTTL, Store: accounts,
	})
	(&idhttp.API{
		Auth: authSvc,
		Login: &login.Service{
			Store: accounts,
			Config: login.Config{
				AppEnv: cfg.AppEnv, WeChatAppID: cfg.WeChatAppID, WeChatAppSecret: cfg.WeChatAppSecret,
				AppOAuthSecret: cfg.AppOAuthSecret, OTPTestPhones: cfg.OTPTestPhones(),
			},
		},
		Members: &idapp.Service{Members: accounts},
		DevAuth: cfg.IsLocal() && cfg.DevAuthEnabled,
	}).Routes(r)

	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       time.Duration(cfg.ReadTimeoutSec) * time.Second,
		WriteTimeout:      time.Duration(cfg.WriteTimeoutSec) * time.Second,
		IdleTimeout:       time.Duration(cfg.IdleTimeoutSec) * time.Second,
		MaxHeaderBytes:    cfg.MaxHeaderBytes,
	}
	go func() {
		logger.Info("goalflow_api_listen", "addr", cfg.HTTPAddr, "app_env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("api_failed", "err", err.Error())
			os.Exit(1)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop
	shutdownCtx, c2 := context.WithTimeout(context.Background(), 10*time.Second)
	defer c2()
	_ = srv.Shutdown(shutdownCtx)
	_ = st.Close()
}