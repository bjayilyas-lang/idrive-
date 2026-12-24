-- Phase 2 catalogue: photo URLs and event-only offers.
-- Additive migration. Does not alter existing reservation IDs, prices or status.
alter table public.vehicles
  add column image_url text check (image_url is null or (char_length(image_url)<=2048 and image_url ~ '^https://[^[:space:]<>]+$')),
  add column source_url text check (source_url is null or (char_length(source_url)<=2048 and source_url ~ '^https://[^[:space:]<>]+$')),
  add column on_request boolean not null default false;
alter table public.vehicles drop constraint vehicles_transmission_check;
alter table public.vehicles add constraint vehicles_transmission_check
  check (transmission in ('Manuelle','Automatique','À confirmer'));
grant insert (image_url,source_url,on_request) on public.vehicles to authenticated;
grant update (image_url,source_url,on_request) on public.vehicles to authenticated;

create or replace function public.available_vehicle_ids(p_start date, p_end date, p_city text default null)
returns table(vehicle_id uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_start is null or p_end is null or p_start < (now() at time zone 'Europe/Paris')::date
     or p_end <= p_start or p_end-p_start > 365 then
    raise exception 'invalid rental period' using errcode='22023';
  end if;
  return query select v.id from public.vehicles v
    where v.is_active and not v.on_request and (p_city is null or v.city=p_city)
      and not exists(select 1 from public.reservations r where r.vehicle_id=v.id
        and r.status in ('pending','confirmed') and r.start_date<p_end and p_start<r.end_date);
end;
$$;
revoke all on function public.available_vehicle_ids(date,date,text) from public, anon, authenticated;
grant execute on function public.available_vehicle_ids(date,date,text) to authenticated;

-- Price and customer identity are computed exclusively on the database.
-- A request UUID makes resubmission safe (e.g. after a network interruption).
create or replace function public.create_reservation(p_vehicle_id uuid, p_start date, p_end date,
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
  if not found or not selected.is_active or selected.on_request then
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
