import {
  AdminInviteRecord,
  AdminProjectSummary,
  AdminUserRecord,
  LoginEventRecord,
  PublishedAuRecord,
  SupportTicketRecord,
  UserRole,
} from '../../lib/firestoreSync';
import {
  AdminNotificationRecord,
  AnnouncementRecord,
  AppealRecord,
  AuditLogRecord,
  ModerationReportRecord,
  PermissionKey,
  UserBanRecord,
  UserWarningRecord,
  VerificationRequestRecord,
  WebsiteSettingsRecord,
} from '../../types/moderation';

export type AdminTabKey =
  | 'overview'
  | 'users'
  | 'roles'
  | 'moderation'
  | 'reports'
  | 'announcements'
  | 'notifications'
  | 'audit'
  | 'website';

export interface ServerMetricsSnapshot {
  status: 'healthy';
  uptimeSec: number;
  memoryMb: number;
  heapUsedMb: number;
  totalRequests: number;
  apiRequests: number;
  aiRequests: number;
  blockedRequests: number;
  pageViews: number;
  dailySeries: { date: string; requests: number; pageViews: number; aiCalls: number }[];
  recentPaths: { path: string; method: string; status: number; at: string }[];
  timestamp: string;
}

export interface AdminConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  requireReason?: boolean;
  defaultReason?: string;
  onConfirm: (reason: string) => Promise<void> | void;
}

export interface AdminWorkspaceContext {
  authUser: {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
  };
  userRole: UserRole;
  can: (perm: PermissionKey) => boolean;
  requestConfirm: (req: AdminConfirmRequest) => void;
  refreshAll: () => Promise<void>;
  loading: boolean;
  users: AdminUserRecord[];
  loginEvents: LoginEventRecord[];
  lastLiveSyncAt: string | null;
  liveConnected: boolean;
  invites: AdminInviteRecord[];
  publishedAus: PublishedAuRecord[];
  projects: AdminProjectSummary[];
  tickets: SupportTicketRecord[];
  reports: ModerationReportRecord[];
  warnings: UserWarningRecord[];
  bans: UserBanRecord[];
  appeals: AppealRecord[];
  announcements: AnnouncementRecord[];
  adminNotifications: AdminNotificationRecord[];
  auditLogs: AuditLogRecord[];
  verificationRequests: VerificationRequestRecord[];
  settings: WebsiteSettingsRecord;
  serverMetrics: ServerMetricsSnapshot | null;
  onAnnouncementChanged?: () => void;
  onPublishedChanged?: () => void;
  onSettingsChanged?: () => void;
  onOpenAuReader?: (au: PublishedAuRecord) => void;
  onViewProfile?: (uid: string) => void;
}
