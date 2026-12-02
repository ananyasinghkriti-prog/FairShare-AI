import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "@/components/icons";
import { canManage, roleLabels } from "@/lib/labels";
import { projectsApi } from "@/lib/api";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";

export function TeamPage() {
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const memberQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["members", project.id],
      queryFn: () => projectsApi.members(project.id),
    })),
  });

  const isLoading = projectsQuery.isLoading || memberQueries.some((query) => query.isLoading);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">My team</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          People across your projects, with the role and responsibilities recorded for each membership.
        </p>
      </div>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Your team appears here once you join or create a project." />
      )}

      {projects.map((project, index) => {
        const members = memberQueries[index]?.data ?? [];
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

            {canManage(project.my_role) && (
              <p className="mb-3 text-xs text-muted-foreground">
                You manage this project. Membership and roles are edited inside the project.
              </p>
            )}

            {members.length === 0 ? (
              <EmptyState title="No members listed" hint="Members appear here once the project has a team." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {members.map((member) => (
                  <Card key={member.id}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {member.profile?.full_name ?? member.profile_id}
                        </p>
                        {member.profile?.email && (
                          <p className="truncate text-xs text-muted-foreground">{member.profile.email}</p>
                        )}
                      </div>
                      <Badge tone={member.is_active ? "success" : "neutral"}>
                        {member.is_active ? "active" : "inactive"}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone="info">{roleLabels[member.role]}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {member.responsibilities || "No responsibilities recorded."}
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
