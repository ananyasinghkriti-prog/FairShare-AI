import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Card, EmptyState, Input, Loading, SectionTitle } from "@/components/ui/primitives";
import { facultyApi, projectsApi } from "@/lib/api";
import { roleLabels } from "@/lib/labels";

type StudentRow = {
  profileId: string;
  name: string;
  email: string;
  roles: string[];
  projects: string[];
};

export function FacultyStudentsPage() {
  const [search, setSearch] = useState("");
  const projectsQuery = useQuery({ queryKey: ["faculty", "projects"], queryFn: facultyApi.projects });
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const memberQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["members", project.id],
      queryFn: () => projectsApi.members(project.id),
    })),
  });

  const students = useMemo(() => {
    const map = new Map<string, StudentRow>();
    memberQueries.forEach((query, index) => {
      const projectName = projects[index]?.name ?? "Project";
      (query.data ?? []).forEach((member) => {
        if (member.role === "faculty_supervisor") return;
        const existing = map.get(member.profile_id) ?? {
          profileId: member.profile_id,
          name: member.profile?.full_name ?? member.profile_id,
          email: member.profile?.email ?? "-",
          roles: [],
          projects: [],
        };
        const role = roleLabels[member.role];
        if (!existing.roles.includes(role)) existing.roles.push(role);
        if (!existing.projects.includes(projectName)) existing.projects.push(projectName);
        map.set(member.profile_id, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [memberQueries, projects]);

  const filtered = students.filter((student) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return student.name.toLowerCase().includes(term) || student.email.toLowerCase().includes(term);
  });

  const isLoading = projectsQuery.isLoading || memberQueries.some((query) => query.isLoading);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Students</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Students participating across your supervised projects. Faculty supervisors are not listed.
        </p>
      </div>

      <Card>
        <SectionTitle
          action={
            <div className="w-full max-w-xs">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or email"
              />
            </div>
          }
        >
          Participating students
        </SectionTitle>

        {isLoading && <Loading />}
        {!isLoading && students.length === 0 && (
          <EmptyState title="No students yet" hint="Students appear here once projects with members are supervised by you." />
        )}
        {!isLoading && students.length > 0 && filtered.length === 0 && (
          <EmptyState title="No students match your search" />
        )}

        {filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium">Projects</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <tr key={student.profileId} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 font-medium">{student.name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{student.email}</td>
                    <td className="px-3 py-2 text-muted-foreground">{student.roles.join(", ")}</td>
                    <td className="px-3 py-2 text-muted-foreground">{student.projects.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
