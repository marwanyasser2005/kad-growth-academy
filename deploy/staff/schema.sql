create table public.kad_positions (
 id text primary key, department text not null, label_ar text not null, label_en text not null, origin text not null check(origin in ('C','W','P','K'))
);
create table public.kad_staff (
 employee_ref text primary key, position_id text not null references public.kad_positions(id),
 grade text not null check (grade in ('intern','junior','intermediate','senior','team-leader','section-head','department-manager','director')),
 branch text not null, changed_at timestamptz not null default now()
);
create table public.kad_learning (
 employee_ref text references public.kad_staff(employee_ref) on delete cascade,
 lesson_id text not null, completed_at timestamptz not null, primary key(employee_ref,lesson_id)
);
alter table public.kad_positions enable row level security;
alter table public.kad_staff enable row level security;
alter table public.kad_learning enable row level security;
revoke all on public.kad_positions,public.kad_staff,public.kad_learning from anon,authenticated,public;
grant select on public.kad_positions to service_role;
grant select,insert,update on public.kad_staff,public.kad_learning to service_role;
