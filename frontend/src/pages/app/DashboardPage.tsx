import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, FolderKanban, ListChecks, Bell, CheckCircle2 } from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";
import { projectsApi, tasksApi, collabApi } from "@/lib/api";
import { taskStatusLabels, taskStatusTone } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import type { Task } from "@/lib/types";

export function DashboardPage() {
  const { profile } = useAuth();
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const notificationsQuery = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => collabApi.notifications(true),
  });

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const taskQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["tasks", project.id],
      queryFn: () => tasksApi.list(project.id),
    })),
  });

  const projectNameById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  const myOpenTasks: Task[] = useMemo(() => {
    if (!profile) return [];
    return taskQueries
      .flatMap((query) => query.data ?? [])
      .filter((task) => task.assignee_id === profile.id && task.status !== "completed");
  }, [taskQueries, profile]);

  const completedCount = useMemo(
    () =>
      taskQueries
        .flatMap((query) => query.data ?? [])
        .filter((task) => task.status === "completed").length,
    [taskQueries],
  );

  const activeProjects = projects.filter((project) => project.status === "active").length;

  const stats = [
    { label: "Projects", value: projects.length, icon: FolderKanban },
    { label: "Active projects", value: activeProjects, icon: CheckCircle2 },
    { label: "Your open tasks", value: myOpenTasks.length, icon: ListChecks },
    { label: "Unread alerts", value: notificationsQuery.data?.length ?? 0, icon: Bell },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Welcome back{profile ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Here is your contribution tracking overview.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <stat.icon className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-3 font-display text-2xl font-semibold">{stat.value}</p>
          </Card>
        ))}
      </div>

      <div>
        <SectionTitle
          action={
            <Link to="/app/projects" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
              All projects <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          Your projects
        </SectionTitle>

        {projectsQuery.isLoading && <Loading />}
        {projects.length === 0 && !projectsQuery.isLoading && (
          <EmptyState title="No projects yet" hint="Create a project to start tracking contributions." />
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {projects.slice(0, 4).map((project) => (
            <Link key={project.id} to={`/app/projects/${project.id}`}>
              <Card className="h-full transition hover:border-accent/60">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{project.name}</p>
                  <Badge tone="info">{project.my_role ?? "member"}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                  {project.description || project.subject || "No description provided."}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Tasks assigned to you</SectionTitle>
        {myOpenTasks.length === 0 ? (
          <EmptyState title="Nothing assigned right now" hint={`${completedCount} tasks completed across your projects.`} />
        ) : (
          <div className="space-y-2">
            {myOpenTasks.slice(0, 8).map((task) => (
              <Card key={task.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="text-xs text-muted-foreground">{projectNameById.get(task.project_id)}</p>
                </div>
                <Badge tone={taskStatusTone[task.status]}>{taskStatusLabels[task.status]}</Badge>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
