-- ChainedLens reconciliation - migration 03
-- Enables Row Level Security on every table added in migration 01 and grants
-- read access only to people who already have access to the owning project.
-- Writes stay server-side (the FastAPI backend connects as the database role
-- and is not subject to RLS). No existing policy is modified or dropped.

-- ---------------------------------------------------------------------------
-- Project-scoped tables: read for owner, members and assigned faculty.
-- ---------------------------------------------------------------------------
do $$
declare
    t text;
begin
    foreach t in array array[
        'invitations',
        'project_events',
        'milestones',
        'github_identity_maps',
        'github_commits',
        'github_pull_requests',
        'github_reviews',
        'github_issues',
        'contribution_weights',
        'contribution_records',
        'faculty_reviews',
        'generated_reports',
        'documents',
        'evidence'
    ] loop
        execute format('alter table public.%I enable row level security', t);
        execute format('drop policy if exists %I on public.%I', t || '_project_read', t);
        execute format(
            'create policy %I on public.%I for select to authenticated using (
                 public.is_project_owner(project_id)
                 or public.is_project_member(project_id)
                 or public.is_assigned_faculty(project_id)
             )',
            t || '_project_read', t
        );
    end loop;
end $$;

-- ---------------------------------------------------------------------------
-- task_comments / task_history: access follows the parent task's project.
-- ---------------------------------------------------------------------------
alter table public.task_comments enable row level security;
drop policy if exists task_comments_project_read on public.task_comments;
create policy task_comments_project_read on public.task_comments
    for select to authenticated using (
        exists (
            select 1 from public.tasks t
            where t.id = task_id
              and (
                  public.is_project_owner(t.project_id)
                  or public.is_project_member(t.project_id)
                  or public.is_assigned_faculty(t.project_id)
              )
        )
    );

alter table public.task_history enable row level security;
drop policy if exists task_history_project_read on public.task_history;
create policy task_history_project_read on public.task_history
    for select to authenticated using (
        exists (
            select 1 from public.tasks t
            where t.id = task_id
              and (
                  public.is_project_owner(t.project_id)
                  or public.is_project_member(t.project_id)
                  or public.is_assigned_faculty(t.project_id)
              )
        )
    );

-- ---------------------------------------------------------------------------
-- notifications: a user may only read their own notifications.
-- ---------------------------------------------------------------------------
alter table public.notifications enable row level security;
drop policy if exists notifications_own_read on public.notifications;
create policy notifications_own_read on public.notifications
    for select to authenticated using (recipient_id = auth.uid());

-- ---------------------------------------------------------------------------
-- universities / departments: reference data, readable by signed-in users.
-- ---------------------------------------------------------------------------
alter table public.universities enable row level security;
drop policy if exists universities_read on public.universities;
create policy universities_read on public.universities
    for select to authenticated using (true);

alter table public.departments enable row level security;
drop policy if exists departments_read on public.departments;
create policy departments_read on public.departments
    for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- audit_logs: server-side only. RLS on, no policy, so the browser cannot read
-- or write it at all. The backend service connection bypasses RLS.
-- ---------------------------------------------------------------------------
alter table public.audit_logs enable row level security;
