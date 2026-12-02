import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight } from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";
import { contributionsApi, projectsApi } from "@/lib/api";
import { confidenceLabels, confidenceTone, formatDateTime } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

const bars = [
  "hsl(var(--accent))",
  "hsl(var(--accent) / 0.74)",
  "hsl(var(--accent) / 0.54)",
  "hsl(var(--accent) / 0.36)",
  "hsl(var(--accent) / 0.22)",
];

export function ContributionsPage() {
  const { profile } = useAuth();
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const contributionQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["contributions", project.id],
      queryFn: () => contributionsApi.list(project.id),
    })),
  });

  const records = useMemo(
    () =>
      contributionQueries.flatMap((query, index) =>
        (query.data ?? []).map((record) => ({
          record,
          projectName: projects[index]?.name ?? "Project",
          projectId: projects[index]?.id ?? record.project_id,
        })),
      ),
    [contributionQueries, projects],
  );

  const myRecords = useMemo(
    () => (profile ? records.filter(({ record }) => record.profile_id === profile.id) : []),
    [records, profile],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, { projectName: string; items: typeof records }>();
    for (const item of records) {
      const existing = map.get(item.projectId);
      if (existing) existing.items.push(item);
      else map.set(item.projectId, { projectName: item.projectName, items: [item] });
    }
    return Array.from(map.entries());
  }, [records]);

  const myAverage = myRecords.length
    ? myRecords.reduce((total, { record }) => total + record.overall_score, 0) / myRecords.length
    : null;

  const chartData = records.map(({ record }) => ({
    name: record.profile_name ?? record.profile_id,
    score: record.overall_score,
  }));

  const isLoading = projectsQuery.isLoading || contributionQueries.some((query) => query.isLoading);

  const stats = [
    { label: "Projects", value: projects.length },
    { label: "Your records", value: myRecords.length },
    { label: "Team records", value: records.length },
    { label: "Projects with scores", value: new Set(records.map((item) => item.projectId)).size },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Contributions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quality-weighted contribution indicators from stored evidence, aggregated across your projects.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <span className="text-sm text-muted-foreground">{stat.label}</span>
            <p className="mt-3 font-display text-2xl font-semibold">{stat.value}</p>
          </Card>
        ))}
      </div>

      {isLoading && <Loading />}

      {!isLoading && records.length === 0 && (
        <EmptyState
          title="No contributions computed yet"
          hint="A project manager can run Recompute from the project's Contributions tab."
        />
      )}

      {records.length > 0 && (
        <div>
          <SectionTitle>Score per person</SectionTitle>
          <Card>
            <p className="mb-4 text-sm text-muted-foreground">
              Your average indicator: {myAverage !== null ? myAverage.toFixed(1) : "-"}. Missing evidence is labelled
              and never treated as a penalty. This is an aid, not a grade.
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  />
                  <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={bars[index % bars.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {grouped.map(([projectId, group]) => (
        <div key={projectId}>
          <SectionTitle
            action={
              <Link
                to={`/app/projects/${projectId}`}
                className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
              >
                Open project <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {group.projectName}
          </SectionTitle>

          <div className="space-y-3">
            {group.items.map(({ record }) => {
              const categories = [
                { label: "Code", value: record.code_score },
                { label: "Tasks", value: record.task_score },
                { label: "Docs", value: record.documentation_score },
                { label: "Collaboration", value: record.collaboration_score },
                { label: "Responsibilities", value: record.responsibility_score },
              ];
              const missing = record.missing_evidence ? (JSON.parse(record.missing_evidence) as string[]) : [];
              return (
                <Card key={record.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{record.profile_name ?? record.profile_id}</p>
                    <div className="flex items-center gap-2">
                      <Badge tone={confidenceTone[record.confidence]}>{confidenceLabels[record.confidence]}</Badge>
                      <span className="text-sm font-semibold">{record.overall_score.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-5">
                    {categories.map((category) => (
                      <div key={category.label} className="rounded-xl border border-border p-2">
                        <p className="text-xs text-muted-foreground">{category.label}</p>
                        <p className="text-sm font-medium">{category.value.toFixed(1)}</p>
                      </div>
                    ))}
                  </div>
                  {missing.length > 0 && (
                    <div className="mt-3 rounded-xl border border-warning/40 bg-warning/10 p-3">
                      <p className="text-xs font-medium text-warning">Missing evidence (not penalised)</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground">
                        {missing.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">Computed {formatDateTime(record.computed_at)}</p>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
