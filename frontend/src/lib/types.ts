export type UserRole = "student" | "faculty" | "administrator";

export type ProjectRole =
  | "owner"
  | "team_lead"
  | "developer"
  | "designer"
  | "researcher"
  | "documentation_lead"
  | "viewer"
  | "faculty_supervisor";

export type ProjectStatus = "active" | "completed" | "archived";
export type ProjectVisibility = "private" | "university" | "public";

export type InvitationStatus = "pending" | "accepted" | "rejected" | "expired";

export type TaskStatus = "todo" | "in_progress" | "under_review" | "completed" | "blocked";
export type TaskPriority = "low" | "medium" | "high" | "critical";

export type ConfidenceLevel = "measured" | "verified" | "estimated" | "missing_evidence";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  university_id: string | null;
  department_id: string | null;
  course: string | null;
  enrollment_number: string | null;
  is_active: boolean;
  created_at: string;
  last_seen_at: string | null;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  subject: string | null;
  department_id: string | null;
  faculty_supervisor_id: string | null;
  owner_id: string;
  start_date: string | null;
  deadline: string | null;
  github_repo_url: string | null;
  visibility: ProjectVisibility;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
  my_role: ProjectRole | null;
};

export type Member = {
  id: string;
  project_id: string;
  profile_id: string;
  role: ProjectRole;
  responsibilities: string | null;
  is_active: boolean;
  created_at: string;
  profile: Profile | null;
};

export type Invitation = {
  id: string;
  project_id: string;
  email: string;
  role: ProjectRole;
  status: InvitationStatus;
  token: string;
  expires_at: string;
  created_at: string;
  invite_url: string | null;
};

export type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  owner_id: string | null;
  created_at: string;
};

export type ProjectEvent = {
  id: string;
  project_id: string;
  actor_id: string | null;
  event_type: string;
  title: string;
  payload_json: string | null;
  occurred_at: string;
};

export type Task = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  description: string | null;
  assignee_id: string | null;
  created_by_id: string;
  priority: TaskPriority;
  status: TaskStatus;
  complexity: number;
  deadline: string | null;
  completed_at: string | null;
  verified_at: string | null;
  verified_by_id: string | null;
  created_at: string;
  updated_at: string;
  assignee: Profile | null;
  comment_count: number;
};

export type TaskComment = {
  id: string;
  task_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: Profile | null;
};

export type TaskHistory = {
  id: string;
  task_id: string;
  actor_id: string | null;
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  created_at: string;
};

export type Document = {
  id: string;
  project_id: string;
  uploaded_by_id: string;
  title: string;
  category: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  description: string | null;
  created_at: string;
};

export type Evidence = {
  id: string;
  project_id: string;
  profile_id: string | null;
  task_id: string | null;
  document_id: string | null;
  source: string;
  title: string;
  url: string | null;
  notes: string | null;
  verified: boolean;
  verified_by_id: string | null;
  created_at: string;
};

export type Notification = {
  id: string;
  recipient_id: string;
  project_id: string | null;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

export type Contribution = {
  id: string;
  project_id: string;
  profile_id: string;
  period_start: string;
  period_end: string;
  code_score: number;
  task_score: number;
  documentation_score: number;
  collaboration_score: number;
  responsibility_score: number;
  overall_score: number;
  confidence: ConfidenceLevel;
  explanation: string;
  evidence_json: string;
  missing_evidence: string | null;
  computed_at: string;
  profile_name: string | null;
};

export type ContributionWeights = {
  project_id: string | null;
  code: number;
  tasks: number;
  documentation: number;
  collaboration: number;
  responsibilities: number;
};

export type GeneratedReport = {
  id: string;
  project_id: string;
  generated_by_id: string;
  subject_profile_id: string | null;
  report_type: string;
  storage_path: string;
  period_start: string | null;
  period_end: string | null;
  faculty_reviewed: boolean;
  disclaimer: string;
  created_at: string;
};

export type FacultyReview = {
  id: string;
  project_id: string;
  faculty_id: string;
  subject_profile_id: string | null;
  kind: string;
  body: string;
  requests_clarification: boolean;
  created_at: string;
};

export type AdminOverview = {
  users: number;
  students: number;
  faculty: number;
  administrators: number;
  projects: number;
  active_projects: number;
  tasks: number;
  github_repositories: number;
};

export type AuditLogEntry = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
};
