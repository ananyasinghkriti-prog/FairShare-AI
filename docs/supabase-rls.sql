-- Apply in the Supabase SQL editor after Alembic/create_all has produced tables.
-- Backend uses the service role for GitHub tokens; these policies protect direct PostgREST access.

alter table profiles enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table invitations enable row level security;
alter table tasks enable row level security;
alter table notifications enable row level security;
alter table github_accounts enable row level security;

create policy "profiles_self_read" on profiles
  for select using (id = auth.uid() or role::text = 'administrator');

create policy "members_read_project" on project_members
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from project_members mine
      where mine.project_id = project_members.project_id and mine.profile_id = auth.uid()
    )
  );

-- GitHub tokens must never be readable through PostgREST.
create policy "github_accounts_no_direct_select" on github_accounts
  for select using (false);
