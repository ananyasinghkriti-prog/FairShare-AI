import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, FileText, FolderKanban, GraduationCap, Users } from "@/components/icons";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { facultyApi, projectsApi, reportsApi } from "@/lib/api";
import { formatDateTime, projectStatusTone, roleLabels } from "@/lib/labels";

export function FacultyDashboardPage() {
  const projectsQuery = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const memberQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["members", project.id],
      queryFn: () => projectsApi.members(project.id),
    })),
  });

  const reportQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["reports", project.id],
      queryFn: () => reportsApi.list(project.id),
    })),
  });

  const reviewQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["faculty-reviews", project.id],
      queryFn: () => projectsApi.facultyReviews(project.id),
    })),
  });

  const studentCount = useMemo(() => {
    const ids = new Set<string>();
    memberQueries.forEach((query) => {
      (query.data ?? []).forEach((member) => {
        if (member.role !== "faculty_supervisor") ids.add(member.profile_id);
      });
    });
    return ids.size;
  }, [memberQueries]);

  const reportCount = useMemo(
    () => reportQueries.reduce((total, query) => total + (query.data?.length ?? 0), 0),
    [reportQueries],
  );

  const recentReviews = useMemo(() => {
    const rows = reviewQueries.flatMap((query, index) =>
      (query.data ?? []).map((review) => ({
        review,
        projectName: projects[index]?.name ?? "Project",
      })),
    );
    return rows
      .sort((a, b) => new Date(b.review.created_at).getTime() - new Date(a.review.created_at).getTime())
      .slice(0, 5);
  }, [reviewQueries, projects]);

  const activeCount = projects.filter((project) => project.status === "active").length;

  const stats = [
    { label: "Supervised projects", value: projects.length, icon: GraduationCap },
    { label: "Active projects", value: activeCount, icon: FolderKanban },
    { label: "Students", value: studentCount, icon: Users },
    { label: "Reports generated", value: reportCount, icon: FileText },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Faculty dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Supervised projects, participating students and your recent feedback in one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <stat.icon className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-3 font-display text-2xl font-semibold">{stat.value}</p>
          </Card>
        ))}
      </div>

      <div>
        <SectionTitle
          action={
            <Link to="/faculty/projects" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
              All projects <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          Supervised projects
        </SectionTitle>

        {projectsQuery.isLoading && <Loading />}
        {projectsQuery.error && (
          <p className="text-sm text-danger">{(projectsQuery.error as Error).message}</p>
        )}
        {!projectsQuery.isLoading && projects.length === 0 && (
          <EmptyState
            title="No supervised projects"
            hint="Projects appear here once they are assigned to your faculty account. An administrator or project owner sets the faculty supervisor."
          />
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Link key={project.id} to={`/app/projects/${project.id}`}>
              <Card className="h-full transition hover:border-accent/60">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{project.name}</p>
                  <Badge tone={projectStatusTone[project.status]}>{project.status}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                  {project.subject || project.description || "No subject recorded."}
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

      <div>
        <SectionTitle
          action={
            <Link to="/faculty/reviews" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
              All reviews <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          Recent feedback
        </SectionTitle>

        {projects.length === 0 ? (
          <EmptyState title="No feedback yet" hint="Feedback you leave on supervised projects appears here." />
        ) : recentReviews.length === 0 ? (
          <EmptyState title="No feedback yet" hint="Add a review from the Project reviews page to get started." />
        ) : (
          <div className="space-y-2">
            {recentReviews.map(({ review, projectName }) => (
              <Card key={review.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm">{review.body}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {projectName} · {formatDateTime(review.created_at)}
                    </p>
                  </div>
                  {review.requests_clarification && <Badge tone="warning">clarification</Badge>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
