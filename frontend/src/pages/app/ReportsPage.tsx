import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Badge,
  Card,
  EmptyState,
  Field,
  Loading,
  SectionTitle,
  Select,
  SubmitButton,
} from "@/components/ui/primitives";
import { canManage, formatDate, humanize } from "@/lib/labels";
import { projectsApi, reportsApi } from "@/lib/api";
import type { Member } from "@/lib/types";

function GenerateReportForm({ projectId, members }: { projectId: string; members: Member[] }) {
  const queryClient = useQueryClient();
  const [reportType, setReportType] = useState("team");
  const [subject, setSubject] = useState("");

  const create = useMutation({
    mutationFn: () =>
      reportsApi.create(projectId, {
        report_type: reportType,
        subject_profile_id: reportType === "student" ? subject || undefined : undefined,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["reports", projectId] }),
  });

  return (
    <form
      className="grid gap-3 sm:grid-cols-3 sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate();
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
      <SubmitButton type="submit" pending={create.isPending}>
        Generate
      </SubmitButton>
      {create.error && (
        <p className="text-sm text-danger sm:col-span-3">{(create.error as Error).message}</p>
      )}
    </form>
  );
}

export function ReportsPage() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const reportsQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["reports", project.id],
      queryFn: () => reportsApi.list(project.id),
    })),
  });

  const membersQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["members", project.id],
      queryFn: () => projectsApi.members(project.id),
    })),
  });

  const reportRows = useMemo(
    () =>
      reportsQueries
        .flatMap((query, index) =>
          (query.data ?? []).map((report) => ({
            report,
            projectId: projects[index]?.id ?? report.project_id,
            projectName: projects[index]?.name ?? "Project",
          })),
        )
        .sort((a, b) => new Date(b.report.created_at).getTime() - new Date(a.report.created_at).getTime()),
    [reportsQueries, projects],
  );

  const isLoading = projectsQuery.isLoading || reportsQueries.some((query) => query.isLoading);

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Generated reports across your projects. Each report carries a disclaimer stating it is an aid, not a verdict.
        </p>
      </div>

      {isLoading && <Loading />}

      {!isLoading && projects.length === 0 && (
        <EmptyState title="No projects yet" hint="Reports appear here once you join a project." />
      )}

      {projects.length > 0 && (
        <div>
          <SectionTitle>Generate a report</SectionTitle>
          <div className="space-y-3">
            {projects.map((project, index) => (
              <Card key={project.id}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{project.name}</p>
                  <Badge tone="neutral">{project.status}</Badge>
                </div>
                {canManage(project.my_role) ? (
                  <GenerateReportForm projectId={project.id} members={membersQueries[index]?.data ?? []} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Report generation is available to the project owner and team lead.
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      <div>
        <SectionTitle>Generated reports</SectionTitle>

        {!isLoading && projects.length > 0 && reportRows.length === 0 && (
          <EmptyState title="No reports yet" hint="Generate a report above to see it listed here." />
        )}

        <div className="space-y-2">
          {reportRows.map(({ report, projectId, projectName }) => (
            <Card key={report.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-4 w-4 text-accent" />
                <div>
                  <p className="text-sm font-medium capitalize">{humanize(report.report_type)} report</p>
                  <p className="text-xs text-muted-foreground">
                    <Link to={`/app/projects/${projectId}`} className="text-accent hover:underline">
                      {projectName}
                    </Link>{" "}
                    · generated {formatDate(report.created_at)}
                  </p>
                  {report.faculty_reviewed && <Badge tone="success">faculty reviewed</Badge>}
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
    </div>
  );
}
