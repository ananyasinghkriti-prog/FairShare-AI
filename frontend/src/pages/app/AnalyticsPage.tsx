import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { projectsApi, tasksApi, contributionsApi } from "@/lib/api";
import { taskStatusLabels, taskStatusOrder, taskStatusTone } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

export function AnalyticsPage() {
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const taskQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["tasks", project.id],
      queryFn: () => tasksApi.list(project.id),
    })),
  });

  const contributionQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["contributions", project.id],
      queryFn: () => contributionsApi.list(project.id),
    })),
  });

  const allTasks = useMemo(() => taskQueries.flatMap((query) => query.data ?? []), [taskQueries]);

  const statusBreakdown = taskStatusOrder.map((status) => ({
    status,
    count: allTasks.filter((task) => task.status === status).length,
  }));

  const projectScores = useMemo(
    () =>
      projects
        .map((project, index) => {
          const records = contributionQueries[index]?.data ?? [];
          if (records.length === 0) return null;
          const average = records.reduce((total, record) => total + record.overall_score, 0) / records.length;
          return { name: project.name, score: Number(average.toFixed(1)) };
        })
        .filter((entry): entry is { name: string; score: number } => entry !== null),
    [projects, contributionQueries],
  );

  const isLoading =
    projectsQuery.isLoading ||
    taskQueries.some((query) => query.isLoading) ||
    contributionQueries.some((query) => query.isLoading);

  const stats = [
    { label: "Total projects", value: projects.length },
    { label: "Active projects", value: projects.filter((project) => project.status === "active").length },
    { label: "Total tasks", value: allTasks.length },
    { label: "Completed tasks", value: allTasks.filter((task) => task.status === "completed").length },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cross-project figures derived directly from your tasks and computed contributions.
        </p>
      </div>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="Nothing to analyse yet" hint="Analytics appear once you join or create a project." />
      )}

      {projects.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat.label}>
                <span className="text-sm text-muted-foreground">{stat.label}</span>
                <p className="mt-3 font-display text-2xl font-semibold">{stat.value}</p>
              </Card>
            ))}
          </div>

          <div>
            <SectionTitle>Task status breakdown</SectionTitle>
            {allTasks.length === 0 ? (
              <EmptyState title="No tasks recorded" hint="Tasks across your projects will be summarised here." />
            ) : (
              <Card>
                <div className="grid gap-3 sm:grid-cols-5">
                  {statusBreakdown.map((entry) => (
                    <div key={entry.status} className="rounded-xl border border-border p-3">
                      <Badge tone={taskStatusTone[entry.status]}>{taskStatusLabels[entry.status]}</Badge>
                      <p className="mt-2 font-display text-xl font-semibold">{entry.count}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          <div>
            <SectionTitle>Average contribution score by project</SectionTitle>
            {projectScores.length === 0 ? (
              <EmptyState
                title="No contribution scores yet"
                hint="Projects with computed contributions appear here. Others are excluded rather than estimated."
              />
            ) : (
              <Card>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={projectScores} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 8,
                        }}
                      />
                      <Bar dataKey="score" radius={[4, 4, 0, 0]} fill="hsl(var(--accent))" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}
