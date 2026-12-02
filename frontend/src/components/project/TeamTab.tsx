import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, UserPlus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, Field, Input, Loading, SectionTitle, Select, SubmitButton } from "@/components/ui/primitives";
import { projectsApi } from "@/lib/api";
import { assignableProjectRoles, formatDate, roleLabels } from "@/lib/labels";
import type { Member } from "@/lib/types";

export function TeamTab({ projectId, members, canManage }: { projectId: string; members: Member[]; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("developer");

  const invitationsQuery = useQuery({
    queryKey: ["invitations", projectId],
    queryFn: () => projectsApi.invitations(projectId),
    enabled: canManage,
  });

  const invalidateMembers = () => void queryClient.invalidateQueries({ queryKey: ["members", projectId] });

  const invite = useMutation({
    mutationFn: () => projectsApi.invite(projectId, { email: email.trim().toLowerCase(), role }),
    onSuccess: () => {
      setEmail("");
      void queryClient.invalidateQueries({ queryKey: ["invitations", projectId] });
    },
  });

  const updateMember = useMutation({
    mutationFn: ({ memberId, nextRole }: { memberId: string; nextRole: string }) =>
      projectsApi.updateMember(projectId, memberId, { role: nextRole }),
    onSuccess: invalidateMembers,
  });

  const removeMember = useMutation({
    mutationFn: (memberId: string) => projectsApi.removeMember(projectId, memberId),
    onSuccess: invalidateMembers,
  });

  const revoke = useMutation({
    mutationFn: (invitationId: string) => projectsApi.revokeInvitation(projectId, invitationId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["invitations", projectId] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <SectionTitle>Team members</SectionTitle>
        <div className="space-y-2">
          {members.map((member) => (
            <Card key={member.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">{member.profile?.full_name ?? member.profile_id}</p>
                <p className="text-xs text-muted-foreground">{member.profile?.email}</p>
                {member.responsibilities && (
                  <p className="mt-1 text-xs text-muted-foreground">{member.responsibilities}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {canManage && member.role !== "owner" ? (
                  <Select
                    value={member.role}
                    onChange={(e) => updateMember.mutate({ memberId: member.id, nextRole: e.target.value })}
                    className="h-8 w-auto text-xs"
                  >
                    {assignableProjectRoles.map((value) => (
                      <option key={value} value={value}>
                        {roleLabels[value]}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Badge tone="info">{roleLabels[member.role]}</Badge>
                )}
                {canManage && member.role !== "owner" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeMember.mutate(member.id)}
                    disabled={removeMember.isPending}
                    aria-label="Remove member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {canManage && (
        <div>
          <SectionTitle>Invite a teammate</SectionTitle>
          <Card>
            <form
              className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                invite.mutate();
              }}
            >
              <Field label="Email address">
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="teammate@example.edu" />
              </Field>
              <Field label="Role">
                <Select value={role} onChange={(e) => setRole(e.target.value)}>
                  {assignableProjectRoles.map((value) => (
                    <option key={value} value={value}>
                      {roleLabels[value]}
                    </option>
                  ))}
                </Select>
              </Field>
              <SubmitButton type="submit" pending={invite.isPending}>
                <UserPlus className="h-4 w-4" /> Invite
              </SubmitButton>
            </form>
            {invite.error && <p className="mt-3 text-sm text-danger">{(invite.error as Error).message}</p>}
          </Card>

          <div className="mt-4">
            <h4 className="mb-2 text-sm font-semibold">Pending invitations</h4>
            {invitationsQuery.isLoading && <Loading />}
            <div className="space-y-2">
              {invitationsQuery.data?.map((invitation) => (
                <Card key={invitation.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm">{invitation.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {roleLabels[invitation.role]} · expires {formatDate(invitation.expires_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={invitation.status === "pending" ? "warning" : "neutral"}>{invitation.status}</Badge>
                    {invitation.status === "pending" && (
                      <Button size="sm" variant="ghost" onClick={() => revoke.mutate(invitation.id)} disabled={revoke.isPending}>
                        Revoke
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
              {invitationsQuery.data?.length === 0 && (
                <p className="text-sm text-muted-foreground">No pending invitations.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
