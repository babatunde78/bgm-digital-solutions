begin;

create table public.seo_content_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 240),
  content_type text not null check (content_type in (
    'product_description','seo_title','meta_description','product_faq','comparison_article',
    'problem_solution_article','product_tutorial','industry_landing_page','buying_guide',
    'educational_article','internal_link_recommendation','social_media_draft','email_marketing_draft'
  )),
  product_id text,
  target_audience text not null check (length(target_audience) between 1 and 500),
  primary_keyword text not null check (length(primary_keyword) between 1 and 200),
  secondary_keywords text[] not null default '{}',
  search_intent text not null check (search_intent in ('informational','commercial','transactional','navigational')),
  draft_content text not null check (length(draft_content) <= 20000),
  source_references jsonb not null default '[]'::jsonb check (jsonb_typeof(source_references)='array'),
  fact_verification_status text not null check (fact_verification_status in ('unverified','verified','needs_review')),
  seo_title text not null check (length(seo_title) <= 240),
  meta_description text not null check (length(meta_description) <= 500),
  approval_status text not null default 'draft' check (approval_status in ('research','draft','in_review','approved','archived')),
  publication_date date,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (approval_status <> 'approved' or fact_verification_status='verified')
);

create index seo_content_items_calendar_idx on public.seo_content_items (publication_date, approval_status);
create index seo_content_items_product_idx on public.seo_content_items (product_id, updated_at desc);

create table public.seo_content_revisions (
  item_id uuid not null references public.seo_content_items(id) on delete restrict,
  revision integer not null,
  snapshot jsonb not null,
  changed_at timestamptz not null default now(),
  primary key (item_id, revision)
);

create table public.seo_content_settings (
  id boolean primary key default true check (id),
  weekly_target integer not null default 1 check (weekly_target between 0 and 100),
  monthly_target integer not null default 4 check (monthly_target between 0 and 500),
  updated_at timestamptz not null default now()
);
insert into public.seo_content_settings (id) values (true);

create function public.seo_content_save(p_id uuid, p_item jsonb, p_expected_revision integer default null)
returns jsonb language plpgsql set search_path = '' as $$
declare current_item public.seo_content_items; saved public.seo_content_items;
begin
  if p_expected_revision is null then
    insert into public.seo_content_items (
      id,title,content_type,product_id,target_audience,primary_keyword,secondary_keywords,search_intent,
      draft_content,source_references,fact_verification_status,seo_title,meta_description,approval_status,publication_date
    ) values (
      p_id,p_item->>'title',p_item->>'contentType',nullif(p_item->>'productId',''),p_item->>'targetAudience',p_item->>'primaryKeyword',
      coalesce(array(select jsonb_array_elements_text(p_item->'secondaryKeywords')),'{}'),p_item->>'searchIntent',
      p_item->>'draftContent',coalesce(p_item->'sourceReferences','[]'::jsonb),p_item->>'factVerificationStatus',
      p_item->>'seoTitle',p_item->>'metaDescription',coalesce(p_item->>'approvalStatus','draft'),nullif(p_item->>'publicationDate','')::date
    ) returning * into saved;
  else
    select * into strict current_item from public.seo_content_items where id=p_id for update;
    if current_item.revision<>p_expected_revision then raise exception 'Revision conflict' using errcode='40001'; end if;
    update public.seo_content_items set
      title=p_item->>'title',content_type=p_item->>'contentType',product_id=nullif(p_item->>'productId',''),
      target_audience=p_item->>'targetAudience',primary_keyword=p_item->>'primaryKeyword',
      secondary_keywords=coalesce(array(select jsonb_array_elements_text(p_item->'secondaryKeywords')),'{}'),
      search_intent=p_item->>'searchIntent',draft_content=p_item->>'draftContent',
      source_references=coalesce(p_item->'sourceReferences','[]'::jsonb),fact_verification_status=p_item->>'factVerificationStatus',
      seo_title=p_item->>'seoTitle',meta_description=p_item->>'metaDescription',approval_status=coalesce(p_item->>'approvalStatus','draft'),
      publication_date=nullif(p_item->>'publicationDate','')::date,revision=revision+1,updated_at=now()
    where id=p_id returning * into saved;
  end if;
  insert into public.seo_content_revisions (item_id,revision,snapshot)
  values (saved.id,saved.revision,to_jsonb(saved));
  return to_jsonb(saved);
end $$;

do $$
declare table_name text; f record;
begin
  foreach table_name in array array['seo_content_items','seo_content_revisions','seo_content_settings'] loop
    execute format('alter table public.%I enable row level security',table_name);
    execute format('revoke all on table public.%I from public,anon,authenticated',table_name);
    execute format('grant all on table public.%I to service_role',table_name);
  end loop;
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on p.pronamespace=n.oid
    where n.nspname='public' and p.proname='seo_content_save' loop
    execute format('revoke all on function %s from public,anon,authenticated',f.signature);
    execute format('grant execute on function %s to service_role',f.signature);
  end loop;
end $$;

commit;
