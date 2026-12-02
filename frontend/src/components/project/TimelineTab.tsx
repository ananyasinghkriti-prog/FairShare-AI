import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, EmptyState, Loading, SectionTitle } from "@/components/ui/primitives";
import { projectsApi } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/labels";

const categories = [
  { value: "", label: "All activity" },
  { value: "project", label: "Project" },
  { value: "member", label: "Members" },
  { value: "invitation", label: "Invitations" },
  { value: "task", label: "Tasks" },
  { value: "milestone", label: "Milestones" },
  { value: "document", label: "Documents" },
  { value: "evidence", label: "Evidence" },
  { value: "contributions", label: "Contributions" },
  { value: "report", label: "Reports" },
  { value: "faculty", label: "Faculty" },
];

export function TimelineTab({ projectId }: { projectId: string }) {
  const [category, setCategory] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["timeline", projectId, category],
    queryFn: () => projectsApi.timeline(projectId, category ? { category } : {}),
  });

  return (
    <div>
      <SectionTitle
        action={
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-xl border border-border bg-background px-2 text-xs"
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        }
      >
        Project timeline
      </SectionTitle>

      {isLoading && <Loading />}
      {data?.length === 0 && <EmptyState title="No activity yet" hint="Actions across the project will appear here." />}

      <div className="relative space-y-3 border-l border-border pl-5">
        {data?.map((event) => (
          <div key={event.id} className="relative">
            <span className="absolute -left-[26px] top-2 h-2.5 w-2.5 rounded-full bg-accent" />
            <Card className="py-3">
              <p className="text-sm font-medium">{event.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {humanize(event.event_type)} · {formatDateTime(event.occurred_at)}
              </p>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
