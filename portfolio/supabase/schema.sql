-- Portfolio backend schema.
-- Run this in the database SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.site_profile (
  id text primary key default 'main',
  avatar_image text not null default 'user.png',
  verified_image text not null default 'verified.png',
  contact_email text not null default 'its.aslanov@gmail.com',
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.site_profile
add column if not exists contact_email text not null default 'its.aslanov@gmail.com';

create table if not exists public.site_profile_translations (
  profile_id text not null references public.site_profile(id) on delete cascade,
  locale text not null check (locale in ('en', 'ko')),
  full_name text not null,
  headline text not null,
  about text not null,
  resume_pdf text,
  primary key (profile_id, locale)
);

alter table public.site_profile_translations
add column if not exists resume_pdf text;

create table if not exists public.works (
  id text primary key default gen_random_uuid()::text,
  work_category text not null default 'development' check (work_category in ('design', 'development')),
  used_tech text not null default '',
  project_image text not null default '',
  project_preview text not null default '',
  github_url text not null default '',
  repo_private boolean not null default false,
  year smallint check (year is null or year between 1990 and 2100),
  status text check (status is null or status in ('live', 'in_progress', 'archived')),
  stack jsonb not null default '[]'::jsonb check (jsonb_typeof(stack) = 'array'),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.works
add column if not exists work_category text not null default 'development';

alter table public.works
alter column work_category set default 'development';

alter table public.works
drop constraint if exists works_work_category_check;

update public.works
set work_category = case
  when work_category = 'design' then 'design'
  else 'development'
end;

alter table public.works
add constraint works_work_category_check
check (work_category in ('design', 'development'));

create table if not exists public.work_translations (
  work_id text not null references public.works(id) on delete cascade,
  locale text not null check (locale in ('en', 'ko')),
  project_name text not null,
  description text not null,
  role text not null default '',
  sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array'),
  primary key (work_id, locale)
);

create table if not exists public.experiences (
  id text primary key default gen_random_uuid()::text,
  company text not null,
  period_start date not null,
  period_end date,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.experience_translations (
  experience_id text not null references public.experiences(id) on delete cascade,
  locale text not null check (locale in ('en', 'ko')),
  title text not null,
  description text not null,
  primary key (experience_id, locale)
);

create table if not exists public.socials (
  id text primary key default gen_random_uuid()::text,
  link text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.social_translations (
  social_id text not null references public.socials(id) on delete cascade,
  locale text not null check (locale in ('en', 'ko')),
  name text not null,
  primary key (social_id, locale)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_site_profile_updated_at on public.site_profile;
create trigger set_site_profile_updated_at
before update on public.site_profile
for each row execute function public.set_updated_at();

drop trigger if exists set_works_updated_at on public.works;
create trigger set_works_updated_at
before update on public.works
for each row execute function public.set_updated_at();

drop trigger if exists set_experiences_updated_at on public.experiences;
create trigger set_experiences_updated_at
before update on public.experiences
for each row execute function public.set_updated_at();

drop trigger if exists set_socials_updated_at on public.socials;
create trigger set_socials_updated_at
before update on public.socials
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.site_profile enable row level security;
alter table public.site_profile_translations enable row level security;
alter table public.works enable row level security;
alter table public.work_translations enable row level security;
alter table public.experiences enable row level security;
alter table public.experience_translations enable row level security;
alter table public.socials enable row level security;
alter table public.social_translations enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists "Public site profile is readable" on public.site_profile;
create policy "Public site profile is readable"
on public.site_profile for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Admins manage site profile" on public.site_profile;
create policy "Admins manage site profile"
on public.site_profile for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Public site profile translations are readable" on public.site_profile_translations;
create policy "Public site profile translations are readable"
on public.site_profile_translations for select
to anon, authenticated
using (
  exists (
    select 1 from public.site_profile
    where site_profile.id = site_profile_translations.profile_id
    and site_profile.is_published = true
  )
);

drop policy if exists "Admins manage site profile translations" on public.site_profile_translations;
create policy "Admins manage site profile translations"
on public.site_profile_translations for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published works are readable" on public.works;
create policy "Published works are readable"
on public.works for select
to anon, authenticated
using (
  is_published = true
  or exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins manage works" on public.works;
create policy "Admins manage works"
on public.works for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published work translations are readable" on public.work_translations;
create policy "Published work translations are readable"
on public.work_translations for select
to anon, authenticated
using (
  exists (
    select 1 from public.works
    where works.id = work_translations.work_id
    and works.is_published = true
  )
  or exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins manage work translations" on public.work_translations;
create policy "Admins manage work translations"
on public.work_translations for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published experiences are readable" on public.experiences;
create policy "Published experiences are readable"
on public.experiences for select
to anon, authenticated
using (
  is_published = true
  or exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins manage experiences" on public.experiences;
create policy "Admins manage experiences"
on public.experiences for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published experience translations are readable" on public.experience_translations;
create policy "Published experience translations are readable"
on public.experience_translations for select
to anon, authenticated
using (
  exists (
    select 1 from public.experiences
    where experiences.id = experience_translations.experience_id
    and experiences.is_published = true
  )
  or exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins manage experience translations" on public.experience_translations;
create policy "Admins manage experience translations"
on public.experience_translations for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published socials are readable" on public.socials;
create policy "Published socials are readable"
on public.socials for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Admins manage socials" on public.socials;
create policy "Admins manage socials"
on public.socials for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Published social translations are readable" on public.social_translations;
create policy "Published social translations are readable"
on public.social_translations for select
to anon, authenticated
using (
  exists (
    select 1 from public.socials
    where socials.id = social_translations.social_id
    and socials.is_published = true
  )
);

drop policy if exists "Admins manage social translations" on public.social_translations;
create policy "Admins manage social translations"
on public.social_translations for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-images',
  'portfolio-images',
  true,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'application/pdf'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public portfolio images are readable" on storage.objects;
create policy "Public portfolio images are readable"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'portfolio-images');

drop policy if exists "Admins upload portfolio images" on storage.objects;
create policy "Admins upload portfolio images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'portfolio-images'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins update portfolio images" on storage.objects;
create policy "Admins update portfolio images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'portfolio-images'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
)
with check (
  bucket_id = 'portfolio-images'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

drop policy if exists "Admins delete portfolio images" on storage.objects;
create policy "Admins delete portfolio images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'portfolio-images'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role = 'admin'
  )
);

insert into public.site_profile (id, avatar_image, verified_image, is_published)
values ('main', 'user.png', 'verified.png', true)
on conflict (id) do update set
  avatar_image = excluded.avatar_image,
  verified_image = excluded.verified_image,
  is_published = excluded.is_published;

insert into public.site_profile_translations (profile_id, locale, full_name, headline, about, resume_pdf)
values
  ('main', 'en', 'Aslanov Azizbek', 'Full-Stack Developer & UI/UX Designer', 'I build real-time web apps and design the interfaces for them. Currently studying Business Administration to connect product and business.', '/azizbek-aslanov-resume.pdf'),
  ('main', 'ko', '아슬라노프 아지즈벡', '풀스택 개발자 & UI/UX 디자이너', '실시간 웹 애플리케이션을 개발하고 그 인터페이스를 직접 디자인합니다. 현재 경영학을 공부하며 기술과 비즈니스를 연결하고 있습니다.', '/azizbek-aslanov-resume.pdf')
on conflict (profile_id, locale) do update set
  full_name = excluded.full_name,
  headline = excluded.headline,
  about = excluded.about,
  resume_pdf = excluded.resume_pdf;

insert into public.experiences (id, company, period_start, period_end, sort_order, is_published)
values
  ('6895b6b29c5cc14d07c1a511', 'JOINUS.KOREA', '2023-02-01', '2023-07-31', 10, true),
  ('6895b6e39c5cc14d07c1a515', 'Foreach.Soft Ltd', '2021-12-01', '2022-09-30', 20, true),
  ('6895b70b9c5cc14d07c1a518', 'Foreach.Soft Ltd', '2021-02-01', '2021-06-30', 30, true),
  ('6895b7339c5cc14d07c1a51b', 'Freelance', '2020-04-01', '2021-01-31', 40, true)
on conflict (id) do update set
  company = excluded.company,
  period_start = excluded.period_start,
  period_end = excluded.period_end,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

insert into public.experience_translations (experience_id, locale, title, description)
values
  ('6895b6b29c5cc14d07c1a511', 'en', 'Full-Stack Developer', 'Worked as a full-stack developer intern at JOINUS.KOREA. This experience helped me build a strong foundation in Python and participate in small team projects.'),
  ('6895b6b29c5cc14d07c1a511', 'ko', '풀스택 개발자', 'JOINUS.KOREA에서 풀스택 개발자 인턴으로 근무하며 Python 기초를 탄탄하게 다질 수 있었습니다. 또한 팀원들과 함께 소규모 프로젝트에 참여하며 실무 경험을 쌓았습니다.'),
  ('6895b6e39c5cc14d07c1a515', 'en', 'Frontend Developer & UI/UX Designer', 'Worked on personal projects and continuously improved them. Studied UI/UX to enhance design skills. Designed interfaces in Figma and implemented them in code.'),
  ('6895b6e39c5cc14d07c1a515', 'ko', '프론트엔드 개발자 & UI/UX 디자이너', '개인 프로젝트를 지속적으로 개선하며 개발 역량을 키웠습니다. UI/UX를 체계적으로 학습하고, Figma로 디자인한 인터페이스를 실제 코드로 구현하는 경험을 쌓았습니다.'),
  ('6895b70b9c5cc14d07c1a518', 'en', 'Frontend Developer', 'Responsible for developing, maintaining, and improving existing codebases. Followed clean code principles and optimized performance of web applications.'),
  ('6895b70b9c5cc14d07c1a518', 'ko', '프론트엔드 개발자', '기존 코드베이스를 유지보수하고 개선하는 업무를 담당했습니다. 클린 코드 원칙을 기반으로 웹 애플리케이션의 성능을 최적화했습니다.'),
  ('6895b7339c5cc14d07c1a51b', 'en', 'Frontend Developer', 'Worked on various freelance projects, focusing on responsive and user-friendly web applications. Gained experience in client communication and project delivery.'),
  ('6895b7339c5cc14d07c1a51b', 'ko', '프론트엔드 개발자', '다양한 프리랜스 프로젝트를 진행하며 반응형이고 사용자 친화적인 웹 애플리케이션을 개발했습니다. 클라이언트와의 커뮤니케이션 및 프로젝트 관리 경험도 함께 쌓았습니다.')
on conflict (experience_id, locale) do update set
  title = excluded.title,
  description = excluded.description;

insert into public.works (id, work_category, used_tech, project_image, project_preview, sort_order, is_published)
values
  ('68982c8b25620391c1289f8c', 'design', 'Figma, Photoshop, Typography', 'ui.png', 'https://www.behance.net/gallery/244273017/UI-design-for-Azizkr', 10, true),
  ('68982c8b25620391cb289f8c', 'development', 'Bootstrap5, Es6+, Swiperjs', 'pro-rep.png', 'https://beta-pro-tutor.netlify.app/', 20, true),
  ('68982cd325620391cb289f8e', 'development', 'CSS3, ES6+, Animation, Grid', 'glowing.png', 'https://03-glowing.netlify.app/', 30, true),
  ('68982d0e25620391cb289f90', 'development', 'Vue3, Firebase, Tailwind CSS, Vuex', 'yourTodo.png', 'https://todo-easy-app.netlify.app/', 40, true),
  ('68982d3525620391cb289f93', 'design', 'Figma, Photoshop, Typography', 'Jelsiye-web-design.png', 'https://www.behance.net/gallery/138950111/Jelsiye-web-design-for-portfolio', 50, true),
  ('68982d3525620391cb289f93_wave', 'design', 'Figma, Transparent, Typography', 'wave-web-design.png', 'https://www.behance.net/gallery/138689907/Wave-glassmorphism-template', 60, true)
on conflict (id) do update set
  work_category = excluded.work_category,
  used_tech = excluded.used_tech,
  project_image = excluded.project_image,
  project_preview = excluded.project_preview,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

insert into public.work_translations (work_id, locale, project_name, description)
values
  ('68982c8b25620391c1289f8c', 'en', 'UI Design for oaziz.cc', 'A fully responsive personal portfolio designed to showcase my skills, projects, and contact information.'),
  ('68982c8b25620391c1289f8c', 'ko', 'oaziz.cc UI 디자인', '개인 포트폴리오를 위해 제작한 반응형 UI 디자인으로, 기술과 프로젝트, 연락처 정보를 효과적으로 보여주는 데 초점을 맞췄습니다.'),
  ('68982c8b25620391cb289f8c', 'en', 'Beta Pro Tutor', 'A responsive web project focused on clean UI and smooth user experience.'),
  ('68982c8b25620391cb289f8c', 'ko', 'Beta Pro Tutor', '깔끔한 UI와 부드러운 사용자 경험에 초점을 맞춘 반응형 웹 프로젝트입니다.'),
  ('68982cd325620391cb289f8e', 'en', 'Glowing Perfume', 'An interactive UI project with animations and modern layout techniques.'),
  ('68982cd325620391cb289f8e', 'ko', 'Glowing Perfume', '애니메이션과 현대적인 레이아웃을 활용한 인터랙티브 UI 프로젝트입니다.'),
  ('68982d0e25620391cb289f90', 'en', 'Your Todo App', 'A cross-device task management app built with Vue3 and Firebase.'),
  ('68982d0e25620391cb289f90', 'ko', 'Your Todo App', 'Vue3와 Firebase를 활용하여 제작한 다양한 디바이스에서 사용할 수 있는 할 일 관리 애플리케이션입니다.'),
  ('68982d3525620391cb289f93', 'en', 'Jelsiye Web Design', 'A portfolio-focused UI design project created using Figma and typography principles.'),
  ('68982d3525620391cb289f93', 'ko', 'Jelsiye 웹 디자인', '포트폴리오를 위한 UI 디자인 프로젝트로, Figma와 타이포그래피를 중심으로 작업했습니다.'),
  ('68982d3525620391cb289f93_wave', 'en', 'Wave Glassmorphism Design', 'A modern glassmorphism UI concept with a clean and minimal aesthetic.'),
  ('68982d3525620391cb289f93_wave', 'ko', 'Wave 글래스모피즘 디자인', '미니멀하고 세련된 느낌의 글래스모피즘 UI 콘셉트 디자인입니다.')
on conflict (work_id, locale) do update set
  project_name = excluded.project_name,
  description = excluded.description;

insert into public.socials (id, link, sort_order, is_published)
values
  ('213643634131251546', 'https://github.com/itsaslanov', 10, true),
  ('56723452342352341212', 'https://www.linkedin.com/in/itsaslanov', 20, true),
  ('1231231232152365346123', 'https://www.instagram.com/kr.oaziz', 30, true)
on conflict (id) do update set
  link = excluded.link,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

insert into public.social_translations (social_id, locale, name)
values
  ('1231231232152365346123', 'en', 'Instagram'),
  ('1231231232152365346123', 'ko', '인스타그램'),
  ('213643634131251546', 'en', 'GitHub'),
  ('213643634131251546', 'ko', '깃허브'),
  ('56723452342352341212', 'en', 'LinkedIn'),
  ('56723452342352341212', 'ko', '링크드인')
on conflict (social_id, locale) do update set
  name = excluded.name;

-- Keep profiles in sync for Auth users that existed before this schema was run.
-- This does not overwrite an existing admin role.
insert into public.profiles (id, email, role)
select id, email, 'user'
from auth.users
on conflict (id) do update set
  email = excluded.email;

-- Admin bootstrap.
-- Change this email if your database auth login email is different.
do $$
declare
  admin_email constant text := 'its.aslanov@email.com';
  promoted_profile public.profiles%rowtype;
begin
  insert into public.profiles (id, email, role)
  select id, email, 'admin'
  from auth.users
  where lower(email) = lower(admin_email)
  on conflict (id) do update set
    email = excluded.email,
    role = 'admin'
  returning * into promoted_profile;

  if promoted_profile.id is null then
    raise exception 'No database auth user found for email %. Create the user in Authentication > Users or change admin_email in schema.sql.', admin_email;
  end if;
end $$;

select id, email, role
from public.profiles
where role = 'admin'
order by email;
