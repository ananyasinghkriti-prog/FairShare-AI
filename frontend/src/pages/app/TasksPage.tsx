import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { projectsApi, tasksApi } from "@/lib/api";
import { formatDate, taskStatusLabels, taskStatusOrder, taskStatusTone } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle, Select } from "@/components/ui/primitives";
import type { TaskStatus } from "@/lib/types";

const selectClass = "h-9 w-full rounded-xl border border-border bg-background px-3 text-sm sm:w-56";

export function TasksPage() {
  const { profile } = useAuth();
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [mineOnly, setMineOnly] = useState(false);

  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const taskQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["tasks", project.id],
      queryFn: () => tasksApi.list(project.id),
    })),
  });

  const tasks = useMemo(
    () =>
      taskQueries.flatMap((query, index) =>
        (query.data ?? []).map((task) => ({
          task,
          projectId: projects[index]?.id ?? task.project_id,
          projectName: projects[index]?.name ?? "Project",
        })),
      ),
    [taskQueries, projects],
  );

  const filtered = tasks.filter(({ task }) => {
    if (status && task.status !== status) return false;
    if (mineOnly && (!profile || task.assignee_id !== profile.id)) return false;
    return true;
  });

  const isLoading = projectsQuery.isLoading || taskQueries.some((query) => query.isLoading);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Tasks</h1>
        <p className="mt-1 text-sm text-muted-foreground">All tasks across your projects, filterable by status and owner.</p>
      </div>

      <SectionTitle
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus | "")} className={selectClass}>
              <option value="">All statuses</option>
              {taskStatusOrder.map((value) => (
                <option key={value} value={value}>
                  {taskStatusLabels[value]}
                </option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => setMineOnly((value) => !value)}
              className={
                mineOnly
                  ? "inline-flex h-9 items-center rounded-lg border border-accent/40 bg-accent/10 px-3.5 text-xs font-medium text-accent"
                  : "inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-smooth hover:text-foreground"
              }
            >
              Assigned to me
            </button>
          </div>
        }
      >
        All projects
      </SectionTitle>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Tasks appear here once you join or create a project." />
      )}

      {!isLoading && projects.length > 0 && filtered.length === 0 && (
        <EmptyState title="No tasks match" hint="Try clearing the status filter or the assigned-to-me toggle." />
      )}

      {filtered.length > 0 && (
        <div className="space-y-2">
          {filtered.map(({ task, projectId, projectName }) => (
            <Card key={task.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium">{task.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <Link to={`/app/projects/${projectId}`} className="text-accent hover:underline">
                    {projectName}
                  </Link>{" "}
                  · {task.assignee?.full_name ?? "Unassigned"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-muted-foreground">Due {formatDate(task.deadline)}</span>
                <Badge tone={taskStatusTone[task.status]}>{taskStatusLabels[task.status]}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
