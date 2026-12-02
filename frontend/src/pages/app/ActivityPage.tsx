import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { projectsApi } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/labels";
import { Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

const categories = [
  { value: "", label: "All activity" },
  { value: "project", label: "Project" },
  { value: "member", label: "Members" },
  { value: "invitation", label: "Invitations" },
  { value: "task", label: "Tasks" },
  { value: "milestone", label: "Milestones" },
  { value: "document", label: "Documents" },
  { value: "evidence", label: "Evidence" },
  { value: "contributions", label: "Contributions" },
  { value: "report", label: "Reports" },
  { value: "faculty", label: "Faculty" },
];

export function ActivityPage() {
  const [category, setCategory] = useState("");
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const timelineQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["timeline", project.id, category],
      queryFn: () => projectsApi.timeline(project.id, category ? { category } : {}),
    })),
  });

  const events = useMemo(
    () =>
      timelineQueries
        .flatMap((query, index) =>
          (query.data ?? []).map((event) => ({
            event,
            projectName: projects[index]?.name ?? "Project",
          })),
        )
        .sort((a, b) => new Date(b.event.occurred_at).getTime() - new Date(a.event.occurred_at).getTime()),
    [timelineQueries, projects],
  );

  const isLoading = projectsQuery.isLoading || timelineQueries.some((query) => query.isLoading);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Activity timeline</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every recorded event across your projects, newest first.
        </p>
      </div>

      <SectionTitle
        action={
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-xl border border-border bg-background px-2 text-xs"
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        }
      >
        All projects
      </SectionTitle>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Activity appears here once you join or create a project." />
      )}

      {!isLoading && projects.length > 0 && events.length === 0 && (
        <EmptyState title="No activity yet" hint="Actions across the project will appear here." />
      )}

      <div className="relative space-y-3 border-l border-border pl-5">
        {events.map(({ event, projectName }) => (
          <div key={event.id} className="relative">
            <span className="absolute -left-[26px] top-2 h-2.5 w-2.5 rounded-full bg-accent" />
            <Card className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{event.title}</p>
                <span className="text-xs text-muted-foreground">{projectName}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {humanize(event.event_type)} · {formatDateTime(event.occurred_at)}
              </p>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
