import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Card, EmptyState, Input, Loading, SectionTitle, Select } from "@/components/ui/primitives";
import { useAuth } from "@/contexts/AuthContext";
import { adminApi } from "@/lib/api";
import { formatDateTime, userRoleLabels } from "@/lib/labels";
import type { UserRole } from "@/lib/types";

const roles: UserRole[] = ["student", "faculty", "administrator"];

export function AdminPage() {
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const [search, setSearch] = useState("");

  const overviewQuery = useQuery({ queryKey: ["admin", "overview"], queryFn: adminApi.overview });
  const usersQuery = useQuery({ queryKey: ["admin", "users"], queryFn: () => adminApi.users() });
  const logsQuery = useQuery({ queryKey: ["admin", "audit-logs"], queryFn: adminApi.auditLogs });

  const setRole = useMutation({
    mutationFn: ({ profileId, role }: { profileId: string; role: UserRole }) => adminApi.setRole(profileId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
  });

  const overview = overviewQuery.data;
  const stats = overview
    ? [
        { label: "Users", value: overview.users },
        { label: "Students", value: overview.students },
        { label: "Faculty", value: overview.faculty },
        { label: "Administrators", value: overview.administrators },
        { label: "Projects", value: overview.projects },
        { label: "Active projects", value: overview.active_projects },
        { label: "Tasks", value: overview.tasks },
        { label: "Repositories", value: overview.github_repositories },
      ]
    : [];

  const filteredUsers = (usersQuery.data ?? []).filter((user) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return user.full_name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term);
  });

  return (
    <div className="space-y-8">
      <div>
        <SectionTitle>Platform overview</SectionTitle>
        {overviewQuery.isLoading && <Loading />}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <p className="mt-3 text-2xl font-semibold">{stat.value}</p>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle
          action={
            <div className="w-56">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users…" />
            </div>
          }
        >
          Users
        </SectionTitle>
        <p className="mb-4 text-xs text-muted-foreground">
          Administrator access can only be granted by an existing administrator. You cannot remove your own admin role.
        </p>

        {usersQuery.isLoading && <Loading />}
        {usersQuery.error && (
          <p className="text-sm text-danger">{(usersQuery.error as Error).message}</p>
        )}

        <div className="space-y-2">
          {filteredUsers.map((user) => {
            const isSelf = user.id === profile?.id;
            return (
              <Card key={user.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">{user.full_name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!user.is_active && <Badge tone="danger">inactive</Badge>}
                  {isSelf ? (
                    <Badge tone="info">{userRoleLabels[user.role]} (you)</Badge>
                  ) : (
                    <Select
                      value={user.role}
                      disabled={setRole.isPending}
                      onChange={(e) => setRole.mutate({ profileId: user.id, role: e.target.value as UserRole })}
                      className="h-8 w-40 text-xs"
                      aria-label={`Change role for ${user.full_name}`}
                    >
                      {roles.map((role) => (
                        <option key={role} value={role}>
                          {userRoleLabels[role]}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
              </Card>
            );
          })}
          {filteredUsers.length === 0 && !usersQuery.isLoading && <EmptyState title="No users match your search" />}
        </div>
        {setRole.error && <p className="mt-3 text-sm text-danger">{(setRole.error as Error).message}</p>}
      </div>

      <div>
        <SectionTitle>Audit log</SectionTitle>
        {logsQuery.isLoading && <Loading />}
        {logsQuery.data?.length === 0 && <EmptyState title="No audit entries yet" />}
        <div className="space-y-2">
          {logsQuery.data?.map((entry) => (
            <Card key={entry.id} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{entry.action}</p>
                <span className="text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {entry.entity_type}
                {entry.entity_id ? ` · ${entry.entity_id}` : ""}
                {entry.details ? ` · ${entry.details}` : ""}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
