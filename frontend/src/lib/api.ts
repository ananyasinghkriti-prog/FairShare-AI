import { API_URL } from "./utils";
import type {
  AdminOverview,
  AuditLogEntry,
  Contribution,
  ContributionWeights,
  Document,
  Evidence,
  FacultyReview,
  GeneratedReport,
  Invitation,
  Member,
  Milestone,
  Notification,
  Profile,
  Project,
  ProjectEvent,
  Task,
  TaskComment,
  TaskHistory,
  TaskPriority,
  TaskStatus,
  UserRole,
} from "./types";

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export type HealthResponse = {
  status: string;
  app: string;
  environment: string;
  database: string;
  supabase_configured: boolean;
  github_configured: boolean;
  tables: string[];
};

export type IntegrationStatus = {
  name: string;
  configured: boolean;
  message: string;
};

// --- Authenticated client ----------------------------------------------------

let tokenGetter: () => string | null = () => null;

/** Wires the API client to the current auth session access token. */
export function setTokenGetter(getter: () => string | null): void {
  tokenGetter = getter;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = tokenGetter();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { detail?: unknown };
      if (typeof payload.detail === "string") detail = payload.detail;
    } catch {
      /* response had no JSON body */
    }
    throw new ApiError(response.status, detail);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

function json(body: unknown): RequestInit {
  return { method: "POST", body: JSON.stringify(body) };
}

async function apiFetchBlob(path: string): Promise<Blob> {
  const headers = new Headers();
  const token = tokenGetter();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { headers });
  if (!response.ok) {
    throw new ApiError(response.status, `Download failed (${response.status})`);
  }
  return response.blob();
}

// --- Typed endpoints ---------------------------------------------------------

export const profilesApi = {
  me: () => apiFetch<Profile>("/api/v1/profiles/me"),
  update: (body: { full_name?: string; course?: string | null; enrollment_number?: string | null }) =>
    apiFetch<Profile>("/api/v1/profiles/me", { ...json(body), method: "PATCH" }),
};

export const projectsApi = {
  list: () => apiFetch<Project[]>("/api/v1/projects"),
  get: (id: string) => apiFetch<Project>(`/api/v1/projects/${id}`),
  create: (body: { name: string; description?: string; subject?: string; visibility?: string }) =>
    apiFetch<Project>("/api/v1/projects", json(body)),
  update: (id: string, body: Record<string, unknown>) =>
    apiFetch<Project>(`/api/v1/projects/${id}`, { ...json(body), method: "PATCH" }),
  members: (id: string) => apiFetch<Member[]>(`/api/v1/projects/${id}/members`),
  updateMember: (projectId: string, memberId: string, body: { role?: string; responsibilities?: string; is_active?: boolean }) =>
    apiFetch<Member>(`/api/v1/projects/${projectId}/members/${memberId}`, { ...json(body), method: "PATCH" }),
  removeMember: (projectId: string, memberId: string) =>
    apiFetch<void>(`/api/v1/projects/${projectId}/members/${memberId}`, { method: "DELETE" }),
  invitations: (id: string) => apiFetch<Invitation[]>(`/api/v1/projects/${id}/invitations`),
  invite: (id: string, body: { email: string; role: string }) =>
    apiFetch<Invitation>(`/api/v1/projects/${id}/invitations`, json(body)),
  revokeInvitation: (projectId: string, invitationId: string) =>
    apiFetch<void>(`/api/v1/projects/${projectId}/invitations/${invitationId}`, { method: "DELETE" }),
  milestones: (id: string) => apiFetch<Milestone[]>(`/api/v1/projects/${id}/milestones`),
  createMilestone: (id: string, body: { title: string; description?: string; due_date?: string }) =>
    apiFetch<Milestone>(`/api/v1/projects/${id}/milestones`, json(body)),
  updateMilestone: (milestoneId: string, body: { completed?: boolean; title?: string }) =>
    apiFetch<Milestone>(`/api/v1/milestones/${milestoneId}`, { ...json(body), method: "PATCH" }),
  timeline: (id: string, params: { category?: string; actor_id?: string } = {}) =>
    apiFetch<ProjectEvent[]>(`/api/v1/projects/${id}/timeline${buildQuery(params)}`),
  facultyReviews: (id: string) => apiFetch<FacultyReview[]>(`/api/v1/projects/${id}/faculty-reviews`),
  addFacultyReview: (id: string, body: { body: string; subject_profile_id?: string; requests_clarification?: boolean }) =>
    apiFetch<FacultyReview>(`/api/v1/projects/${id}/faculty-reviews`, json(body)),
};

export const invitationsApi = {
  mine: () => apiFetch<Invitation[]>("/api/v1/invitations/mine"),
  accept: (token: string) => apiFetch<Member>(`/api/v1/invitations/${token}/accept`, { method: "POST" }),
  reject: (token: string) => apiFetch<void>(`/api/v1/invitations/${token}/reject`, { method: "POST" }),
};

