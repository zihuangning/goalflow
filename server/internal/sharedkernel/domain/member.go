package domain

import "slices"

type MemberStatus string

const (
	MemberActive  MemberStatus = "active"
	MemberFrozen  MemberStatus = "frozen"
	MemberDeleted MemberStatus = "deleted"
)

type MemberTier string

const (
	TierFree MemberTier = "free"
	TierPlus MemberTier = "plus"
)

type Entitlement string

const (
	EntEvidenceList   Entitlement = "evidence.list"
	EntEvidenceDetail Entitlement = "evidence.detail"
	EntCatalogList    Entitlement = "catalog.list"
	EntCatalogCompare Entitlement = "catalog.compare"
	EntAdviceGenerate Entitlement = "advice.generate"
	EntDailyCardRead  Entitlement = "daily_card.read"
	EntReportCreate   Entitlement = "report.create"
	EntReportDownload Entitlement = "report.download"
)

var freeEntitlements = []Entitlement{
	EntEvidenceList, EntEvidenceDetail, EntCatalogList,
	EntAdviceGenerate, EntDailyCardRead,
}

var plusEntitlements = []Entitlement{
	EntEvidenceList, EntEvidenceDetail, EntCatalogList, EntCatalogCompare,
	EntAdviceGenerate, EntDailyCardRead, EntReportCreate, EntReportDownload,
}

type MemberAccount struct {
	ID           string        `json:"id"`
	Status       MemberStatus  `json:"status"`
	Tier         MemberTier    `json:"tier"`
	Entitlements []Entitlement `json:"entitlements"`
	CreatedAt    string        `json:"createdAt"`
	UpdatedAt    string        `json:"updatedAt"`
}

type AuthSession struct {
	AccessToken  string     `json:"accessToken"`
	RefreshToken string     `json:"refreshToken"`
	ExpiresIn    int64      `json:"expiresIn"`
	MemberID     string     `json:"memberId"`
	Tier         MemberTier `json:"tier"`
}

type MemberReport struct {
	ID        string `json:"id"`
	MemberID  string `json:"memberId"`
	Title     string `json:"title"`
	Summary   string `json:"summary"`
	Body      string `json:"body"`
	CreatedAt string `json:"createdAt"`
}

func DefaultEntitlements(tier MemberTier) []Entitlement {
	if tier == TierPlus {
		out := make([]Entitlement, len(plusEntitlements))
		copy(out, plusEntitlements)
		return out
	}
	out := make([]Entitlement, len(freeEntitlements))
	copy(out, freeEntitlements)
	return out
}

func (m MemberAccount) HasEntitlement(e Entitlement) bool {
	if !m.IsActive() {
		return false
	}
	if len(m.Entitlements) == 0 {
		return slices.Contains(DefaultEntitlements(m.Tier), e)
	}
	return slices.Contains(m.Entitlements, e)
}

func (m MemberAccount) IsActive() bool {
	return m.Status == MemberActive
}
