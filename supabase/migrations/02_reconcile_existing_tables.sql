-- ChainedLens reconciliation - migration 02
-- Brings the 11 pre-existing tables in line with the FastAPI backend models.
-- Strategy: additive columns only, plus widening three CHECK constraints and one
-- column type change (tasks.due_date timestamptz -> date). No table is dropped
-- and no column is removed. All tables are empty, so no data is at risk.
--
-- Column names that already exist are intentionally preserved (hybrid model):
--   profiles.account_role      <- backend Profile.role
--   project_members.user_id    <- backend ProjectMember.profile_id
--   tasks.created_by           <- backend Task.created_by_id
--   tasks.due_date             <- backend Task.deadline
--   github_connections.*       <- backend GitHubAccount.*
--   github_repositories.repository_name/url <- backend full_name/html_url
--   reports.generated_by       <- legacy, superseded by generated_reports

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists university_id uuid references public.universities (id) on delete set null;
alter table public.profiles add column if not exists department_id uuid references public.departments (id) on delete set null;
alter table public.profiles add column if not exists course text;
alter table public.profiles add column if not exists enrollment_number text;
alter table public.profiles add column if not exists is_active boolean not null default true;
alter table public.profiles add column if not exists last_seen_at timestamptz;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

update public.profiles p set email = u.email from auth.users u where p.id = u.id and p.email is null;
alter table public.profiles alter column email set not null;
alter table public.profiles alter column full_name set default '';
alter table public.profiles alter column full_name set not null;

create unique index if not exists uq_profiles_email on public.profiles (email);
create index if not exists ix_profiles_enrollment_number on public.profiles (enrollment_number);

-- Allow administrator accounts. Public signup still always writes 'student';
-- the role guard trigger blocks self-service role changes.
alter table public.profiles drop constraint if exists profiles_account_role_check;
alter table public.profiles add constraint profiles_account_role_check
    check (account_role in ('student', 'faculty', 'administrator'));

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
alter table public.projects add column if not exists subject text;
alter table public.projects add column if not exists department_id uuid references public.departments (id) on delete set null;
alter table public.projects add column if not exists faculty_supervisor_id uuid references public.profiles (id) on delete set null;
alter table public.projects add column if not exists start_date date;
alter table public.projects add column if not exists deadline date;
alter table public.projects add column if not exists visibility text not null default 'private';
alter table public.projects add column if not exists status text not null default 'active';
alter table public.projects add column if not exists updated_at timestamptz not null default now();

create index if not exists ix_projects_faculty_supervisor_id on public.projects (faculty_supervisor_id);
create index if not exists ix_projects_status on public.projects (status);

-- ---------------------------------------------------------------------------
-- project_members
-- ---------------------------------------------------------------------------
alter table public.project_members add column if not exists responsibilities text;
alter table public.project_members add column if not exists is_active boolean not null default true;
alter table public.project_members add column if not exists created_at timestamptz not null default now();
alter table public.project_members add column if not exists updated_at timestamptz not null default now();

alter table public.project_members alter column role set default 'developer';
alter table public.project_members drop constraint if exists project_members_role_check;
alter table public.project_members add constraint project_members_role_check
    check (role in ('owner', 'team_lead', 'developer', 'designer', 'researcher', 'documentation_lead', 'viewer', 'faculty_supervisor'));

create unique index if not exists uq_project_member on public.project_members (project_id, user_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
alter table public.tasks add column if not exists milestone_id uuid references public.milestones (id) on delete set null;
alter table public.tasks add column if not exists assignee_id uuid references public.profiles (id) on delete set null;
alter table public.tasks add column if not exists priority text not null default 'medium';
alter table public.tasks add column if not exists complexity integer not null default 3;
alter table public.tasks add column if not exists completed_at timestamptz;
alter table public.tasks add column if not exists verified_at timestamptz;
alter table public.tasks add column if not exists verified_by_id uuid references public.profiles (id) on delete set null;
alter table public.tasks add column if not exists updated_at timestamptz not null default now();

alter table public.tasks alter column status set default 'todo';
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check
    check (status in ('todo', 'in_progress', 'under_review', 'completed', 'blocked'));
alter table public.tasks alter column due_date type date using due_date::date;

create index if not exists ix_tasks_assignee_id on public.tasks (assignee_id);
create index if not exists ix_tasks_status on public.tasks (status);

-- ---------------------------------------------------------------------------
-- github_connections  (backend maps this as GitHubAccount)
-- ---------------------------------------------------------------------------
alter table public.github_connections add column if not exists scopes text;
alter table public.github_connections add column if not exists token_expires_at timestamptz;
alter table public.github_connections add column if not exists last_validated_at timestamptz;
alter table public.github_connections add column if not exists updated_at timestamptz not null default now();
alter table public.github_connections alter column access_token_encrypted set not null;

-- ---------------------------------------------------------------------------
-- github_repositories
-- ---------------------------------------------------------------------------
alter table public.github_repositories add column if not exists connected_by_id uuid not null references public.profiles (id) on delete restrict;
alter table public.github_repositories add column if not exists default_branch text;
alter table public.github_repositories add column if not exists is_private boolean not null default false;
alter table public.github_repositories add column if not exists webhook_id bigint;
alter table public.github_repositories add column if not exists last_synced_at timestamptz;
alter table public.github_repositories add column if not exists last_sync_error text;
alter table public.github_repositories add column if not exists last_sync_status text not null default 'never';
alter table public.github_repositories add column if not exists updated_at timestamptz not null default now();

create unique index if not exists uq_project_repo on public.github_repositories (project_id, repository_name);

-- ---------------------------------------------------------------------------
-- update_task_status: accept the backend status vocabulary as well as the
-- original three values, and allow the assignee or the project owner.
-- ---------------------------------------------------------------------------
create or replace function public.update_task_status(p_task_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := auth.uid();
begin
    if v_uid is null then
        raise exception 'Not authenticated';
    end if;

    if p_status not in ('todo', 'pending', 'in_progress', 'under_review', 'completed', 'blocked') then
        raise exception 'Invalid status: %', p_status;
    end if;

    if not exists (
        select 1 from public.task_assignments ta
        where ta.task_id = p_task_id and ta.user_id = v_uid
    ) and not exists (
        select 1 from public.tasks t
        where t.id = p_task_id and t.assignee_id = v_uid
    ) and not exists (
        select 1 from public.tasks t
        join public.projects p on p.id = t.project_id
        where t.id = p_task_id and p.owner_id = v_uid
    ) then
        raise exception 'Not authorized to update this task';
    end if;

    update public.tasks
    set status = p_status, updated_at = now()
    where id = p_task_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profile provisioning: the Supabase trigger is the single source of truth for
-- new accounts. It now also writes email, role and is_active so the backend can
-- read the row directly. Public signup always produces a 'student'.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, full_name, avatar_url, email, account_role, is_active)
    values (
        new.id,
        coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Unnamed user'),
        new.raw_user_meta_data ->> 'avatar_url',
        new.email,
        'student',
        true
    )
    on conflict (id) do update
        set full_name = excluded.full_name,
            avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
            email = coalesce(excluded.email, public.profiles.email);
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
