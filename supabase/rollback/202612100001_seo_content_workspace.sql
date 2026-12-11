begin;
drop function if exists public.seo_content_save(uuid,jsonb,integer);
drop table if exists public.seo_content_revisions;
drop table if exists public.seo_content_settings;
drop table if exists public.seo_content_items;
commit;
