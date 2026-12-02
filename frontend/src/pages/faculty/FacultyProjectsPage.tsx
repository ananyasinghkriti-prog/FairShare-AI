import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "@/components/icons";
import { Badge, Card, EmptyState, Loading } from "@/components/ui/primitives";
import { facultyApi } from "@/lib/api";
import { projectStatusTone, roleLabels } from "@/lib/labels";

export function FacultyProjectsPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Supervised projects</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Projects where you are the assigned faculty supervisor. Open a project to review evidence and leave feedback.
        </p>
      </div>

      {isLoading && <Loading />}
      {error && <p className="text-sm text-danger">{(error as Error).message}</p>}
      {data && data.length === 0 && (
        <EmptyState
          title="No supervised projects"
          hint="Projects appear here once an administrator or project owner assigns you as the faculty supervisor."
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
                {project.subject || project.description || "No subject recorded."}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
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
