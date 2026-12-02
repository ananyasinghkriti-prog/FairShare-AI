import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, MessageSquareWarning } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Field, Loading, SectionTitle, Select, SubmitButton, Textarea } from "@/components/ui/primitives";
import { projectsApi, reportsApi } from "@/lib/api";
import { formatDate, formatDateTime, humanize } from "@/lib/labels";
import type { Member } from "@/lib/types";

type Props = {
  projectId: string;
  canManage: boolean;
  canReview: boolean;
  members: Member[];
};

export function ReportsTab({ projectId, canManage, canReview, members }: Props) {
  const queryClient = useQueryClient();
  const [reportType, setReportType] = useState("team");
  const [subject, setSubject] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewSubject, setReviewSubject] = useState("");
  const [requestsClarification, setRequestsClarification] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  const reportsQuery = useQuery({
    queryKey: ["reports", projectId],
    queryFn: () => reportsApi.list(projectId),
  });
  const reviewsQuery = useQuery({
    queryKey: ["faculty-reviews", projectId],
    queryFn: () => projectsApi.facultyReviews(projectId),
  });

  const createReport = useMutation({
    mutationFn: () =>
      reportsApi.create(projectId, {
        report_type: reportType,
        subject_profile_id: reportType === "student" ? subject || undefined : undefined,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["reports", projectId] }),
  });

  const addReview = useMutation({
    mutationFn: () =>
      projectsApi.addFacultyReview(projectId, {
        body: reviewBody.trim(),
        subject_profile_id: reviewSubject || undefined,
        requests_clarification: requestsClarification,
      }),
    onSuccess: () => {
      setReviewBody("");
      setReviewSubject("");
      setRequestsClarification(false);
      void queryClient.invalidateQueries({ queryKey: ["faculty-reviews", projectId] });
    },
  });

  async function handleDownload(reportId: string) {
    setDownloading(reportId);
    try {
      const blob = await reportsApi.download(reportId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `chainedlens-report-${reportId}.pdf`;   
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(null);
    }
  }

  const memberName = (profileId: string | null) =>
    profileId ? members.find((member) => member.profile_id === profileId)?.profile?.full_name ?? profileId : "Whole team";

  return (
    <div className="space-y-8">
      <div>
        <SectionTitle>Generated reports</SectionTitle>
        <p className="mb-4 text-sm text-muted-foreground">
          Reports summarise contribution evidence for the team or an individual student. Every report carries a
          disclaimer stating it is an aid, not a verdict.
        </p>

        {canManage && (
          <Card className="mb-4">
            <form
              className="grid gap-4 sm:grid-cols-3 sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                createReport.mutate();
              }}
            >
              <Field label="Report type">
                <Select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                  <option value="team">Team report</option>
                  <option value="student">Individual student</option>
                </Select>
              </Field>
              {reportType === "student" && (
                <Field label="Student">
                  <Select value={subject} onChange={(e) => setSubject(e.target.value)} required>
                    <option value="">Select a member</option>
                    {members.map((member) => (
                      <option key={member.profile_id} value={member.profile_id}>
                        {member.profile?.full_name ?? member.profile_id}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <SubmitButton type="submit" pending={createReport.isPending}>
                Generate PDF
              </SubmitButton>
            </form>
            {createReport.error && (
              <p className="mt-3 text-sm text-danger">{(createReport.error as Error).message}</p>
            )}
          </Card>
        )}

        {reportsQuery.isLoading && <Loading />}
        {reportsQuery.data?.length === 0 && !reportsQuery.isLoading && (
          <EmptyState
            title="No reports yet"
            hint={canManage ? "Generate the first report above." : "A project manager can generate reports."}
          />
        )}

        <div className="space-y-2">
          {reportsQuery.data?.map((report) => (
            <Card key={report.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-4 w-4 text-accent" />
                <div>
                  <p className="text-sm font-medium capitalize">{humanize(report.report_type)} report</p>
                  <p className="text-xs text-muted-foreground">
                    {memberName(report.subject_profile_id)} · generated {formatDate(report.created_at)}
                  </p>
                  {report.faculty_reviewed && (
                    <Badge tone="success">faculty reviewed</Badge>
                  )}
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDownload(report.id)}
                disabled={downloading === report.id}
              >
                <Download className="h-4 w-4" /> Download
              </Button>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Faculty feedback</SectionTitle>

        {canReview && (
          <Card className="mb-4">
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                addReview.mutate();
              }}
            >
              <Field label="About (optional)">
                <Select value={reviewSubject} onChange={(e) => setReviewSubject(e.target.value)}>
                  <option value="">Whole team</option>
                  {members.map((member) => (
                    <option key={member.profile_id} value={member.profile_id}>
                      {member.profile?.full_name ?? member.profile_id}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Feedback">
                <Textarea value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} required />
              </Field>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={requestsClarification}
                  onChange={(e) => setRequestsClarification(e.target.checked)}
                />
                Request clarification
              </label>
              <SubmitButton type="submit" pending={addReview.isPending}>
                Add feedback
              </SubmitButton>
              {addReview.error && <p className="text-sm text-danger">{(addReview.error as Error).message}</p>}
            </form>
          </Card>
        )}

        {reviewsQuery.isLoading && <Loading />}
        {reviewsQuery.data?.length === 0 && !reviewsQuery.isLoading && (
          <EmptyState title="No faculty feedback yet" hint="The assigned supervisor can annotate this project." />
        )}

        <div className="space-y-2">
          {reviewsQuery.data?.map((review) => (
            <Card key={review.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm">{review.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {review.kind} · about {memberName(review.subject_profile_id)} · {formatDateTime(review.created_at)}
                  </p>
                </div>
                {review.requests_clarification && (
                  <Badge tone="warning">
                    <MessageSquareWarning className="mr-1 h-3 w-3" /> clarification
                  </Badge>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
