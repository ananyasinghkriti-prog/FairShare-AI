import type { ConfidenceLevel, ProjectRole, ProjectStatus, TaskPriority, TaskStatus, UserRole } from "@/lib/types";

export function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function humanize(value: string): string {
  return value.replace(/_/g, " ");
}

export const taskStatusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  under_review: "Under review",
  completed: "Completed",
  blocked: "Blocked",
};

export const taskStatusOrder: TaskStatus[] = ["todo", "in_progress", "under_review", "completed", "blocked"];

export const taskStatusTone: Record<TaskStatus, "neutral" | "info" | "warning" | "success" | "danger"> = {
  todo: "neutral",
  in_progress: "info",
  under_review: "warning",
  completed: "success",
  blocked: "danger",
};

export const taskPriorityTone: Record<TaskPriority, "neutral" | "info" | "warning" | "danger"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  critical: "danger",
};

export const confidenceLabels: Record<ConfidenceLevel, string> = {
  measured: "Measured activity",
  verified: "Verified contribution",
  estimated: "Estimated contribution",
  missing_evidence: "Missing evidence",
};

export const confidenceTone: Record<ConfidenceLevel, "success" | "info" | "warning" | "neutral"> = {
  verified: "success",
  measured: "info",
  estimated: "warning",
  missing_evidence: "neutral",
};

export const projectStatusTone: Record<ProjectStatus, "success" | "info" | "neutral"> = {
  active: "success",
  completed: "info",
  archived: "neutral",
};

export const roleLabels: Record<ProjectRole, string> = {
  owner: "Owner",
  team_lead: "Team lead",
  developer: "Developer",
  designer: "Designer",
  researcher: "Researcher",
  documentation_lead: "Documentation lead",
  viewer: "Viewer",
  faculty_supervisor: "Faculty supervisor",
};

export const assignableProjectRoles: ProjectRole[] = [
  "team_lead",
  "developer",
  "designer",
  "researcher",
  "documentation_lead",
  "viewer",
];

export const userRoleLabels: Record<UserRole, string> = {
  student: "Student",
  faculty: "Faculty",
  administrator: "Administrator",
};

export function canManage(role: ProjectRole | null): boolean {
  return role === "owner" || role === "team_lead";
}

export function pct(value: number): string {
  return `${Math.round(value)}`;
}
