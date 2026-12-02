import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { LogOut } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Card, Field, Input, SubmitButton } from "@/components/ui/primitives";
import { useAuth } from "@/contexts/AuthContext";
import { profilesApi } from "@/lib/api";
import { userRoleLabels } from "@/lib/labels";

export function FacultySettingsPage() {
  const navigate = useNavigate();
  const { profile, refreshProfile, signOut } = useAuth();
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

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your faculty profile and account session.</p>
      </div>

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
            <Input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
          </Field>
          <Field label="Course">
            <Input value={course} onChange={(event) => setCourse(event.target.value)} placeholder="e.g. Computer Science" />
          </Field>
          <Field label="Enrollment number">
            <Input
              value={enrollment}
              onChange={(event) => setEnrollment(event.target.value)}
              placeholder="e.g. 21CS1043"
            />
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

      <Card className="max-w-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Sign out</p>
            <p className="text-xs text-muted-foreground">End your session on this device.</p>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}
