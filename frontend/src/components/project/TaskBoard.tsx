import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, ShieldCheck, Trash2, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, Field, Input, Loading, Select, SubmitButton, Textarea } from "@/components/ui/primitives";
import { tasksApi } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  taskPriorityTone,
  taskStatusLabels,
  taskStatusOrder,
  taskStatusTone,
} from "@/lib/labels";
import type { Member, Task, TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  projectId: string;
  members: Member[];
  canManage: boolean;
  currentUserId: string;
};

export function TaskBoard({ projectId, members, canManage, currentUserId }: Props) {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"board" | "list">("board");
  const [selected, setSelected] = useState<Task | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("medium");
  const [complexity, setComplexity] = useState(3);
  const [deadline, setDeadline] = useState("");

  const { data: tasks, isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: () => tasksApi.list(projectId),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const create = useMutation({
    mutationFn: () =>
      tasksApi.create(projectId, {
        title: title.trim(),
        assignee_id: assignee || undefined,
        priority: priority as Task["priority"],
        complexity,
        deadline: deadline || undefined,
      }),
    onSuccess: () => {
      setTitle("");
      setAssignee("");
      setDeadline("");
      setShowForm(false);
      invalidate();
    },
  });

  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => tasksApi.update(id, { status }),
    onSuccess: (updated) => {
      setSelected((current) => (current && current.id === updated.id ? updated : current));
      invalidate();
    },
  });

  const verify = useMutation({ mutationFn: (id: string) => tasksApi.verify(id), onSuccess: invalidate });

  const remove = useMutation({
    mutationFn: (id: string) => tasksApi.remove(id),
    onSuccess: () => {
      setSelected(null);
      invalidate();
    },
  });

  const tasksByStatus = (status: TaskStatus) => (tasks ?? []).filter((task) => task.status === status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border p-0.5">
          {(["board", "list"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={cn(
                "rounded px-3 py-1 text-xs font-medium capitalize",
                view === mode ? "bg-muted text-foreground" : "text-muted-foreground",
              )}
            >
              {mode}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Cancel" : "New task"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <div className="sm:col-span-2">
              <Field label="Title">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} />
              </Field>
            </div>
            <Field label="Assignee">
              <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.profile_id} value={member.profile_id}>
                    {member.profile?.full_name ?? member.profile_id}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {["low", "medium", "high", "critical"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Complexity (1-5)">
              <Input
                type="number"
                min={1}
                max={5}
                value={complexity}
                onChange={(e) => setComplexity(Number(e.target.value))}
              />
            </Field>
            <Field label="Deadline">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
            <div className="sm:col-span-2 flex items-center gap-3">
              <SubmitButton type="submit" pending={create.isPending}>
                Create task
              </SubmitButton>
              {create.error && <span className="text-sm text-danger">{(create.error as Error).message}</span>}
            </div>
          </form>
        </Card>
      )}

      {isLoading && <Loading />}

      {view === "board" ? (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {taskStatusOrder.map((status) => (
            <div key={status} className="rounded-lg border border-border bg-muted/30 p-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-medium">{taskStatusLabels[status]}</span>
                <span className="text-xs text-muted-foreground">{tasksByStatus(status).length}</span>
              </div>
              <div className="space-y-2">
                {tasksByStatus(status).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelected(task)}
                    className="w-full rounded-xl border border-border bg-card p-3 text-left transition hover:border-accent/60"
                  >
                    <p className="text-sm font-medium">{task.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone={taskPriorityTone[task.priority]}>{task.priority}</Badge>
                      {task.verified_at && <Badge tone="success">verified</Badge>}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {task.assignee?.full_name ?? "Unassigned"} · C{task.complexity}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks?.map((task) => (
            <Card key={task.id} className="flex items-center justify-between gap-4 py-3">
              <button type="button" className="flex-1 text-left" onClick={() => setSelected(task)}>
                <p className="text-sm font-medium">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  {task.assignee?.full_name ?? "Unassigned"} · complexity {task.complexity} · due {formatDate(task.deadline)}
                </p>
              </button>
              <div className="flex items-center gap-2">
                {task.comment_count > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageSquare className="h-3.5 w-3.5" /> {task.comment_count}
                  </span>
                )}
                <Badge tone={taskStatusTone[task.status]}>{taskStatusLabels[task.status]}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <TaskDetail
          task={selected}
          canManage={canManage}
          currentUserId={currentUserId}
          onClose={() => setSelected(null)}
          onMove={(status) => move.mutate({ id: selected.id, status })}
          onVerify={() => verify.mutate(selected.id)}
          onDelete={() => remove.mutate(selected.id)}
          pending={move.isPending || verify.isPending || remove.isPending}
        />
      )}
    </div>
  );
}

function TaskDetail({
  task,
  canManage,
  currentUserId,
  onClose,
  onMove,
  onVerify,
  onDelete,
  pending,
}: {
  task: Task;
  canManage: boolean;
  currentUserId: string;
  onClose: () => void;
  onMove: (status: TaskStatus) => void;
  onVerify: () => void;
  onDelete: () => void;
  pending: boolean;
}) {
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");

  const commentsQuery = useQuery({
    queryKey: ["task-comments", task.id],
    queryFn: () => tasksApi.comments(task.id),
  });
  const historyQuery = useQuery({
    queryKey: ["task-history", task.id],
    queryFn: () => tasksApi.history(task.id),
  });

  const addComment = useMutation({
    mutationFn: () => tasksApi.addComment(task.id, comment.trim()),
    onSuccess: () => {
      setComment("");
      void queryClient.invalidateQueries({ queryKey: ["task-comments", task.id] });
      void queryClient.invalidateQueries({ queryKey: ["tasks", task.project_id] });
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative h-full w-full max-w-md overflow-y-auto border-l border-border bg-background p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">{task.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {task.assignee?.full_name ?? "Unassigned"} · complexity {task.complexity}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone={taskStatusTone[task.status]}>{taskStatusLabels[task.status]}</Badge>
          <Badge tone={taskPriorityTone[task.priority]}>{task.priority}</Badge>
          {task.verified_at && <Badge tone="success">verified</Badge>}
        </div>

        {task.description && <p className="mt-4 text-sm text-muted-foreground">{task.description}</p>}

        <div className="mt-4 space-y-2">
          <Field label="Move to status">
            <Select value={task.status} onChange={(e) => onMove(e.target.value as TaskStatus)} disabled={pending}>
              {taskStatusOrder.map((status) => (
                <option key={status} value={status}>
                  {taskStatusLabels[status]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2">
            {canManage && task.status === "completed" && !task.verified_at && (
              <Button size="sm" onClick={onVerify} disabled={pending}>
                <ShieldCheck className="h-4 w-4" /> Verify
              </Button>
            )}
            {canManage && (
              <Button size="sm" variant="danger" onClick={onDelete} disabled={pending}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6">
          <h4 className="text-sm font-semibold">Comments</h4>
          {commentsQuery.isLoading && <Loading label="Loading comments…" />}
          <div className="mt-3 space-y-3">
            {commentsQuery.data?.map((item) => (
              <div key={item.id} className="rounded-xl border border-border p-3">
                <p className="text-xs text-muted-foreground">
                  {item.author?.full_name ?? item.author_id} · {formatDateTime(item.created_at)}
                </p>
                <p className="mt-1 text-sm">{item.body}</p>
              </div>
            ))}
            {commentsQuery.data?.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
          </div>
          <form
            className="mt-3 space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              addComment.mutate();
            }}
          >
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Comment as ${currentUserId === task.assignee_id ? "assignee" : "team member"}`}
              required
            />
            <SubmitButton type="submit" pending={addComment.isPending}>
              Add comment
            </SubmitButton>
          </form>
        </div>

        <div className="mt-6">
          <h4 className="text-sm font-semibold">History</h4>
          <div className="mt-3 space-y-2">
            {historyQuery.data?.map((entry) => (
              <p key={entry.id} className="text-xs text-muted-foreground">
                {formatDateTime(entry.created_at)} · {entry.from_status ?? "-"} → {entry.to_status ?? "-"}
              </p>
            ))}
            {historyQuery.data?.length === 0 && <p className="text-sm text-muted-foreground">No status changes yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
