export type AppLanguage = 'ar' | 'en';

export interface UserSession {
  username: string;
  role: 'admin' | 'student';
  email: string;
  fullName?: string;
}

export interface Course {
  course_id: number;
  code: string;
  title: string;
  level: string;
  fee_jod: number;
  duration_weeks: number;
  track_name: string;
  certificate_type: string;
}

export interface JoinedSection {
  section_id: number;
  course_code: string;
  course_title: string;
  track_name: string;
  duration_weeks: number;
  level: string;
  fee_jod: number;
  certificate_type: string;
  section_name: string;
  instructor: string;
  training_mode: string;
  days_time: string;
  room: string;
  available_seats: number;
  total_seats: number;
}

export interface Student {
  student_id: number;
  student_code: string;
  display_label: string;
  academic_track: string;
  attendance_rate: number;
  completed_assignments: number;
  total_assignments: number;
  enrolled_section_id: number | null;
  student_category: string;
  track_or_major: string;
  course_goal: string;
  payment_status: string;
}

export interface Approval {
  approval_id: number;
  request_type: string;
  student_code: string;
  section_id: number;
  proposed_fee_jod: number;
  summary_ar: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
  updated_at?: string;
  submitted_by?: string;
  note?: string;
}

export interface Enrollment {
  enrollment_id: number;
  approval_id: number;
  student_code: string;
  section_id: number;
  fee_jod: number;
  receipt_path: string;
  created_at: string;
  receipt_label?: string;
  receipt_title?: string;
  receipt_status?: string;
  receipt_note?: string;
  receipt_content?: string;
}

export interface ToolLogEntry {
  tool?: string;
  args?: Record<string, unknown>;
  output?: unknown;
  api_error?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  logs: ToolLogEntry[];
  sources?: GroundingSource[];
  searchQueries?: string[];
  agentId?: string;
  agentName?: string;
  createdAt?: string;
}

export interface MenuLabels {
  tab1: string;
  admin_chat: string;
  tab3: string;
  tab_plan: string;
  tab2: string;
  tab4: string;
  tab5: string;
}

export interface AcademySettings {
  academy_name: string;
  academy_policy: string;
  menu_labels: MenuLabels;
}

export interface PublicAgentOption {
  id: string;
  name: string;
  roleTitle: string;
  description: string;
  status: 'active' | 'paused';
  isDefault: boolean;
}

export interface AppStatePayload {
  courses: Course[];
  sections: JoinedSection[];
  students: Student[];
  approvals: Approval[];
  enrollments: Enrollment[];
  savedCourses: string[];
  settings: AcademySettings;
  chatMessages: ChatMessage[];
  agents?: PublicAgentOption[];
}

export type AdminSectionId =
  | 'dashboard'
  | 'users'
  | 'agents'
  | 'conversations'
  | 'academic'
  | 'analytics'
  | 'notifications'
  | 'activity'
  | 'settings';

export interface AdminUserRecord {
  username: string;
  fullName: string;
  role: 'admin' | 'student';
  email: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AiAgentRecord {
  id: string;
  name: string;
  roleTitle: string;
  description: string;
  systemPrompt: string;
  model: string;
  status: 'active' | 'paused';
  conversationsCount: number;
  messagesCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  isDefault?: boolean;
}

export interface AdminConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  agentName?: string;
  createdAt?: string;
  logsCount: number;
}

export interface AdminConversation {
  username: string;
  fullName: string;
  email: string;
  role: 'admin' | 'student';
  messagesCount: number;
  userMessagesCount: number;
  agentName: string;
  lastMessageAt: string | null;
  messages: AdminConversationMessage[];
}

export type ActivityCategory = 'user' | 'agent' | 'settings' | 'chat' | 'system' | 'academic';
export type ActivitySeverity = 'info' | 'success' | 'warning' | 'error';

export interface ActivityLogEntry {
  id: string;
  type: ActivityCategory;
  title: string;
  description: string;
  actor: string;
  severity: ActivitySeverity;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  category: 'system' | 'academic' | 'user' | 'agent';
  createdAt: string;
  read: boolean;
  targetSection: AdminSectionId;
}

export interface WeeklyActivityPoint {
  date: string;
  label: string;
  logins: number;
  conversations: number;
  messages: number;
  actions: number;
}

export interface AgentUsageMetric {
  id: string;
  name: string;
  roleTitle: string;
  status: 'active' | 'paused';
  conversationsCount: number;
  messagesCount: number;
  sharePct: number;
}

export interface AdminDashboardPayload {
  ok: boolean;
  generatedAt: string;
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalAgents: number;
    activeAgents: number;
    totalConversations: number;
    activeConversations: number;
    totalMessages: number;
    pendingApprovals: number;
    totalCourses: number;
    totalEnrollments: number;
  };
  systemHealth: {
    status: 'healthy' | 'warning' | 'degraded';
    label: string;
    apiKeyConfigured: boolean;
    uptimeSeconds: number;
    storageStatus: string;
    recentErrorsCount: number;
  };
  weeklyActivity: WeeklyActivityPoint[];
  agentUsage: AgentUsageMetric[];
  users: AdminUserRecord[];
  agents: AiAgentRecord[];
  conversations: AdminConversation[];
  notifications: AdminNotification[];
  activityLogs: ActivityLogEntry[];
  approvals?: Approval[];
  enrollments?: Enrollment[];
}
