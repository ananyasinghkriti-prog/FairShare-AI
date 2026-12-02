import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GitBranch, ShieldCheck, Sparkle } from "@/components/icons";
import { apiGet, projectsApi, type HealthResponse } from "@/lib/api";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

export function IntegrationsPage() {
  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: () => apiGet<HealthResponse>("/api/v1/health"),
  });

  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const firstProject = projects[0];
  const repoLink = firstProject ? `/app/projects/${firstProject.id}` : "/app/projects";

  const health = healthQuery.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Server-reported configuration status. This page reports what is configured and never invents a connection.
        </p>
      </div>

      {healthQuery.isLoading && <Loading />}

      {healthQuery.isError && (
        <EmptyState
          title="API unreachable"
          hint="The health endpoint could not be reached, so integration status cannot be shown."
        />
      )}

      {health && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-accent" />
                  <p className="font-medium">GitHub repository sync</p>
                </div>
                <Badge tone={health.github_configured ? "success" : "warning"}>
                  {health.github_configured ? "Configured" : "Not configured"}
                </Badge>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Repository sync requires OAuth credentials configured on the server. When credentials are absent, no
                connection is created and none is shown here.
              </p>
              <Link to={repoLink} className="mt-3 inline-flex text-xs text-accent hover:underline">
                Open a project to configure its repository sync
              </Link>
            </Card>

            <Card>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <p className="font-medium">Supabase</p>
                </div>
                <Badge tone={health.supabase_configured ? "success" : "warning"}>
                  {health.supabase_configured ? "Configured" : "Not configured"}
                </Badge>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Supabase backs authentication and storage. Its status reflects the server environment only.
              </p>
            </Card>
          </div>

          <div>
            <SectionTitle>Service status</SectionTitle>
            <Card className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Application</span>
                <span>{health.app}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Environment</span>
                <Badge tone="info">{health.environment}</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Database</span>
                <span className="capitalize">{health.database}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Overall status</span>
                <Badge tone={health.status === "ok" ? "success" : "warning"}>{health.status}</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Sparkle className="h-4 w-4" /> Tables reported
                </span>
                <span>{health.tables.length}</span>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
