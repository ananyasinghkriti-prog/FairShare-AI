import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { invitationsApi } from "@/lib/api";
import { formatDateTime, roleLabels } from "@/lib/labels";

export function InvitationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["invitations", "mine"],
    queryFn: invitationsApi.mine,
  });

  const accept = useMutation({
    mutationFn: (token: string) => invitationsApi.accept(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const reject = useMutation({
    mutationFn: (token: string) => invitationsApi.reject(token),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["invitations"] }),
  });

  return (
    <div>
      <SectionTitle>Invitations</SectionTitle>
      <p className="mb-6 text-sm text-muted-foreground">
        Invitations addressed to your email address. Accepting adds you to the project team.
      </p>

      {isLoading && <Loading />}
      {error && <p className="text-sm text-danger">{error instanceof Error ? error.message : "Failed to load."}</p>}

      {data && data.length === 0 && (
        <EmptyState title="No pending invitations" hint="When a project owner invites you, it will appear here." />
      )}

      <div className="space-y-3">
        {data?.map((invitation) => (
          <Card key={invitation.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Invitation to join as {roleLabels[invitation.role]}</p>
              <p className="mt-1 text-xs text-muted-foreground">Expires {formatDateTime(invitation.expires_at)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="info">{invitation.status}</Badge>
              <Button
                size="sm"
                onClick={() => accept.mutate(invitation.token)}
                disabled={accept.isPending}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => reject.mutate(invitation.token)}
                disabled={reject.isPending}
              >
                Decline
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {(accept.error || reject.error) && (
        <p className="mt-4 text-sm text-danger">
          {((accept.error ?? reject.error) as Error | null)?.message}
        </p>
      )}
    </div>
  );
}
