-- Profile, resume and social links admin setup.
-- Run once in the Supabase SQL Editor. Safe to run more than once.

-- 1. Resume PDF column (edited from /admin/profile).
alter table public.site_profile_translations
add column if not exists resume_pdf text;

update public.site_profile_translations
set resume_pdf = '/azizbek-aslanov-resume.pdf'
where resume_pdf is null or resume_pdf = '';

-- 2. Contact email shown on the hero button and footer.
alter table public.site_profile
add column if not exists contact_email text not null default 'its.aslanov@gmail.com';

update public.site_profile
set contact_email = 'its.aslanov@gmail.com'
where contact_email is null or contact_email = '';

-- 3. Allow PDF resumes (up to 10 MB) in the existing portfolio-images bucket.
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

-- 4. Social links now follow the admin sort_order in the hero and footer.
-- Line the existing GitHub / LinkedIn / Instagram rows up with the order the
-- site already displayed them in (the admin page can change this later).
update public.socials
set sort_order = case
  when link ilike '%github.com%' then 10
  when link ilike '%linkedin.com%' then 20
  when link ilike '%instagram.com%' then 30
  else sort_order
end
where link ilike '%github.com%'
   or link ilike '%linkedin.com%'
   or link ilike '%instagram.com%';

-- 5. Storage policies for the bucket (same as supabase/schema.sql).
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

-- Check:
select p.id, p.contact_email, t.locale, t.resume_pdf
from public.site_profile p
left join public.site_profile_translations t on t.profile_id = p.id
order by t.locale;
