import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "@/components/icons";
import { Card, EmptyState, Loading } from "@/components/ui/primitives";
import { facultyApi } from "@/lib/api";

function classKey(subject: string | null): string {
  return subject && subject.trim() ? subject.trim() : "Unassigned subject";
}

export function ClassesPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });
  const projects = data ?? [];

  const classes = useMemo(() => {
    const map = new Map<string, string[]>();
    projects.forEach((project) => {
      const key = classKey(project.subject);
      const list = map.get(key) ?? [];
      list.push(project.name);
      map.set(key, list);
    });
    return Array.from(map.entries()).map(([subject, names]) => ({ subject, names }));
  }, [projects]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Classes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Supervised projects grouped by subject. Classes are derived from each project's subject field.
        </p>
      </div>

      {isLoading && <Loading />}
      {error && <p className="text-sm text-danger">{(error as Error).message}</p>}
      {!isLoading && projects.length === 0 && (
        <EmptyState
          title="No classes yet"
          hint="Classes appear once projects are assigned to your faculty account and carry a subject."
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {classes.map((group) => (
          <Link key={group.subject} to={`/faculty/classes/${encodeURIComponent(group.subject)}`}>
            <Card className="h-full transition hover:border-accent/60">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-accent" />
                  <p className="font-medium">{group.subject}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {group.names.length} {group.names.length === 1 ? "project" : "projects"}
                </span>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {group.names.map((name) => (
                  <li key={name} className="truncate">
                    {name}
                  </li>
                ))}
              </ul>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
