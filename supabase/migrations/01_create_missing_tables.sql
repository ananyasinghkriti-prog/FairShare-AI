-- ChainedLens reconciliation - migration 01
-- Purely additive: creates the tables the FastAPI backend requires that are
-- not present in the hand-built Supabase schema. No existing table is touched.
-- All identifiers use native uuid + gen_random_uuid() to match Supabase.

create table if not exists public.universities (
    id uuid primary key default gen_random_uuid(),
    name text not null unique,
    slug text not null unique,
    country text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.departments (
    id uuid primary key default gen_random_uuid(),
    university_id uuid not null references public.universities (id) on delete cascade,
    name text not null,
    code text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_department_university_name unique (university_id, name)
);
create index if not exists ix_departments_university_id on public.departments (university_id);

create table if not exists public.invitations (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    invited_by_id uuid not null references public.profiles (id) on delete cascade,
    email text not null,
    token text not null,
    role text not null default 'developer',
    status text not null default 'pending',
    expires_at timestamptz not null,
    responded_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_invitation_token unique (token)
);
create index if not exists ix_invitations_project_id on public.invitations (project_id);
create index if not exists ix_invitations_email on public.invitations (email);
create index if not exists ix_invitations_status on public.invitations (status);

create table if not exists public.project_events (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    actor_id uuid references public.profiles (id) on delete set null,
    event_type text not null,
    title text not null,
    payload_json text,
    occurred_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_project_events_project_id on public.project_events (project_id);
create index if not exists ix_project_events_actor_id on public.project_events (actor_id);
create index if not exists ix_project_events_event_type on public.project_events (event_type);
create index if not exists ix_project_events_occurred_at on public.project_events (occurred_at);

create table if not exists public.milestones (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    title text not null,
    description text,
    due_date date,
    completed_at timestamptz,
    owner_id uuid references public.profiles (id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_milestones_project_id on public.milestones (project_id);

create table if not exists public.task_comments (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks (id) on delete cascade,
    author_id uuid not null references public.profiles (id) on delete cascade,
    body text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_task_comments_task_id on public.task_comments (task_id);

create table if not exists public.task_history (
    id uuid primary key default gen_random_uuid(),
    task_id uuid not null references public.tasks (id) on delete cascade,
    actor_id uuid references public.profiles (id) on delete set null,
    from_status text,
    to_status text,
    note text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_task_history_task_id on public.task_history (task_id);

create table if not exists public.github_identity_maps (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    profile_id uuid references public.profiles (id) on delete set null,
    github_login text,
    commit_email text,
    commit_name text,
    verified boolean not null default false,
    verified_by_id uuid references public.profiles (id) on delete set null,
    confidence text not null default 'estimated',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_identity_map unique (project_id, github_login, commit_email)
);
create index if not exists ix_github_identity_maps_project_id on public.github_identity_maps (project_id);
create index if not exists ix_github_identity_maps_github_login on public.github_identity_maps (github_login);
create index if not exists ix_github_identity_maps_commit_email on public.github_identity_maps (commit_email);

create table if not exists public.github_commits (
    id uuid primary key default gen_random_uuid(),
    repository_id uuid not null references public.github_repositories (id) on delete cascade,
    project_id uuid not null references public.projects (id) on delete cascade,
    mapped_profile_id uuid references public.profiles (id) on delete set null,
    sha text not null,
    message text not null,
    author_login text,
    author_name text,
    author_email text,
    committed_at timestamptz not null,
    additions integer not null default 0,
    deletions integer not null default 0,
    files_changed integer not null default 0,
    is_merge boolean not null default false,
    html_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_commit_sha unique (repository_id, sha)
);
create index if not exists ix_github_commits_repository_id on public.github_commits (repository_id);
create index if not exists ix_github_commits_project_id on public.github_commits (project_id);
create index if not exists ix_github_commits_mapped_profile_id on public.github_commits (mapped_profile_id);
create index if not exists ix_github_commits_author_login on public.github_commits (author_login);
create index if not exists ix_github_commits_author_email on public.github_commits (author_email);
create index if not exists ix_github_commits_committed_at on public.github_commits (committed_at);

create table if not exists public.github_pull_requests (
    id uuid primary key default gen_random_uuid(),
    repository_id uuid not null references public.github_repositories (id) on delete cascade,
    project_id uuid not null references public.projects (id) on delete cascade,
    mapped_profile_id uuid references public.profiles (id) on delete set null,
    number integer not null,
    title text not null,
    body text,
    author_login text,
    state text not null,
    merged boolean not null default false,
    additions integer not null default 0,
    deletions integer not null default 0,
    changed_files integer not null default 0,
    html_url text,
    opened_at timestamptz,
    merged_at timestamptz,
    closed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_pr_number unique (repository_id, number)
);
create index if not exists ix_github_pull_requests_repository_id on public.github_pull_requests (repository_id);
create index if not exists ix_github_pull_requests_project_id on public.github_pull_requests (project_id);
create index if not exists ix_github_pull_requests_mapped_profile_id on public.github_pull_requests (mapped_profile_id);
create index if not exists ix_github_pull_requests_state on public.github_pull_requests (state);

create table if not exists public.github_reviews (
    id uuid primary key default gen_random_uuid(),
    pull_request_id uuid not null references public.github_pull_requests (id) on delete cascade,
    project_id uuid not null references public.projects (id) on delete cascade,
    mapped_profile_id uuid references public.profiles (id) on delete set null,
    github_review_id bigint not null,
    author_login text,
    state text not null,
    body text,
    submitted_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_github_review_id unique (github_review_id)
);
create index if not exists ix_github_reviews_pull_request_id on public.github_reviews (pull_request_id);
create index if not exists ix_github_reviews_project_id on public.github_reviews (project_id);

create table if not exists public.github_issues (
    id uuid primary key default gen_random_uuid(),
    repository_id uuid not null references public.github_repositories (id) on delete cascade,
    project_id uuid not null references public.projects (id) on delete cascade,
    mapped_profile_id uuid references public.profiles (id) on delete set null,
    number integer not null,
    title text not null,
    body text,
    author_login text,
    assignee_login text,
    state text not null,
    html_url text,
    opened_at timestamptz,
    closed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_issue_number unique (repository_id, number)
);
create index if not exists ix_github_issues_repository_id on public.github_issues (repository_id);
create index if not exists ix_github_issues_project_id on public.github_issues (project_id);
create index if not exists ix_github_issues_state on public.github_issues (state);

create table if not exists public.contribution_weights (
    id uuid primary key default gen_random_uuid(),
    project_id uuid references public.projects (id) on delete cascade,
    code double precision not null default 0.35,
    tasks double precision not null default 0.25,
    documentation double precision not null default 0.15,
    collaboration double precision not null default 0.15,
    responsibilities double precision not null default 0.10,
    set_by_id uuid references public.profiles (id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_weights_project unique (project_id)
);

create table if not exists public.contribution_records (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    profile_id uuid not null references public.profiles (id) on delete cascade,
    period_start timestamptz not null,
    period_end timestamptz not null,
    code_score double precision not null default 0,
    task_score double precision not null default 0,
    documentation_score double precision not null default 0,
    collaboration_score double precision not null default 0,
    responsibility_score double precision not null default 0,
    overall_score double precision not null default 0,
    confidence text not null default 'measured',
    explanation text not null,
    evidence_json text not null,
    missing_evidence text,
    computed_at timestamptz not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint uq_contribution_period unique (project_id, profile_id, period_start, period_end),
    constraint ck_score_non_negative check (overall_score >= 0)
);
create index if not exists ix_contribution_records_project_id on public.contribution_records (project_id);
create index if not exists ix_contribution_records_profile_id on public.contribution_records (profile_id);

create table if not exists public.faculty_reviews (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    faculty_id uuid not null references public.profiles (id) on delete cascade,
    subject_profile_id uuid references public.profiles (id) on delete set null,
    kind text not null default 'feedback',
    body text not null,
    requests_clarification boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_faculty_reviews_project_id on public.faculty_reviews (project_id);
create index if not exists ix_faculty_reviews_faculty_id on public.faculty_reviews (faculty_id);

create table if not exists public.generated_reports (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    generated_by_id uuid not null references public.profiles (id) on delete cascade,
    subject_profile_id uuid references public.profiles (id) on delete set null,
    report_type text not null default 'team',
    storage_path text not null,
    period_start timestamptz,
    period_end timestamptz,
    faculty_reviewed boolean not null default false,
    disclaimer text not null default 'Contribution scores are decision-support indicators, not definitive measures of student ability or effort.',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_generated_reports_project_id on public.generated_reports (project_id);

create table if not exists public.documents (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    uploaded_by_id uuid not null references public.profiles (id) on delete cascade,
    title text not null,
    category text not null default 'supporting',
    storage_path text not null,
    mime_type text not null,
    size_bytes integer not null default 0,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_documents_project_id on public.documents (project_id);
create index if not exists ix_documents_uploaded_by_id on public.documents (uploaded_by_id);

create table if not exists public.evidence (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references public.projects (id) on delete cascade,
    profile_id uuid references public.profiles (id) on delete set null,
    task_id uuid references public.tasks (id) on delete set null,
    document_id uuid references public.documents (id) on delete set null,
    source text not null,
    title text not null,
    url text,
    notes text,
    verified boolean not null default false,
    verified_by_id uuid references public.profiles (id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_evidence_project_id on public.evidence (project_id);
create index if not exists ix_evidence_profile_id on public.evidence (profile_id);

create table if not exists public.notifications (
    id uuid primary key default gen_random_uuid(),
    recipient_id uuid not null references public.profiles (id) on delete cascade,
    project_id uuid references public.projects (id) on delete cascade,
    kind text not null,
    title text not null,
    body text not null,
    link text,
    is_read boolean not null default false,
    read_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_notifications_recipient_id on public.notifications (recipient_id);
create index if not exists ix_notifications_project_id on public.notifications (project_id);
create index if not exists ix_notifications_kind on public.notifications (kind);
create index if not exists ix_notifications_is_read on public.notifications (is_read);

create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    actor_id uuid references public.profiles (id) on delete set null,
    action text not null,
    entity_type text not null,
    entity_id text,
    ip_address text,
    details text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists ix_audit_logs_actor_id on public.audit_logs (actor_id);
create index if not exists ix_audit_logs_action on public.audit_logs (action);
create index if not exists ix_audit_logs_entity_type on public.audit_logs (entity_type);
create index if not exists ix_audit_logs_entity_id on public.audit_logs (entity_id);
