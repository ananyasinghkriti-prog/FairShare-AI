import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ExternalLink } from "@/components/icons";
import { collabApi, projectsApi } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/labels";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

export function EvidencePage() {
  const [source, setSource] = useState("");
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const evidenceQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["evidence", project.id],
      queryFn: () => collabApi.evidence(project.id),
    })),
  });

  const items = useMemo(
    () =>
      evidenceQueries.flatMap((query, index) =>
        (query.data ?? []).map((evidence) => ({
          evidence,
          projectId: projects[index]?.id ?? evidence.project_id,
          projectName: projects[index]?.name ?? "Project",
        })),
      ),
    [evidenceQueries, projects],
  );

  const sources = useMemo(
    () => Array.from(new Set(items.map((item) => item.evidence.source))).sort(),
    [items],
  );

  const filtered = source ? items.filter((item) => item.evidence.source === source) : items;

  const isLoading = projectsQuery.isLoading || evidenceQueries.some((query) => query.isLoading);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Evidence</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Proof attached to work across your projects. Source, verification state and origin are shown as recorded.
        </p>
      </div>

      <SectionTitle
        action={
          sources.length > 0 ? (
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="h-8 rounded-xl border border-border bg-background px-2 text-xs"
            >
              <option value="">All sources</option>
              {sources.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          ) : undefined
        }
      >
        All projects
      </SectionTitle>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Evidence appears here once you join or create a project." />
      )}

      {!isLoading && projects.length > 0 && items.length === 0 && (
        <EmptyState
          title="No evidence recorded yet"
          hint="Evidence added in a project's Evidence tab appears here."
        />
      )}

      {filtered.length > 0 && (
        <div className="space-y-2">
          {filtered.map(({ evidence, projectId, projectName }) => (
            <Card key={evidence.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{evidence.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {humanize(evidence.source)} ·{" "}
                    <Link to={`/app/projects/${projectId}`} className="text-accent hover:underline">
                      {projectName}
                    </Link>{" "}
                    · {formatDateTime(evidence.created_at)}
                  </p>
                </div>
                <Badge tone={evidence.verified ? "success" : "warning"}>
                  {evidence.verified ? "Verified" : "Unverified"}
                </Badge>
              </div>
              {evidence.notes && <p className="mt-2 text-sm text-muted-foreground">{evidence.notes}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {evidence.url && (
                  <a
                    href={evidence.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    Open source <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <Link
                  to={`/app/projects/${projectId}`}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  View project <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
