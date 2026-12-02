import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "@/lib/api";
import { projectStatusTone, roleLabels } from "@/lib/labels";
import { Badge, Card, EmptyState, Field, Input, SectionTitle, SubmitButton, Textarea } from "@/components/ui/primitives";

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("private");

  const { data, isLoading } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });

  const create = useMutation({
    mutationFn: () => projectsApi.create({ name: name.trim(), description: description.trim(), visibility }),
    onSuccess: () => {
      setName("");
      setDescription("");
      setShowForm(false);
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  return (
    <div>
      <SectionTitle
        action={
          <button
            type="button"
            onClick={() => setShowForm((value) => !value)}
            className="inline-flex h-8 items-center rounded-lg bg-accent px-3.5 text-xs font-medium text-accent-foreground transition-colors duration-150 ease-smooth hover:bg-accent/90"
          >
            {showForm ? "Cancel" : "New project"}
          </button>
        }
      >
        Projects
      </SectionTitle>

      {showForm && (
        <Card className="mb-6">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <Field label="Project name">
              <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} placeholder="Capstone project" />
            </Field>
            <Field label="Description">
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary of the project" />
            </Field>
            <Field label="Visibility">
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              >
                <option value="private">Private</option>
                <option value="university">University</option>
                <option value="public">Public</option>
              </select>
            </Field>
            <div className="flex items-center gap-3">
              <SubmitButton type="submit" pending={create.isPending}>
                Create project
              </SubmitButton>
              {create.error && <span className="text-sm text-danger">{(create.error as Error).message}</span>}
            </div>
          </form>
        </Card>
      )}

      {isLoading && <EmptyState title="Loading projects…" />}
      {data && data.length === 0 && <EmptyState title="No projects yet" hint="Create your first project above." />}

      <div className="grid gap-4 md:grid-cols-2">
        {data?.map((project) => (
          <Link key={project.id} to={`/app/projects/${project.id}`}>
            <Card className="h-full transition hover:border-accent/60">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{project.name}</p>
                <Badge tone={projectStatusTone[project.status]}>{project.status}</Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {project.description || project.subject || "No description provided."}
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Badge tone="neutral">{project.visibility}</Badge>
                {project.my_role && <Badge tone="info">{roleLabels[project.my_role]}</Badge>}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