export const tasksApi = {
  list: (projectId: string, params: { status?: TaskStatus; assignee_id?: string } = {}) =>
    apiFetch<Task[]>(`/api/v1/projects/${projectId}/tasks${buildQuery(params)}`),
  get: (taskId: string) => apiFetch<Task>(`/api/v1/tasks/${taskId}`),
  create: (
    projectId: string,
    body: {
      title: string;
      description?: string;
      assignee_id?: string;
      priority?: TaskPriority;
      status?: TaskStatus;
      complexity?: number;
      deadline?: string;
    },
  ) => apiFetch<Task>(`/api/v1/projects/${projectId}/tasks`, json(body)),
  update: (
    taskId: string,
    body: {
      title?: string;
      description?: string;
      assignee_id?: string | null;
      priority?: TaskPriority;
      status?: TaskStatus;
      complexity?: number;
      deadline?: string;
    },
  ) => apiFetch<Task>(`/api/v1/tasks/${taskId}`, { ...json(body), method: "PATCH" }),
  verify: (taskId: string) => apiFetch<Task>(`/api/v1/tasks/${taskId}/verify`, { method: "POST" }),
  remove: (taskId: string) => apiFetch<void>(`/api/v1/tasks/${taskId}`, { method: "DELETE" }),
  history: (taskId: string) => apiFetch<TaskHistory[]>(`/api/v1/tasks/${taskId}/history`),
  comments: (taskId: string) => apiFetch<TaskComment[]>(`/api/v1/tasks/${taskId}/comments`),
  addComment: (taskId: string, body: string) =>
    apiFetch<TaskComment>(`/api/v1/tasks/${taskId}/comments`, json({ body })),
};

export const collabApi = {
  documents: (projectId: string) => apiFetch<Document[]>(`/api/v1/projects/${projectId}/documents`),
  addDocument: (
    projectId: string,
    body: { title: string; category?: string; storage_path: string; mime_type: string; size_bytes?: number; description?: string },
  ) => apiFetch<Document>(`/api/v1/projects/${projectId}/documents`, json(body)),
  evidence: (projectId: string) => apiFetch<Evidence[]>(`/api/v1/projects/${projectId}/evidence`),
  addEvidence: (
    projectId: string,
    body: { source: string; title: string; url?: string; notes?: string; task_id?: string; profile_id?: string },
  ) => apiFetch<Evidence>(`/api/v1/projects/${projectId}/evidence`, json(body)),
  verifyEvidence: (evidenceId: string) =>
    apiFetch<Evidence>(`/api/v1/evidence/${evidenceId}/verify`, { method: "POST" }),
  notifications: (unreadOnly = false) =>
    apiFetch<Notification[]>(`/api/v1/notifications${buildQuery({ unread_only: unreadOnly })}`),
  markRead: (id: string) => apiFetch<Notification>(`/api/v1/notifications/${id}/read`, { method: "POST" }),
  markAllRead: () => apiFetch<void>("/api/v1/notifications/read-all", { method: "POST" }),
};

export const contributionsApi = {
  list: (projectId: string) => apiFetch<Contribution[]>(`/api/v1/projects/${projectId}/contributions`),
  compute: (projectId: string, body: { period_start?: string; period_end?: string } = {}) =>
    apiFetch<Contribution[]>(`/api/v1/projects/${projectId}/contributions/compute`, json(body)),
  weights: (projectId: string) => apiFetch<ContributionWeights>(`/api/v1/projects/${projectId}/contributions/weights`),
  setWeights: (projectId: string, body: Omit<ContributionWeights, "project_id">) =>
    apiFetch<ContributionWeights>(`/api/v1/projects/${projectId}/contributions/weights`, {
      ...json(body),
      method: "PUT",
    }),
};

export const reportsApi = {
  list: (projectId: string) => apiFetch<GeneratedReport[]>(`/api/v1/projects/${projectId}/reports`),
  create: (projectId: string, body: { report_type?: string; subject_profile_id?: string }) =>
    apiFetch<GeneratedReport>(`/api/v1/projects/${projectId}/reports`, json(body)),
  download: (reportId: string) => apiFetchBlob(`/api/v1/reports/${reportId}/download`),
};

export const adminApi = {
  overview: () => apiFetch<AdminOverview>("/api/v1/admin/overview"),
  users: (params: { role?: UserRole; q?: string } = {}) =>
    apiFetch<Profile[]>(`/api/v1/admin/users${buildQuery(params)}`),
  setRole: (profileId: string, role: UserRole) =>
    apiFetch<Profile>(`/api/v1/admin/users/${profileId}/role`, { ...json({ role }), method: "PATCH" }),
  auditLogs: () => apiFetch<AuditLogEntry[]>("/api/v1/admin/audit-logs"),
};

export const facultyApi = {
  projects: () => apiFetch<Project[]>("/api/v1/faculty/projects"),
};
