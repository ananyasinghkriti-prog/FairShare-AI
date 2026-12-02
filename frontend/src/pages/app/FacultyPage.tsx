import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "@/components/icons";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { facultyApi } from "@/lib/api";
import { projectStatusTone, roleLabels } from "@/lib/labels";

export function FacultyPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["faculty", "projects"],
    queryFn: facultyApi.projects,
  });

  return (
    <div>
      <SectionTitle>Supervised projects</SectionTitle>
      <p className="mb-6 text-sm text-muted-foreground">
        Projects where you are the assigned faculty supervisor. Open a project to review contribution evidence and leave
        feedback.
      </p>

      {isLoading && <Loading />}
      {error && <p className="text-sm text-danger">{error instanceof Error ? error.message : "Failed to load."}</p>}
      {data && data.length === 0 && (
        <EmptyState
          title="No supervised projects"
          hint="An administrator or project owner must assign you as the faculty supervisor."
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {data?.map((project) => (
          <Link key={project.id} to={`/app/projects/${project.id}`}>
            <Card className="h-full transition hover:border-accent/60">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-accent" />
                  <p className="font-medium">{project.name}</p>
                </div>
                <Badge tone={projectStatusTone[project.status]}>{project.status}</Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {project.description || project.subject || "No description provided."}
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                {project.my_role && <Badge tone="info">{roleLabels[project.my_role]}</Badge>}
                <Badge tone="neutral">{project.visibility}</Badge>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
