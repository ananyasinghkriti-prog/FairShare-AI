import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "@/components/icons";
import { contributionsApi, projectsApi } from "@/lib/api";
import { confidenceLabels, confidenceTone, formatDateTime } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import type { ContributionWeights } from "@/lib/types";

const weightKeys: (keyof Omit<ContributionWeights, "project_id">)[] = [
  "code",
  "tasks",
  "documentation",
  "collaboration",
  "responsibilities",
];

export function AnalysisPage() {
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const weightQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["weights", project.id],
      queryFn: () => contributionsApi.weights(project.id),
    })),
  });

  const contributionQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["contributions", project.id],
      queryFn: () => contributionsApi.list(project.id),
    })),
  });

  const isLoading =
    projectsQuery.isLoading ||
    weightQueries.some((query) => query.isLoading) ||
    contributionQueries.some((query) => query.isLoading);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Contribution analysis</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          How the contribution indicator is produced from your real project data.
        </p>
      </div>

      <Card>
        <p className="text-sm text-muted-foreground">
          The indicator is quality- and evidence-weighted. Each dimension is scaled by the configured weights shown
          below. Missing evidence is labelled and never counted as a penalty, and the result is an aid, not a grade.
          No model writes these numbers: they are computed from the tasks, documents, evidence and responsibilities
          stored by your team.
        </p>
      </Card>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Analysis appears once you join or create a project." />
      )}

      {projects.map((project, index) => {
        const weights = weightQueries[index]?.data;
        const records = contributionQueries[index]?.data ?? [];
        return (
          <div key={project.id}>
            <SectionTitle
              action={
                <Link
                  to={`/app/projects/${project.id}`}
                  className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
                >
                  Open project <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {project.name}
            </SectionTitle>

            <Card className="mb-4">
              <p className="text-xs font-medium tracking-wide text-muted-foreground">Configured weights</p>
              {!weights && <p className="mt-2 text-sm text-muted-foreground">Weights unavailable for this project.</p>}
              {weights && (
                <div className="mt-3 space-y-3">
                  {weightKeys.map((key) => {
                    const value = weights[key];
                    return (
                      <div key={key}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="capitalize text-muted-foreground">{key}</span>
                          <span className="font-medium">{value.toFixed(2)}</span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-accent"
                            style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {records.length === 0 ? (
              <EmptyState
                title="No contributions computed yet"
                hint="A project manager can run Recompute from the project's Contributions tab."
              />
            ) : (
              <div className="space-y-3">
                {records.map((record) => (
                  <Card key={record.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{record.profile_name ?? record.profile_id}</p>
                      <div className="flex items-center gap-2">
                        <Badge tone={confidenceTone[record.confidence]}>{confidenceLabels[record.confidence]}</Badge>
                        <span className="text-sm font-semibold">{record.overall_score.toFixed(1)}</span>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-5">
                      {[
                        { label: "Code", value: record.code_score },
                        { label: "Tasks", value: record.task_score },
                        { label: "Docs", value: record.documentation_score },
                        { label: "Collaboration", value: record.collaboration_score },
                        { label: "Responsibilities", value: record.responsibility_score },
                      ].map((category) => (
                        <div key={category.label} className="rounded-xl border border-border p-2">
                          <p className="text-xs text-muted-foreground">{category.label}</p>
                          <p className="text-sm font-medium">{category.value.toFixed(1)}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {record.explanation} · Computed {formatDateTime(record.computed_at)}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
