-- iDrive V5 phase 2. Run in a new/staging Supabase project first.
begin;
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
create schema if not exists idrive_private;
revoke all on schema idrive_private from public, anon, authenticated;
grant usage on schema idrive_private to authenticated;
set local search_path = public, extensions, pg_catalog;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Client' check (char_length(btrim(display_name)) between 1 and 80),
  role text not null default 'client' check (role in ('client','admin')),
  created_at timestamptz not null default now()
);

-- The role is assigned by the database, never from user-editable metadata.
create function idrive_private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data->>'display_name'),80),''),'Client'))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function idrive_private.handle_new_user() from public, anon, authenticated;
create trigger idrive_auth_user_created after insert on auth.users
for each row execute function idrive_private.handle_new_user();

insert into public.profiles(id, display_name)
select id, coalesce(nullif(left(btrim(raw_user_meta_data->>'display_name'),80),''),'Client')
from auth.users on conflict (id) do nothing;

create function idrive_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role='admin');
$$;
revoke all on function idrive_private.is_admin() from public, anon, authenticated;
grant execute on function idrive_private.is_admin() to authenticated;

-- One row per bookable unit, not one row per model.
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (char_length(btrim(brand)) between 1 and 60),
  model text not null check (char_length(btrim(model)) between 1 and 80),
  city text not null check (char_length(btrim(city)) between 1 and 80),
  category text not null check (char_length(btrim(category)) between 1 and 60),
  fuel text not null check (char_length(btrim(fuel)) between 1 and 40),
  transmission text not null check (transmission in ('Manuelle','Automatique')),
  seats smallint not null check (seats between 1 and 20),
  daily_rate_cents integer not null check (daily_rate_cents between 100 and 1000000),
  color text not null default '#7c8189' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index vehicles_city_active on public.vehicles(city, is_active);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  start_date date not null,
  end_date date not null,
  daily_rate_cents integer not null check (daily_rate_cents between 100 and 1000000),
  option_daily_cents integer not null check (option_daily_cents between 0 and 2700),
  options text[] not null default '{}'
    check (options <@ array['optInsurance','optDriver','optSeat','optGps']::text[]),
  total_cents bigint generated always as ((end_date-start_date)::bigint*(daily_rate_cents+option_daily_cents)) stored,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  created_at timestamptz not null default now(),
  constraint valid_reservation_period check (end_date > start_date and end_date-start_date <= 365),
  constraint unique_customer_request unique(customer_id, request_id),
  -- A half-open interval allows a return and a new rental on the same day.
  constraint reservations_no_overlap exclude using gist
    (vehicle_id with =, daterange(start_date,end_date,'[)') with &&)
    where (status in ('pending','confirmed'))
);
create index reservations_customer_created on public.reservations(customer_id, created_at desc);

create table public.favorites (
  customer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(customer_id,vehicle_id)
);

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.reservations enable row level security;
alter table public.favorites enable row level security;

-- Remove Supabase default grants, then explicitly grant minimum privileges.
revoke all on public.profiles, public.vehicles, public.reservations, public.favorites from public, anon, authenticated;
grant select on public.profiles, public.vehicles, public.reservations, public.favorites to authenticated;
grant insert (brand,model,city,category,fuel,transmission,seats,daily_rate_cents,color,is_active) on public.vehicles to authenticated;
grant update (brand,model,city,category,fuel,transmission,seats,daily_rate_cents,color,is_active) on public.vehicles to authenticated;
grant insert (vehicle_id) on public.favorites to authenticated;
grant delete on public.favorites to authenticated;

create policy profiles_read on public.profiles for select to authenticated
using (id=(select auth.uid()) or (select idrive_private.is_admin()));
create policy reservations_read on public.reservations for select to authenticated
using (customer_id=(select auth.uid()) or (select idrive_private.is_admin()));
create policy vehicles_read on public.vehicles for select to authenticated
using (is_active or (select idrive_private.is_admin())
       or exists (select 1 from public.reservations r where r.vehicle_id=vehicles.id and r.customer_id=(select auth.uid())));
create policy vehicles_admin_insert on public.vehicles for insert to authenticated
with check ((select idrive_private.is_admin()));
create policy vehicles_admin_update on public.vehicles for update to authenticated
using ((select idrive_private.is_admin())) with check ((select idrive_private.is_admin()));
create policy favorites_read on public.favorites for select to authenticated
using (customer_id=(select auth.uid()));
create policy favorites_insert on public.favorites for insert to authenticated
with check (customer_id=(select auth.uid()) and exists(select 1 from public.vehicles v where v.id=favorites.vehicle_id and v.is_active));
create policy favorites_delete on public.favorites for delete to authenticated
using (customer_id=(select auth.uid()));

