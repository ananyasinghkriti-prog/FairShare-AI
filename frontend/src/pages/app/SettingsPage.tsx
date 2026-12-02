import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { profilesApi } from "@/lib/api";
import { userRoleLabels } from "@/lib/labels";
import { Badge, Card, Field, Input, SectionTitle, SubmitButton } from "@/components/ui/primitives";

export function SettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [course, setCourse] = useState(profile?.course ?? "");
  const [enrollment, setEnrollment] = useState(profile?.enrollment_number ?? "");
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: () =>
      profilesApi.update({
        full_name: fullName.trim(),
        course: course.trim() || null,
        enrollment_number: enrollment.trim() || null,
      }),
    onSuccess: async () => {
      setSaved(true);
      await refreshProfile();
    },
  });

  return (
    <div>
      <SectionTitle>Settings</SectionTitle>

      <Card className="max-w-xl space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Email</span>
          <span>{profile?.email}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Account role</span>
          <Badge tone="info">{profile ? userRoleLabels[profile.role] : "-"}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Administrator access can only be granted by an existing administrator.
        </p>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(false);
            save.mutate();
          }}
        >
          <Field label="Full name">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </Field>
          <Field label="Course">
            <Input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="e.g. Computer Science" />
          </Field>
          <Field label="Enrollment number">
            <Input value={enrollment} onChange={(e) => setEnrollment(e.target.value)} placeholder="e.g. 21CS1043" />
          </Field>

          <div className="flex items-center gap-3">
            <SubmitButton type="submit" pending={save.isPending}>
              Save changes
            </SubmitButton>
            {saved && <span className="text-sm text-success">Saved.</span>}
            {save.error && <span className="text-sm text-danger">{(save.error as Error).message}</span>}
          </div>
        </form>
      </Card>
    </div>
  );
}
