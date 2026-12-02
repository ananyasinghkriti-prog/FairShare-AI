import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { collabApi } from "@/lib/api";
import { formatDateTime } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function FacultyNotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications", "all"],
    queryFn: () => collabApi.notifications(false),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({ mutationFn: (id: string) => collabApi.markRead(id), onSuccess: invalidate });
  const markAll = useMutation({ mutationFn: () => collabApi.markAllRead(), onSuccess: invalidate });

  const unread = data?.filter((item) => !item.is_read).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">Updates from your supervised projects.</p>
      </div>

      <div>
        <SectionTitle
          action={
            <Button variant="outline" size="sm" onClick={() => markAll.mutate()} disabled={unread === 0 || markAll.isPending}>
              Mark all read
            </Button>
          }
        >
          All notifications
        </SectionTitle>

        {isLoading && <Loading />}
        {data && data.length === 0 && <EmptyState title="No notifications yet" />}

        <div className="space-y-3">
          {data?.map((item) => (
            <Card key={item.id} className={cn("flex items-start justify-between gap-4", !item.is_read && "border-accent/50")}>
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">{formatDateTime(item.created_at)}</p>
                {item.link && (
                  <Link
                    to={item.link.replace(/^\/projects/, "/app/projects")}
                    className="mt-2 inline-block text-xs text-accent hover:underline"
                  >
                    View
                  </Link>
                )}
              </div>
              {!item.is_read && (
                <Button variant="ghost" size="sm" onClick={() => markRead.mutate(item.id)} disabled={markRead.isPending}>
                  Mark read
                </Button>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