-- Availability returns IDs only, never another customer's dates or identity.
create function public.available_vehicle_ids(p_start date, p_end date, p_city text default null)
returns table(vehicle_id uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_start is null or p_end is null or p_start < (now() at time zone 'Europe/Paris')::date
     or p_end <= p_start or p_end-p_start > 365 then
    raise exception 'invalid rental period' using errcode='22023';
  end if;
  return query select v.id from public.vehicles v
    where v.is_active and (p_city is null or v.city=p_city)
      and not exists(select 1 from public.reservations r where r.vehicle_id=v.id
        and r.status in ('pending','confirmed') and r.start_date<p_end and p_start<r.end_date);
end;
$$;
revoke all on function public.available_vehicle_ids(date,date,text) from public, anon, authenticated;
grant execute on function public.available_vehicle_ids(date,date,text) to authenticated;

-- Price and customer identity are computed exclusively on the database.
-- A request UUID makes resubmission safe (e.g. after a network interruption).
create function public.create_reservation(p_vehicle_id uuid, p_start date, p_end date,
  p_options text[], p_request_id uuid)
returns public.reservations
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  selected public.vehicles%rowtype;
  result public.reservations%rowtype;
  normalized text[];
  extra integer;
begin
  if uid is null or not exists(select 1 from public.profiles p where p.id=uid and p.role='client') then
    raise exception 'client authentication required' using errcode='42501';
  end if;
  if p_request_id is null or p_vehicle_id is null or p_start is null or p_end is null
    or p_options is null or array_position(p_options,null) is not null
    or cardinality(p_options)>4
    or not (p_options <@ array['optInsurance','optDriver','optSeat','optGps']::text[]) then
    raise exception 'invalid reservation parameters' using errcode='22023';
  end if;
  select coalesce(array_agg(distinct option_code order by option_code),'{}') into normalized from unnest(p_options) as opts(option_code);
  if cardinality(normalized) <> cardinality(p_options) then
    raise exception 'duplicate options' using errcode='22023';
  end if;
  -- Serialize retries for the same customer/request, including different vehicles.
  perform pg_advisory_xact_lock(hashtextextended(uid::text||':'||p_request_id::text,0));
  select * into result from public.reservations r where r.customer_id=uid and r.request_id=p_request_id;
  if found then
    if result.vehicle_id<>p_vehicle_id or result.start_date<>p_start or result.end_date<>p_end or result.options<>normalized then
      raise exception 'request already used for another reservation' using errcode='22023';
    end if;
    return result;
  end if;
  if p_start < (now() at time zone 'Europe/Paris')::date or p_end<=p_start or p_end-p_start>365 then
    raise exception 'invalid rental period' using errcode='22023';
  end if;
  select * into selected from public.vehicles v where v.id=p_vehicle_id for update;
  if not found or not selected.is_active then
    raise exception 'vehicle unavailable' using errcode='22023';
  end if;
  select coalesce(sum(case option_code when 'optInsurance' then 1200 when 'optDriver' then 600
    when 'optSeat' then 500 when 'optGps' then 400 end),0)::integer into extra
  from unnest(normalized) as opts(option_code);
  insert into public.reservations(request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents,options)
  values (p_request_id,uid,p_vehicle_id,p_start,p_end,selected.daily_rate_cents,extra,normalized)
  returning * into result;
  return result;
exception when exclusion_violation then
  raise exception 'vehicle already reserved for this period' using errcode='23P01';
end;
$$;
revoke all on function public.create_reservation(uuid,date,date,text[],uuid) from public, anon, authenticated;
grant execute on function public.create_reservation(uuid,date,date,text[],uuid) to authenticated;

-- The client may withdraw its own pending request. Only an administrator
-- can approve it or cancel a confirmed reservation. No edits to price or owner.
create function public.review_reservation(p_reservation_id uuid, p_status text)
returns public.reservations
language plpgsql security definer set search_path = '' as $$
declare
  r public.reservations%rowtype;
  is_admin_user boolean := idrive_private.is_admin();
begin
  if auth.uid() is null or p_status is null or p_status not in ('confirmed','cancelled') then
    raise exception 'not permitted' using errcode='42501';
  end if;
  select * into r from public.reservations where id=p_reservation_id for update;
  if not found or (not is_admin_user and r.customer_id<>auth.uid()) then
    raise exception 'reservation not accessible' using errcode='42501';
  end if;
  if r.status=p_status and (is_admin_user or p_status='cancelled') then return r; end if;
  if not ((is_admin_user and ((r.status='pending' and p_status in ('confirmed','cancelled'))
            or (r.status='confirmed' and p_status='cancelled')))
      or (not is_admin_user and r.status='pending' and p_status='cancelled')) then
    raise exception 'transition not permitted' using errcode='42501';
  end if;
  update public.reservations set status=p_status where id=p_reservation_id returning * into r;
  return r;
end;
$$;
revoke all on function public.review_reservation(uuid,text) from public, anon, authenticated;
grant execute on function public.review_reservation(uuid,text) to authenticated;
commit;
