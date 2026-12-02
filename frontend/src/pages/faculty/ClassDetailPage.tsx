import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, Users } from "@/components/icons";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { facultyApi, projectsApi } from "@/lib/api";
import { projectStatusTone, roleLabels } from "@/lib/labels";

function classKey(subject: string | null): string {
  return subject && subject.trim() ? subject.trim() : "Unassigned subject";
}

export function ClassDetailPage() {
  const { classId } = useParams<{ classId: string }>();
  const subject = classId ? decodeURIComponent(classId) : "";

  const projectsQuery = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });

  const projects = useMemo(
    () => (projectsQuery.data ?? []).filter((project) => classKey(project.subject) === subject),
    [projectsQuery.data, subject],
  );

  const memberQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["members", project.id],
      queryFn: () => projectsApi.members(project.id),
    })),
  });

  return (
    <div className="space-y-6">
      <div>
        <Link to="/faculty/classes" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to classes
        </Link>
        <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight">
          {subject || "Class"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Supervised projects that share this subject, with the students participating in each.
        </p>
      </div>

      {projectsQuery.isLoading && <Loading />}
      {projectsQuery.error && <p className="text-sm text-danger">{(projectsQuery.error as Error).message}</p>}
      {!projectsQuery.isLoading && projects.length === 0 && (
        <EmptyState
          title="Class not found"
          hint="No supervised project matches this class. It may have been reassigned or archived."
        />
      )}

      {projects.map((project, index) => {
        const students = (memberQueries[index]?.data ?? []).filter((member) => member.role !== "faculty_supervisor");
        return (
          <Card key={project.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{project.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {project.description || project.subject || "No description provided."}
                </p>
              </div>
              <Badge tone={projectStatusTone[project.status]}>{project.status}</Badge>
            </div>

            <div className="mt-4 border-t border-border pt-4">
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
                Students
              </SectionTitle>
              {memberQueries[index]?.isLoading && <Loading />}
              {!memberQueries[index]?.isLoading && students.length === 0 && (
                <p className="text-sm text-muted-foreground">No students recorded on this project yet.</p>
              )}
              <ul className="space-y-2">
                {students.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{member.profile?.full_name ?? member.profile_id}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">{roleLabels[member.role]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
