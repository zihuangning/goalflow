// Code generated from contracts/error-codes.csv by scripts/generate-error-codes.mjs. DO NOT EDIT.
package httpx

const OK = 0
const Validation = 40001
const Unauthorized = 40101
const AccountFrozen = 40102
const TokenRevoked = 40103
const Forbidden = 40301
const Banned = 40302
const ProfileNotFound = 40401
const ResearchNotFound = 40402
const AdviceNotFound = 40403
const ReminderNotFound = 40404
const ReportNotFound = 40405
const ActionCycleNotFound = 40406
const ActionNotFound = 40407
const DeliveryNotFound = 40408
const LLMRiskRequired = 40901
const SubscribeConsentRequired = 40902
const ActionAlreadyCompleted = 40903
const ActionCoinsInsufficient = 40904
const StreakFreezeNotEligible = 40905
const StreakFreezeMonthlyExceeded = 40906
const RetentionTaskNotClaimable = 40907
const ChallengeTooEarly = 40908
const ChallengeDailyLimitExceeded = 40909
const FamilyHouseholdAlreadyJoined = 40910
const FamilyHouseholdAlreadyOwner = 40911
const RetentionTaskNotFound = 40409
const ChallengeNotFound = 40410
const FamilyMemberNotFound = 40411
const CareReminderNotFound = 40412
const DiscoveryFeedNotFound = 40413
const FamilyCareCodeInvalid = 40414
const CareReminderHandoffNotFound = 40418
const CareReminderHandoffTargetMismatch = 40318
const CareReminderHandoffAlreadyUsed = 40918
const FamilyHouseholdNotFound = 40415
const CareActivityNotFound = 40416
const CareActivityBoardNotFound = 40417
const CareActivityNotOpen = 40912
const CareActivityAlreadyJoined = 40913
const CareActivityNotJoined = 40914
const CareActivityAlreadyClaimed = 40915
const CareActivityNotSettled = 40916
const CareActivityReportRejected = 40917
const PillboxItemNotFound = 40419
const PillboxReminderAlreadyLinked = 40919
const AccountMemberAlreadyLinked = 40920
const FamilyMemberAlreadyLinked = 40921
const HouseholdOwnerCannotLeave = 40922
const AlreadyHasHousehold = 40923
const NoQualifyingEvidence = 42201
const RateLimited = 42901
const QuotaExceeded = 42902
const Internal = 50001
const BackendNotImplemented = 50101
const SubscribeTemplateMissing = 50301

type ErrorCodeDefinition struct {
	Name          string
	Code          int
	HTTPStatus    int
	DescriptionZH string
	DescriptionEN string
}

var ErrorCodeCatalog = buildErrorCodeCatalog()

