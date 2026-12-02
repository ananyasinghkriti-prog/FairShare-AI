import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight } from "@/components/icons";
import { Badge, Card, EmptyState, Field, Loading, SectionTitle, SubmitButton, Textarea } from "@/components/ui/primitives";
import { facultyApi, projectsApi } from "@/lib/api";
import { formatDateTime } from "@/lib/labels";

function ReviewForm({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [requestsClarification, setRequestsClarification] = useState(false);

  const addReview = useMutation({
    mutationFn: () =>
      projectsApi.addFacultyReview(projectId, {
        body: body.trim(),
        requests_clarification: requestsClarification,
      }),
    onSuccess: () => {
      setBody("");
      setRequestsClarification(false);
      void queryClient.invalidateQueries({ queryKey: ["faculty-reviews", projectId] });
    },
  });

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        addReview.mutate();
      }}
    >
      <Field label="Feedback">
        <Textarea value={body} onChange={(event) => setBody(event.target.value)} required placeholder="Comment on this project's progress and evidence" />
      </Field>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={requestsClarification}
          onChange={(event) => setRequestsClarification(event.target.checked)}
        />
        Request clarification
      </label>
      <div className="flex items-center gap-3">
        <SubmitButton type="submit" pending={addReview.isPending}>
          Add feedback
        </SubmitButton>
        {addReview.error && <span className="text-sm text-danger">{(addReview.error as Error).message}</span>}
      </div>
    </form>
  );
}

export function FacultyReviewsPage() {
  const projectsQuery = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const reviewQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["faculty-reviews", project.id],
      queryFn: () => projectsApi.facultyReviews(project.id),
    })),
  });

  const isLoading = projectsQuery.isLoading || reviewQueries.some((query) => query.isLoading);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Project reviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Feedback you leave on supervised projects. Reviews are stored against each project and visible to its members.
        </p>
      </div>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState
          title="No supervised projects"
          hint="Reviews appear here once projects are assigned to your faculty account."
        />
      )}

      {projects.map((project, index) => {
        const reviews = reviewQueries[index]?.data ?? [];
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
              <ReviewForm projectId={project.id} />
            </Card>

            {!reviewQueries[index]?.isLoading && reviews.length === 0 && (
              <EmptyState title="No feedback yet" hint="Your first review for this project will appear here." />
            )}

            <div className="space-y-2">
              {reviews.map((review) => (
                <Card key={review.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm">{review.body}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {review.subject_profile_id ? `Subject: ${review.subject_profile_id} · ` : ""}
                        {formatDateTime(review.created_at)}
                      </p>
                    </div>
                    {review.requests_clarification && <Badge tone="warning">clarification</Badge>}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
