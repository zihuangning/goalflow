package app

import (
	"context"

	"github.com/zihuangning/goalflow/server/internal/identity/ports"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

// Service is the trimmed identity application service: member lookup only.
// Health profile, tags, and device tokens belong to wechat_fitness compose and are not ported.
type Service struct {
	Members ports.MemberRepository
}

func (s *Service) GetMember(ctx context.Context, id string) (*domain.MemberAccount, error) {
	if s == nil || s.Members == nil {
		return nil, nil
	}
	return s.Members.GetMember(ctx, id)
}