func buildErrorCodeCatalog() map[int]ErrorCodeDefinition {
	catalog := make(map[int]ErrorCodeDefinition, 56)
	catalog[OK] = ErrorCodeDefinition{Name: "OK", Code: OK, HTTPStatus: 200, DescriptionZH: "成功", DescriptionEN: "Success"}
	catalog[Validation] = ErrorCodeDefinition{Name: "VALIDATION", Code: Validation, HTTPStatus: 400, DescriptionZH: "请求参数无效", DescriptionEN: "Invalid request"}
	catalog[Unauthorized] = ErrorCodeDefinition{Name: "UNAUTHORIZED", Code: Unauthorized, HTTPStatus: 401, DescriptionZH: "未授权", DescriptionEN: "Unauthorized"}
	catalog[AccountFrozen] = ErrorCodeDefinition{Name: "ACCOUNT_FROZEN", Code: AccountFrozen, HTTPStatus: 401, DescriptionZH: "账号已冻结", DescriptionEN: "Account frozen"}
	catalog[TokenRevoked] = ErrorCodeDefinition{Name: "TOKEN_REVOKED", Code: TokenRevoked, HTTPStatus: 401, DescriptionZH: "令牌已撤销", DescriptionEN: "Token revoked"}
	catalog[Forbidden] = ErrorCodeDefinition{Name: "FORBIDDEN", Code: Forbidden, HTTPStatus: 403, DescriptionZH: "无权访问资源", DescriptionEN: "Forbidden"}
	catalog[Banned] = ErrorCodeDefinition{Name: "BANNED", Code: Banned, HTTPStatus: 403, DescriptionZH: "访问已被临时封禁", DescriptionEN: "Access temporarily banned"}
	catalog[ProfileNotFound] = ErrorCodeDefinition{Name: "PROFILE_NOT_FOUND", Code: ProfileNotFound, HTTPStatus: 404, DescriptionZH: "健康画像不存在", DescriptionEN: "Profile not found"}
	catalog[ResearchNotFound] = ErrorCodeDefinition{Name: "RESEARCH_NOT_FOUND", Code: ResearchNotFound, HTTPStatus: 404, DescriptionZH: "新知内容不存在", DescriptionEN: "Insight not found"}
	catalog[AdviceNotFound] = ErrorCodeDefinition{Name: "ADVICE_NOT_FOUND", Code: AdviceNotFound, HTTPStatus: 404, DescriptionZH: "建议不存在", DescriptionEN: "Advice not found"}
	catalog[ReminderNotFound] = ErrorCodeDefinition{Name: "REMINDER_NOT_FOUND", Code: ReminderNotFound, HTTPStatus: 404, DescriptionZH: "提醒不存在", DescriptionEN: "Reminder not found"}
	catalog[ReportNotFound] = ErrorCodeDefinition{Name: "REPORT_NOT_FOUND", Code: ReportNotFound, HTTPStatus: 404, DescriptionZH: "报告不存在", DescriptionEN: "Report not found"}
	catalog[ActionCycleNotFound] = ErrorCodeDefinition{Name: "ACTION_CYCLE_NOT_FOUND", Code: ActionCycleNotFound, HTTPStatus: 404, DescriptionZH: "行动周期不存在", DescriptionEN: "Action cycle not found"}
	catalog[ActionNotFound] = ErrorCodeDefinition{Name: "ACTION_NOT_FOUND", Code: ActionNotFound, HTTPStatus: 404, DescriptionZH: "今日行动不存在", DescriptionEN: "Today action not found"}
	catalog[DeliveryNotFound] = ErrorCodeDefinition{Name: "DELIVERY_NOT_FOUND", Code: DeliveryNotFound, HTTPStatus: 404, DescriptionZH: "投递记录不存在", DescriptionEN: "Delivery not found"}
	catalog[LLMRiskRequired] = ErrorCodeDefinition{Name: "LLM_RISK_REQUIRED", Code: LLMRiskRequired, HTTPStatus: 409, DescriptionZH: "需要确认 LLM 风险", DescriptionEN: "LLM risk acknowledgement required"}
	catalog[SubscribeConsentRequired] = ErrorCodeDefinition{Name: "SUBSCRIBE_CONSENT_REQUIRED", Code: SubscribeConsentRequired, HTTPStatus: 409, DescriptionZH: "需要订阅授权", DescriptionEN: "Subscription consent required"}
	catalog[ActionAlreadyCompleted] = ErrorCodeDefinition{Name: "ACTION_ALREADY_COMPLETED", Code: ActionAlreadyCompleted, HTTPStatus: 409, DescriptionZH: "今日行动已完成", DescriptionEN: "Today action already completed"}
	catalog[ActionCoinsInsufficient] = ErrorCodeDefinition{Name: "ACTION_COINS_INSUFFICIENT", Code: ActionCoinsInsufficient, HTTPStatus: 409, DescriptionZH: "行动币不足", DescriptionEN: "Action coins insufficient"}
	catalog[StreakFreezeNotEligible] = ErrorCodeDefinition{Name: "STREAK_FREEZE_NOT_ELIGIBLE", Code: StreakFreezeNotEligible, HTTPStatus: 409, DescriptionZH: "当前不可补签", DescriptionEN: "Streak freeze not eligible"}
	catalog[StreakFreezeMonthlyExceeded] = ErrorCodeDefinition{Name: "STREAK_FREEZE_MONTHLY_EXCEEDED", Code: StreakFreezeMonthlyExceeded, HTTPStatus: 409, DescriptionZH: "本月补签次数已用尽", DescriptionEN: "Streak freeze monthly allowance exceeded"}
	catalog[RetentionTaskNotClaimable] = ErrorCodeDefinition{Name: "RETENTION_TASK_NOT_CLAIMABLE", Code: RetentionTaskNotClaimable, HTTPStatus: 409, DescriptionZH: "任务奖励不可领取", DescriptionEN: "Retention task not claimable"}
	catalog[ChallengeTooEarly] = ErrorCodeDefinition{Name: "CHALLENGE_TOO_EARLY", Code: ChallengeTooEarly, HTTPStatus: 409, DescriptionZH: "挑战计时未结束", DescriptionEN: "Challenge timer not finished"}
	catalog[ChallengeDailyLimitExceeded] = ErrorCodeDefinition{Name: "CHALLENGE_DAILY_LIMIT_EXCEEDED", Code: ChallengeDailyLimitExceeded, HTTPStatus: 409, DescriptionZH: "今日挑战次数已用尽", DescriptionEN: "Challenge daily limit exceeded"}
	catalog[FamilyHouseholdAlreadyJoined] = ErrorCodeDefinition{Name: "FAMILY_HOUSEHOLD_ALREADY_JOINED", Code: FamilyHouseholdAlreadyJoined, HTTPStatus: 409, DescriptionZH: "已加入其他家庭", DescriptionEN: "Already joined another household"}
	catalog[FamilyHouseholdAlreadyOwner] = ErrorCodeDefinition{Name: "FAMILY_HOUSEHOLD_ALREADY_OWNER", Code: FamilyHouseholdAlreadyOwner, HTTPStatus: 409, DescriptionZH: "已是该家庭创建者", DescriptionEN: "Already the household owner"}
	catalog[RetentionTaskNotFound] = ErrorCodeDefinition{Name: "RETENTION_TASK_NOT_FOUND", Code: RetentionTaskNotFound, HTTPStatus: 404, DescriptionZH: "留存任务不存在", DescriptionEN: "Retention task not found"}
	catalog[ChallengeNotFound] = ErrorCodeDefinition{Name: "CHALLENGE_NOT_FOUND", Code: ChallengeNotFound, HTTPStatus: 404, DescriptionZH: "挑战任务不存在", DescriptionEN: "Challenge not found"}
	catalog[FamilyMemberNotFound] = ErrorCodeDefinition{Name: "FAMILY_MEMBER_NOT_FOUND", Code: FamilyMemberNotFound, HTTPStatus: 404, DescriptionZH: "家庭成员不存在", DescriptionEN: "Family member not found"}
	catalog[CareReminderNotFound] = ErrorCodeDefinition{Name: "CARE_REMINDER_NOT_FOUND", Code: CareReminderNotFound, HTTPStatus: 404, DescriptionZH: "关怀提醒不存在", DescriptionEN: "Care reminder not found"}
	catalog[DiscoveryFeedNotFound] = ErrorCodeDefinition{Name: "DISCOVERY_FEED_NOT_FOUND", Code: DiscoveryFeedNotFound, HTTPStatus: 404, DescriptionZH: "发现内容不存在", DescriptionEN: "Discovery feed item not found"}
	catalog[FamilyCareCodeInvalid] = ErrorCodeDefinition{Name: "FAMILY_CARE_CODE_INVALID", Code: FamilyCareCodeInvalid, HTTPStatus: 404, DescriptionZH: "关怀码无效", DescriptionEN: "Invalid family care code"}
	catalog[CareReminderHandoffNotFound] = ErrorCodeDefinition{Name: "CARE_REMINDER_HANDOFF_NOT_FOUND", Code: CareReminderHandoffNotFound, HTTPStatus: 404, DescriptionZH: "提醒交接不存在或已失效", DescriptionEN: "Care reminder handoff not found or expired"}
	catalog[CareReminderHandoffTargetMismatch] = ErrorCodeDefinition{Name: "CARE_REMINDER_HANDOFF_TARGET_MISMATCH", Code: CareReminderHandoffTargetMismatch, HTTPStatus: 403, DescriptionZH: "当前账号无法接收该提醒", DescriptionEN: "This account cannot accept the reminder handoff"}
	catalog[CareReminderHandoffAlreadyUsed] = ErrorCodeDefinition{Name: "CARE_REMINDER_HANDOFF_ALREADY_USED", Code: CareReminderHandoffAlreadyUsed, HTTPStatus: 409, DescriptionZH: "提醒交接已使用", DescriptionEN: "Reminder handoff already used"}
	catalog[FamilyHouseholdNotFound] = ErrorCodeDefinition{Name: "FAMILY_HOUSEHOLD_NOT_FOUND", Code: FamilyHouseholdNotFound, HTTPStatus: 404, DescriptionZH: "家庭不存在", DescriptionEN: "Family household not found"}
	catalog[CareActivityNotFound] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_NOT_FOUND", Code: CareActivityNotFound, HTTPStatus: 404, DescriptionZH: "家庭挑战活动不存在", DescriptionEN: "Care activity not found"}
	catalog[CareActivityBoardNotFound] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_BOARD_NOT_FOUND", Code: CareActivityBoardNotFound, HTTPStatus: 404, DescriptionZH: "家庭挑战排行榜不存在", DescriptionEN: "Care activity board not found"}
	catalog[CareActivityNotOpen] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_NOT_OPEN", Code: CareActivityNotOpen, HTTPStatus: 409, DescriptionZH: "家庭挑战未开放", DescriptionEN: "Care activity not open"}
	catalog[CareActivityAlreadyJoined] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_ALREADY_JOINED", Code: CareActivityAlreadyJoined, HTTPStatus: 409, DescriptionZH: "已报名该家庭挑战", DescriptionEN: "Already joined care activity"}
	catalog[CareActivityNotJoined] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_NOT_JOINED", Code: CareActivityNotJoined, HTTPStatus: 409, DescriptionZH: "未报名该家庭挑战", DescriptionEN: "Not joined care activity"}
	catalog[CareActivityAlreadyClaimed] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_ALREADY_CLAIMED", Code: CareActivityAlreadyClaimed, HTTPStatus: 409, DescriptionZH: "奖励已领取", DescriptionEN: "Care activity reward already claimed"}
	catalog[CareActivityNotSettled] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_NOT_SETTLED", Code: CareActivityNotSettled, HTTPStatus: 409, DescriptionZH: "家庭挑战尚未结算", DescriptionEN: "Care activity not settled"}
	catalog[CareActivityReportRejected] = ErrorCodeDefinition{Name: "CARE_ACTIVITY_REPORT_REJECTED", Code: CareActivityReportRejected, HTTPStatus: 409, DescriptionZH: "上报数据被拒绝", DescriptionEN: "Care activity report rejected"}
	catalog[PillboxItemNotFound] = ErrorCodeDefinition{Name: "PILLBOX_ITEM_NOT_FOUND", Code: PillboxItemNotFound, HTTPStatus: 404, DescriptionZH: "药盒物品不存在", DescriptionEN: "Pillbox item not found"}
	catalog[PillboxReminderAlreadyLinked] = ErrorCodeDefinition{Name: "PILLBOX_REMINDER_ALREADY_LINKED", Code: PillboxReminderAlreadyLinked, HTTPStatus: 409, DescriptionZH: "该提醒已关联药盒", DescriptionEN: "Reminder already linked to pillbox"}
	catalog[AccountMemberAlreadyLinked] = ErrorCodeDefinition{Name: "ACCOUNT_MEMBER_ALREADY_LINKED", Code: AccountMemberAlreadyLinked, HTTPStatus: 409, DescriptionZH: "该账号已绑定其他成员", DescriptionEN: "Account already linked to another member"}
	catalog[FamilyMemberAlreadyLinked] = ErrorCodeDefinition{Name: "FAMILY_MEMBER_ALREADY_LINKED", Code: FamilyMemberAlreadyLinked, HTTPStatus: 409, DescriptionZH: "该成员已被其他账号绑定", DescriptionEN: "Family member already linked to another account"}
	catalog[HouseholdOwnerCannotLeave] = ErrorCodeDefinition{Name: "HOUSEHOLD_OWNER_CANNOT_LEAVE", Code: HouseholdOwnerCannotLeave, HTTPStatus: 409, DescriptionZH: "家庭创建者不能退出", DescriptionEN: "Household owner cannot leave"}
	catalog[AlreadyHasHousehold] = ErrorCodeDefinition{Name: "ALREADY_HAS_HOUSEHOLD", Code: AlreadyHasHousehold, HTTPStatus: 409, DescriptionZH: "已有家庭", DescriptionEN: "Already has a household"}
	catalog[NoQualifyingEvidence] = ErrorCodeDefinition{Name: "NO_QUALIFYING_EVIDENCE", Code: NoQualifyingEvidence, HTTPStatus: 422, DescriptionZH: "没有符合条件的新知", DescriptionEN: "No qualifying insights"}
	catalog[RateLimited] = ErrorCodeDefinition{Name: "RATE_LIMITED", Code: RateLimited, HTTPStatus: 429, DescriptionZH: "请求过于频繁", DescriptionEN: "Rate limited"}
	catalog[QuotaExceeded] = ErrorCodeDefinition{Name: "QUOTA_EXCEEDED", Code: QuotaExceeded, HTTPStatus: 429, DescriptionZH: "调用额度已用尽", DescriptionEN: "Quota exceeded"}
	catalog[Internal] = ErrorCodeDefinition{Name: "INTERNAL", Code: Internal, HTTPStatus: 500, DescriptionZH: "服务内部错误", DescriptionEN: "Internal server error"}
	catalog[BackendNotImplemented] = ErrorCodeDefinition{Name: "BACKEND_NOT_IMPLEMENTED", Code: BackendNotImplemented, HTTPStatus: 501, DescriptionZH: "当前后端未实现该能力", DescriptionEN: "Backend capability not implemented"}
	catalog[SubscribeTemplateMissing] = ErrorCodeDefinition{Name: "SUBSCRIBE_TEMPLATE_MISSING", Code: SubscribeTemplateMissing, HTTPStatus: 503, DescriptionZH: "缺少订阅消息模板", DescriptionEN: "Subscription template missing"}
	return catalog
}
