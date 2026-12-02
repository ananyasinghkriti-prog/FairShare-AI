import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RefreshCw } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Field, Loading, SectionTitle, SubmitButton } from "@/components/ui/primitives";
import { contributionsApi } from "@/lib/api";
import { confidenceLabels, confidenceTone, formatDateTime } from "@/lib/labels";
import type { ContributionWeights } from "@/lib/types";

const weightKeys: (keyof Omit<ContributionWeights, "project_id">)[] = [
  "code",
  "tasks",
  "documentation",
  "collaboration",
  "responsibilities",
];

const bars = [
  "hsl(var(--accent))",
  "hsl(var(--accent) / 0.74)",
  "hsl(var(--accent) / 0.54)",
  "hsl(var(--accent) / 0.36)",
  "hsl(var(--accent) / 0.22)",
];

export function ContributionsTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Record<string, number> | null>(null);

  const contributionsQuery = useQuery({
    queryKey: ["contributions", projectId],
    queryFn: () => contributionsApi.list(projectId),
  });

  const weightsQuery = useQuery({
    queryKey: ["weights", projectId],
    queryFn: () => contributionsApi.weights(projectId),
  });

  useEffect(() => {
    if (weightsQuery.data) {
      const { project_id: _ignored, ...rest } = weightsQuery.data;
      void _ignored;
      setDraft(rest);
    }
  }, [weightsQuery.data]);

  const compute = useMutation({
    mutationFn: () => contributionsApi.compute(projectId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["contributions", projectId] }),
  });

  const saveWeights = useMutation({
    mutationFn: () =>
      contributionsApi.setWeights(projectId, draft as Omit<ContributionWeights, "project_id">),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["weights", projectId] }),
  });

  const records = contributionsQuery.data ?? [];
  const chartData = records.map((record) => ({
    name: record.profile_name ?? record.profile_id,
    score: record.overall_score,
  }));

  const weightSum = draft ? weightKeys.reduce((total, key) => total + (draft[key] ?? 0), 0) : 0;

  return (
    <div className="space-y-8">
      <div>
        <SectionTitle
          action={
            canManage ? (
              <Button size="sm" onClick={() => compute.mutate()} disabled={compute.isPending}>
                <RefreshCw className="h-4 w-4" /> Recompute
              </Button>
            ) : undefined
          }
        >
          Contribution scores
        </SectionTitle>
        <p className="mb-4 text-sm text-muted-foreground">
          Quality-weighted indicators from stored evidence. Missing evidence is labelled and never treated as a penalty.
        </p>

        {contributionsQuery.isLoading && <Loading />}
        {records.length === 0 && !contributionsQuery.isLoading && (
          <EmptyState
            title="No contributions computed yet"
            hint={canManage ? "Run Recompute to generate the first snapshot." : "A manager can compute scores."}
          />
        )}

        {chartData.length > 0 && (
          <Card className="mb-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  />
                  <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={entry.name} fill={bars[index % bars.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        <div className="space-y-3">
          {records.map((record) => {
            const categories = [
              { label: "Code", value: record.code_score },
              { label: "Tasks", value: record.task_score },
              { label: "Docs", value: record.documentation_score },
              { label: "Collaboration", value: record.collaboration_score },
              { label: "Responsibilities", value: record.responsibility_score },
            ];
            const missing = record.missing_evidence ? (JSON.parse(record.missing_evidence) as string[]) : [];
            return (
              <Card key={record.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{record.profile_name ?? record.profile_id}</p>
                  <div className="flex items-center gap-2">
                    <Badge tone={confidenceTone[record.confidence]}>{confidenceLabels[record.confidence]}</Badge>
                    <span className="text-sm font-semibold">{record.overall_score.toFixed(1)}</span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-5">
                  {categories.map((category) => (
                    <div key={category.label} className="rounded-xl border border-border p-2">
                      <p className="text-xs text-muted-foreground">{category.label}</p>
                      <p className="text-sm font-medium">{category.value.toFixed(1)}</p>
                    </div>
                  ))}
                </div>
                {missing.length > 0 && (
                  <div className="mt-3 rounded-xl border border-warning/40 bg-warning/10 p-3">
                    <p className="text-xs font-medium text-warning">Missing evidence (not penalised)</p>
                    <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground">
                      {missing.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="mt-3 text-xs text-muted-foreground">Computed {formatDateTime(record.computed_at)}</p>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <SectionTitle>Scoring weights</SectionTitle>
        <Card className="max-w-2xl">
          {weightsQuery.isLoading && <Loading />}
          {draft && (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveWeights.mutate();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-5">
                {weightKeys.map((key) => (
                  <Field key={key} label={key}>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      max={1}
                      value={draft[key]}
                      disabled={!canManage}
                      onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })}
                      className="h-10 w-full rounded-xl border border-border bg-background px-2 text-sm disabled:opacity-60"
                    />
                  </Field>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className={weightSum === 1 ? "text-sm text-success" : "text-sm text-warning"}>
                  Total weight: {weightSum.toFixed(2)}
                </span>
                {canManage && (
                  <SubmitButton type="submit" pending={saveWeights.isPending} disabled={weightSum !== 1}>
                    Save weights
                  </SubmitButton>
                )}
              </div>
              {saveWeights.error && <p className="text-sm text-danger">{(saveWeights.error as Error).message}</p>}
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
