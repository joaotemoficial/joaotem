alter policy "businesses: owner read own" on public.businesses to authenticated;
alter policy "businesses: owner insert own" on public.businesses to authenticated;
alter policy "businesses: owner update own" on public.businesses to authenticated;
alter policy "businesses: owner delete own" on public.businesses to authenticated;
alter policy "products: owner read own" on public.business_products to authenticated;
alter policy "products: owner insert own" on public.business_products to authenticated;
alter policy "products: owner update own" on public.business_products to authenticated;
alter policy "products: owner delete own" on public.business_products to authenticated;
alter policy "product images: owner read own" on public.business_product_images to authenticated;
alter policy "product images: owner write own" on public.business_product_images to authenticated;
alter policy "option groups: owner read own" on public.business_product_option_groups to authenticated;
alter policy "option groups: owner write own" on public.business_product_option_groups to authenticated;
alter policy "option values: owner read own" on public.business_product_option_values to authenticated;
alter policy "option values: owner write own" on public.business_product_option_values to authenticated;
alter policy "promotions: owner read own" on public.business_promotions to authenticated;
alter policy "promotions: owner insert own" on public.business_promotions to authenticated;
alter policy "promotions: owner update own" on public.business_promotions to authenticated;
alter policy "promotions: owner delete own" on public.business_promotions to authenticated;
alter policy "promo images: owner read own" on public.business_promotion_images to authenticated;
alter policy "promo images: owner write own" on public.business_promotion_images to authenticated;

alter policy "profiles: admin all" on public.profiles to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "categories: admin all" on public.business_categories to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "cities: admin all" on public.cities to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "neighborhoods: admin all" on public.neighborhoods to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "businesses: admin all" on public.businesses to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "products: admin all" on public.business_products to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "product images: admin all" on public.business_product_images to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "option groups: admin all" on public.business_product_option_groups to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "option values: admin all" on public.business_product_option_values to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "promotions: admin all" on public.business_promotions to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "promo images: admin all" on public.business_promotion_images to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "reclaims: admin all" on public.business_reclaim_requests to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "feature_flags: admin all" on public.feature_flags to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "feature_overrides: admin all" on public.business_feature_overrides to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "plan_upgrade: admin all" on public.plan_upgrade_requests to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "synonyms: admin all" on public.search_synonyms to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.local_today()
returns date language sql stable
as $$
  select (now() at time zone 'America/Fortaleza')::date
$$;

alter policy "promotions: public read" on public.business_promotions
  using (
    is_active
    and deleted_at is null
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status = 'approved' and b.deleted_at is null
    )
    and (starts_at is null or starts_at <= (select public.local_today()))
    and (ends_at is null or ends_at >= (select public.local_today()))
    and (recurrence_days & (1 << extract(dow from (select public.local_today()))::int)) > 0
  );

alter policy "promo images: public read" on public.business_promotion_images
  using (exists (select 1 from public.business_promotions p where p.id = promotion_id));

create or replace function public.list_promotions_today(
  p_business_id uuid default null,
  p_q           text default null,
  p_limit       int  default null,
  p_offset      int  default 0
)
returns setof public.business_promotions
language sql
stable
security invoker
as $$
  select p.*
    from public.business_promotions p
    join public.businesses b on b.id = p.business_id
   where p.is_active
     and p.deleted_at is null
     and (p.starts_at is null or p.starts_at <= public.local_today())
     and (p.ends_at is null or p.ends_at >= public.local_today())
     and (p.recurrence_days & (1 << extract(dow from public.local_today())::int)) > 0
     and b.status = 'approved'
     and b.deleted_at is null
     and b.plan_tier = 'ouro'
     and (b.plan_expires_at is null or b.plan_expires_at > now())
     and (p_business_id is null or p.business_id = p_business_id)
     and (
       p_q is null
       or strpos(lower(p.title), lower(p_q)) > 0
       or strpos(lower(b.name), lower(p_q)) > 0
     )
   order by p.sort_order, p.created_at desc
   limit p_limit
  offset p_offset
$$;

grant execute on function public.list_promotions_today(uuid, text, int, int)
  to anon, authenticated;

create or replace function public.has_showcase_items(public.businesses)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.business_products p
    where p.business_id = $1.id and p.is_active and p.deleted_at is null
  )
$$;

grant execute on function public.has_showcase_items(public.businesses)
  to anon, authenticated;

create unique index businesses_handle_idx on public.businesses (handle);
drop index public.businesses_handle_lower_idx;
