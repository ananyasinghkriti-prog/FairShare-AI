import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "@/components/icons";
import { Badge, Card, EmptyState, Loading } from "@/components/ui/primitives";
import { TaskBoard } from "@/components/project/TaskBoard";
import { TeamTab } from "@/components/project/TeamTab";
import { TimelineTab } from "@/components/project/TimelineTab";
import { ContributionsTab } from "@/components/project/ContributionsTab";
import { DocumentsTab } from "@/components/project/DocumentsTab";
import { ReportsTab } from "@/components/project/ReportsTab";
import { useAuth } from "@/contexts/AuthContext";
import { projectsApi } from "@/lib/api";
import { canManage, projectStatusTone, roleLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

const tabs = ["tasks", "team", "timeline", "contributions", "documents", "reports"] as const;
type Tab = (typeof tabs)[number];

export function ProjectDetailPage() {
  const { projectId = "" } = useParams();
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>("tasks");

  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.get(projectId),
    enabled: Boolean(projectId),
  });
  const membersQuery = useQuery({
    queryKey: ["members", projectId],
    queryFn: () => projectsApi.members(projectId),
    enabled: Boolean(projectId),
  });

  if (projectQuery.isLoading || membersQuery.isLoading) {
    return <Loading label="Loading project…" />;
  }

  if (projectQuery.error || !projectQuery.data) {
    return (
      <EmptyState
        title="Project unavailable"
        hint={projectQuery.error instanceof Error ? projectQuery.error.message : "You may not have access to this project."}
      />
    );
  }

  const project = projectQuery.data;
  const members = membersQuery.data ?? [];
  const manageable = canManage(project.my_role);
  const canReview = profile?.role === "administrator" || project.my_role === "faculty_supervisor";

  return (
    <div className="space-y-6">
      <Link to="/app/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <Badge tone={projectStatusTone[project.status]}>{project.status}</Badge>
          {project.my_role && <Badge tone="info">{roleLabels[project.my_role]}</Badge>}
          <Badge tone="neutral">{project.visibility}</Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {project.description || project.subject || "No description provided."}
        </p>
        {project.github_repo_url && (
          <a
            href={project.github_repo_url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sm text-accent hover:underline"
          >
            Repository <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm capitalize transition",
              tab === value
                ? "border-accent font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {value}
          </button>
        ))}
      </div>

      <Card>
        {tab === "tasks" && (
          <TaskBoard
            projectId={projectId}
            members={members}
            canManage={manageable}
            currentUserId={profile?.id ?? ""}
          />
        )}
        {tab === "team" && <TeamTab projectId={projectId} members={members} canManage={manageable} />}
        {tab === "timeline" && <TimelineTab projectId={projectId} />}
        {tab === "contributions" && <ContributionsTab projectId={projectId} canManage={manageable} />}
        {tab === "documents" && <DocumentsTab projectId={projectId} canManage={manageable} />}
        {tab === "reports" && (
          <ReportsTab projectId={projectId} canManage={manageable} canReview={canReview} members={members} />
        )}
      </Card>
    </div>
  );
}
