-- Phase 3.1: additive reservation quote and status history.
-- Apply first on an isolated test project. Existing reservation RPCs remain compatible.
begin;

-- A quote is authoritative at calculation time, but is not a hold or payment.
-- The existing create_reservation remains the only writer of reservations.
create function public.get_reservation_quote(p_vehicle_id uuid, p_start date, p_end date, p_options text[])
returns table(days integer, daily_rate_cents integer, option_daily_cents integer,
  base_cents bigint, options_cents bigint, total_cents bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  v public.vehicles%rowtype;
  extra integer;
  duration integer;
begin
  if auth.uid() is null or not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='client') then
    raise exception 'client authentication required' using errcode='42501';
  end if;
  if p_vehicle_id is null or p_start is null or p_end is null
    or p_start < (now() at time zone 'Europe/Paris')::date
    or p_end <= p_start or p_end-p_start > 365
    or p_options is null or array_position(p_options,null) is not null
    or cardinality(p_options)>4
    or not (p_options <@ array['optInsurance','optDriver','optSeat','optGps']::text[])
    or (select count(distinct code) from unnest(p_options) as o(code)) <> cardinality(p_options) then
    raise exception 'invalid quote parameters' using errcode='22023';
  end if;
  select * into v from public.vehicles where id=p_vehicle_id;
  if not found or not v.is_active or v.on_request then
    raise exception 'vehicle unavailable' using errcode='22023';
  end if;
  if exists(select 1 from public.reservations r where r.vehicle_id=v.id
      and r.status in ('pending','confirmed') and r.start_date<p_end and p_start<r.end_date) then
    raise exception 'vehicle already reserved for this period' using errcode='23P01';
  end if;
  select coalesce(sum(case code when 'optInsurance' then 1200 when 'optDriver' then 600
    when 'optSeat' then 500 when 'optGps' then 400 end),0)::integer into extra
    from unnest(p_options) as o(code);
  duration := p_end-p_start;
  return query select duration,v.daily_rate_cents,extra,
    duration::bigint*v.daily_rate_cents,duration::bigint*extra,duration::bigint*(v.daily_rate_cents+extra);
end;
$$;
revoke all on function public.get_reservation_quote(uuid,date,date,text[]) from public, anon, authenticated;
grant execute on function public.get_reservation_quote(uuid,date,date,text[]) to authenticated;

-- The expected figures are a price-consent guard, never a price override.
-- create_reservation locks the vehicle and performs all authorization, collision and
-- idempotency checks. A mismatch raises an error and rolls back any insert in this call.
create function public.create_reservation_quoted(p_vehicle_id uuid,p_start date,p_end date,
  p_options text[],p_request_id uuid,p_expected_daily_rate_cents integer,
  p_expected_option_daily_cents integer,p_expected_total_cents bigint)
returns public.reservations
language plpgsql security definer set search_path = '' as $$
declare result public.reservations%rowtype;
begin
  if p_expected_daily_rate_cents is null or p_expected_option_daily_cents is null
    or p_expected_total_cents is null then
    raise exception 'quote acceptance required' using errcode='22023';
  end if;
  select * into result from public.create_reservation(p_vehicle_id,p_start,p_end,p_options,p_request_id);
  if result.daily_rate_cents is distinct from p_expected_daily_rate_cents
    or result.option_daily_cents is distinct from p_expected_option_daily_cents
    or result.total_cents is distinct from p_expected_total_cents then
    raise exception 'quote changed; review the new amount before booking' using errcode='P3001';
  end if;
  return result;
end;
$$;
revoke all on function public.create_reservation_quoted(uuid,date,date,text[],uuid,integer,integer,bigint) from public, anon, authenticated;
grant execute on function public.create_reservation_quoted(uuid,date,date,text[],uuid,integer,integer,bigint) to authenticated;

-- Append-only timeline, no client-supplied actor or date, no personal identifiers.
create table public.reservation_events (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  event_type text not null check (event_type in ('created','status_changed','snapshot')),
  previous_status text check (previous_status in ('pending','confirmed','cancelled')),
  status text not null check (status in ('pending','confirmed','cancelled')),
  actor_type text not null check (actor_type in ('client','admin','system')),
  occurred_at timestamptz not null default clock_timestamp(),
  constraint reservation_event_shape check (
    (event_type in ('created','snapshot') and previous_status is null) or
    (event_type='status_changed' and previous_status is not null and previous_status<>status)
  )
);
create index reservation_events_history on public.reservation_events(reservation_id, occurred_at, id);
alter table public.reservation_events enable row level security;
revoke all on public.reservation_events from public, anon, authenticated;
grant select on public.reservation_events to authenticated;
create policy reservation_events_read on public.reservation_events for select to authenticated
using (exists(select 1 from public.reservations r where r.id=reservation_events.reservation_id
  and (r.customer_id=(select auth.uid()) or (select idrive_private.is_admin()))));

-- Record only the current imported state; do not invent older transition dates.
-- Lock the table briefly so a concurrent phase-2 booking cannot slip between
-- the snapshot and trigger installation. No existing reservation row is changed.
lock table public.reservations in share row exclusive mode;
insert into public.reservation_events(reservation_id,event_type,status,actor_type)
select id,'snapshot',status,'system' from public.reservations;

create function idrive_private.record_reservation_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor text;
begin
  select p.role into actor from public.profiles p where p.id=auth.uid();
  actor := coalesce(actor,'system');
  if tg_op='INSERT' then
    insert into public.reservation_events(reservation_id,event_type,status,actor_type)
    values(new.id,'created',new.status,actor);
  elsif old.status is distinct from new.status then
    insert into public.reservation_events(reservation_id,event_type,previous_status,status,actor_type)
    values(new.id,'status_changed',old.status,new.status,actor);
  end if;
  return new;
end;
$$;
revoke all on function idrive_private.record_reservation_event() from public, anon, authenticated;
create trigger idrive_reservation_event after insert or update of status on public.reservations
for each row execute function idrive_private.record_reservation_event();
commit;
