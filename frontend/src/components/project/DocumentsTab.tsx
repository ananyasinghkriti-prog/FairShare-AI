import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Field, Input, Loading, SectionTitle, Select, SubmitButton, Textarea } from "@/components/ui/primitives";
import { collabApi } from "@/lib/api";
import { formatDate } from "@/lib/labels";

export function DocumentsTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState("supporting");
  const [docPath, setDocPath] = useState("");
  const [docMime, setDocMime] = useState("application/pdf");

  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceSource, setEvidenceSource] = useState("repository");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceNotes, setEvidenceNotes] = useState("");

  const documentsQuery = useQuery({
    queryKey: ["documents", projectId],
    queryFn: () => collabApi.documents(projectId),
  });
  const evidenceQuery = useQuery({
    queryKey: ["evidence", projectId],
    queryFn: () => collabApi.evidence(projectId),
  });

  const addDocument = useMutation({
    mutationFn: () =>
      collabApi.addDocument(projectId, {
        title: docTitle.trim(),
        category: docCategory,
        storage_path: docPath.trim(),
        mime_type: docMime.trim(),
      }),
    onSuccess: () => {
      setDocTitle("");
      setDocPath("");
      void queryClient.invalidateQueries({ queryKey: ["documents", projectId] });
    },
  });

  const addEvidence = useMutation({
    mutationFn: () =>
      collabApi.addEvidence(projectId, {
        source: evidenceSource,
        title: evidenceTitle.trim(),
        url: evidenceUrl.trim() || undefined,
        notes: evidenceNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setEvidenceTitle("");
      setEvidenceUrl("");
      setEvidenceNotes("");
      void queryClient.invalidateQueries({ queryKey: ["evidence", projectId] });
    },
  });

  const verifyEvidence = useMutation({
    mutationFn: (id: string) => collabApi.verifyEvidence(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["evidence", projectId] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <SectionTitle>Documents</SectionTitle>
        <p className="mb-4 text-sm text-muted-foreground">
          Register document metadata here. Binary uploads require Supabase Storage to be configured on the backend.
        </p>

        <Card className="mb-4">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              addDocument.mutate();
            }}
          >
            <Field label="Title">
              <Input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} required minLength={2} />
            </Field>
            <Field label="Category">
              <Select value={docCategory} onChange={(e) => setDocCategory(e.target.value)}>
                {["supporting", "report", "design", "research", "presentation"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Storage path">
              <Input value={docPath} onChange={(e) => setDocPath(e.target.value)} required placeholder="projects/demo/report.pdf" />
            </Field>
            <Field label="MIME type">
              <Input value={docMime} onChange={(e) => setDocMime(e.target.value)} required />
            </Field>
            <div className="sm:col-span-2">
              <SubmitButton type="submit" pending={addDocument.isPending}>
                Add document
              </SubmitButton>
            </div>
          </form>
          {addDocument.error && <p className="mt-3 text-sm text-danger">{(addDocument.error as Error).message}</p>}
        </Card>

        {documentsQuery.isLoading && <Loading />}
        {documentsQuery.data?.length === 0 && <EmptyState title="No documents registered" />}
        <div className="space-y-2">
          {documentsQuery.data?.map((document) => (
            <Card key={document.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{document.title}</p>
                <p className="text-xs text-muted-foreground">
                  {document.storage_path} · {document.mime_type}
                </p>
              </div>
              <Badge tone="neutral">{document.category}</Badge>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Supporting evidence</SectionTitle>
        <Card className="mb-4">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              addEvidence.mutate();
            }}
          >
            <Field label="Title">
              <Input value={evidenceTitle} onChange={(e) => setEvidenceTitle(e.target.value)} required minLength={2} />
            </Field>
            <Field label="Source">
              <Select value={evidenceSource} onChange={(e) => setEvidenceSource(e.target.value)}>
                {["repository", "document", "external", "faculty"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="URL">
              <Input value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="https://…" />
            </Field>
            <Field label="Notes">
              <Textarea value={evidenceNotes} onChange={(e) => setEvidenceNotes(e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <SubmitButton type="submit" pending={addEvidence.isPending}>
                Add evidence
              </SubmitButton>
            </div>
          </form>
          {addEvidence.error && <p className="mt-3 text-sm text-danger">{(addEvidence.error as Error).message}</p>}
        </Card>

        {evidenceQuery.isLoading && <Loading />}
        {evidenceQuery.data?.length === 0 && (
          <EmptyState title="No evidence recorded" hint="Evidence strengthens contribution confidence." />
        )}
        <div className="space-y-2">
          {evidenceQuery.data?.map((evidence) => (
            <Card key={evidence.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{evidence.title}</p>
                <p className="text-xs text-muted-foreground">
                  {evidence.source} · added {formatDate(evidence.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={evidence.verified ? "success" : "warning"}>
                  {evidence.verified ? "verified" : "unverified"}
                </Badge>
                {canManage && !evidence.verified && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => verifyEvidence.mutate(evidence.id)}
                    disabled={verifyEvidence.isPending}
                  >
                    <ShieldCheck className="h-4 w-4" /> Verify
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
