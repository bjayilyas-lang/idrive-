-- Phase 6: operational fleet intelligence, no change to booking or payment logic.
-- Apply and test in staging. No tracker or real position is provisioned by this migration.
begin;
create table public.fleet_maintenance (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  due_on date not null,
  completed_on date,
  odometer_km integer check (odometer_km between 0 and 2000000),
  notes text not null default '' check (char_length(notes)<=500),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (completed_on is not null or odometer_km is null)
);
create index fleet_maintenance_vehicle_due on public.fleet_maintenance(vehicle_id,due_on);
create table public.fleet_expenses (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  category text not null check (category in ('maintenance','insurance','fuel','cleaning','financing','other')),
  description text not null check (char_length(btrim(description)) between 1 and 120),
  incurred_on date not null,
  amount_cents integer not null check (amount_cents between 1 and 100000000),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create index fleet_expenses_vehicle_day on public.fleet_expenses(vehicle_id,incurred_on);
alter table public.fleet_maintenance enable row level security;
alter table public.fleet_expenses enable row level security;
revoke all on public.fleet_maintenance,public.fleet_expenses from public,anon,authenticated;
grant select on public.fleet_maintenance, public.fleet_expenses to authenticated;
create policy fleet_maintenance_admin_read on public.fleet_maintenance for select to authenticated using ((select idrive_private.is_admin()));
create policy fleet_expenses_admin_read on public.fleet_expenses for select to authenticated using ((select idrive_private.is_admin()));

-- All writes are admin RPCs, with a client-generated operation ID for safe retries.
create function public.record_fleet_maintenance(p_id uuid,p_vehicle_id uuid,p_title text,p_due_on date,p_notes text)
returns public.fleet_maintenance language plpgsql security definer set search_path='' as $$
declare r public.fleet_maintenance%rowtype;
begin
  if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501'; end if;
  if p_id is null or p_vehicle_id is null or p_title is null or char_length(btrim(p_title)) not between 1 and 120
     or p_due_on is null or not isfinite(p_due_on) or p_due_on < date '2000-01-01' or p_due_on > (now() at time zone 'Europe/Paris')::date+3650
     or char_length(coalesce(p_notes,''))>500 then raise exception 'invalid maintenance' using errcode='22023'; end if;
  insert into public.fleet_maintenance(id,vehicle_id,title,due_on,notes) values(p_id,p_vehicle_id,btrim(p_title),p_due_on,coalesce(p_notes,''))
  on conflict(id) do nothing;
  select * into r from public.fleet_maintenance where id=p_id;
  if r.vehicle_id<>p_vehicle_id or r.title<>btrim(p_title) or r.due_on<>p_due_on or r.notes<>coalesce(p_notes,'') then raise exception 'operation id already used' using errcode='22023'; end if;
  return r;
end $$;
create function public.complete_fleet_maintenance(p_id uuid,p_completed_on date,p_odometer_km integer)
returns public.fleet_maintenance language plpgsql security definer set search_path='' as $$
declare r public.fleet_maintenance%rowtype;
begin
  if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501'; end if;
  if p_completed_on is null or not isfinite(p_completed_on) or p_completed_on<date '2000-01-01' or p_completed_on>(now() at time zone 'Europe/Paris')::date
     or (p_odometer_km is not null and p_odometer_km not between 0 and 2000000) then raise exception 'invalid completion' using errcode='22023'; end if;
  select * into r from public.fleet_maintenance where id=p_id for update;
  if not found then raise exception 'not permitted' using errcode='42501'; end if;
  if r.completed_on is not null then
    if r.completed_on=p_completed_on and r.odometer_km is not distinct from p_odometer_km then return r; end if;
    raise exception 'maintenance already completed' using errcode='22023';
  end if;
  update public.fleet_maintenance set completed_on=p_completed_on,odometer_km=p_odometer_km where id=p_id returning * into r;
  return r;
end $$;
create function public.record_fleet_expense(p_id uuid,p_vehicle_id uuid,p_category text,p_description text,p_incurred_on date,p_amount_cents integer)
returns public.fleet_expenses language plpgsql security definer set search_path='' as $$
declare r public.fleet_expenses%rowtype;
begin
  if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501'; end if;
  if p_id is null or p_vehicle_id is null or p_category is null or p_category not in ('maintenance','insurance','fuel','cleaning','financing','other')
    or p_description is null or char_length(btrim(p_description)) not between 1 and 120 or p_incurred_on is null or not isfinite(p_incurred_on)
    or p_incurred_on<date '2000-01-01' or p_incurred_on>(now() at time zone 'Europe/Paris')::date or p_amount_cents is null or p_amount_cents not between 1 and 100000000
    then raise exception 'invalid expense' using errcode='22023'; end if;
  insert into public.fleet_expenses(id,vehicle_id,category,description,incurred_on,amount_cents)
    values(p_id,p_vehicle_id,p_category,btrim(p_description),p_incurred_on,p_amount_cents) on conflict(id) do nothing;
  select * into r from public.fleet_expenses where id=p_id;
  if r.vehicle_id<>p_vehicle_id or r.category<>p_category or r.description<>btrim(p_description) or r.incurred_on<>p_incurred_on or r.amount_cents<>p_amount_cents then
    raise exception 'operation id already used' using errcode='22023';
  end if;
  return r;
end $$;
revoke all on function public.record_fleet_maintenance(uuid,uuid,text,date,text),public.complete_fleet_maintenance(uuid,date,integer),
 public.record_fleet_expense(uuid,uuid,text,text,date,integer) from public,anon,authenticated;
grant execute on function public.record_fleet_maintenance(uuid,uuid,text,date,text),public.complete_fleet_maintenance(uuid,date,integer),
 public.record_fleet_expense(uuid,uuid,text,text,date,integer) to authenticated;

-- Private, explicit per-device mapping and per-reservation authorization.
-- Operations must configure a verified device and authorized rental outside of the browser.
-- No client/API-key direct inserts, no route history and no tracking outside active confirmed dates.
create table idrive_private.fleet_trackers (
  device_ref text primary key check (char_length(device_ref) between 1 and 128),
  vehicle_id uuid not null unique references public.vehicles(id) on delete restrict,
  enabled boolean not null default false
);
create table idrive_private.fleet_tracking_authorizations (
  reservation_id uuid primary key references public.reservations(id) on delete cascade,
  enabled_until timestamptz not null,
  granted_at timestamptz not null default now(),
  check (enabled_until>granted_at)
);
create table idrive_private.fleet_latest_positions (
  vehicle_id uuid primary key references public.vehicles(id) on delete restrict,
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  latitude double precision not null check (latitude between -85 and 85),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision not null check (accuracy_m>0 and accuracy_m<=50000),
  speed_kmh double precision check(speed_kmh between 0 and 400),
  observed_at timestamptz not null,
  received_at timestamptz not null default now()
);
alter table idrive_private.fleet_trackers enable row level security;
alter table idrive_private.fleet_tracking_authorizations enable row level security;
alter table idrive_private.fleet_latest_positions enable row level security;
revoke all on idrive_private.fleet_trackers,idrive_private.fleet_tracking_authorizations,idrive_private.fleet_latest_positions from public,anon,authenticated,service_role;

-- Called solely by a future authenticated server-side telematics adapter. Mapping and
-- active rental are checked on the server. Delayed or future packets are rejected.
create function public.record_fleet_position(p_device_ref text,p_latitude double precision,p_longitude double precision,p_accuracy_m double precision,
 p_speed_kmh double precision,p_observed_at timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_id uuid; r_id uuid;
begin
  if p_latitude is null or p_latitude not between -85 and 85 or p_longitude is null or p_longitude not between -180 and 180
    or p_accuracy_m is null or not(p_accuracy_m>0 and p_accuracy_m<=50000) or (p_speed_kmh is not null and p_speed_kmh not between 0 and 400)
    or p_observed_at is null or p_observed_at<now()-interval '15 minutes' or p_observed_at>now()+interval '30 seconds'
    then raise exception 'invalid GPS fix' using errcode='22023'; end if;
  select t.vehicle_id into v_id from idrive_private.fleet_trackers t where t.device_ref=p_device_ref and t.enabled;
  if not found then raise exception 'not permitted' using errcode='42501'; end if;
  select r.id into r_id from public.reservations r join idrive_private.fleet_tracking_authorizations a on a.reservation_id=r.id
    where r.vehicle_id=v_id and r.status='confirmed'
    and r.start_date<=(now() at time zone 'Europe/Paris')::date and r.end_date>(now() at time zone 'Europe/Paris')::date
    and r.start_date<=(p_observed_at at time zone 'Europe/Paris')::date and r.end_date>(p_observed_at at time zone 'Europe/Paris')::date
    and a.enabled_until>now() and a.granted_at<=p_observed_at;
  if not found then raise exception 'not permitted' using errcode='42501'; end if;
  insert into idrive_private.fleet_latest_positions(vehicle_id,reservation_id,latitude,longitude,accuracy_m,speed_kmh,observed_at,received_at)
    values(v_id,r_id,p_latitude,p_longitude,p_accuracy_m,p_speed_kmh,p_observed_at,now())
    on conflict(vehicle_id) do update set reservation_id=excluded.reservation_id,latitude=excluded.latitude,longitude=excluded.longitude,
      accuracy_m=excluded.accuracy_m,speed_kmh=excluded.speed_kmh,observed_at=excluded.observed_at,received_at=excluded.received_at
    where fleet_latest_positions.reservation_id<>excluded.reservation_id or fleet_latest_positions.observed_at<excluded.observed_at;
  return found;
end $$;
revoke all on function public.record_fleet_position(text,double precision,double precision,double precision,double precision,timestamptz) from public,anon,authenticated;
grant execute on function public.record_fleet_position(text,double precision,double precision,double precision,double precision,timestamptz) to service_role;

-- Only the admin session may read current, authorized fixes. The browser never
-- sees device IDs or customer IDs. No historical coordinate query is exposed.
create function public.get_fleet_positions()
returns table(vehicle_id uuid,reservation_id uuid,latitude double precision,longitude double precision,accuracy_m double precision,speed_kmh double precision,observed_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501'; end if;
  return query select p.vehicle_id,p.reservation_id,p.latitude,p.longitude,p.accuracy_m,p.speed_kmh,p.observed_at
    from idrive_private.fleet_latest_positions p
    join public.reservations r on r.id=p.reservation_id and r.vehicle_id=p.vehicle_id
    join idrive_private.fleet_trackers t on t.vehicle_id=p.vehicle_id and t.enabled
    join idrive_private.fleet_tracking_authorizations a on a.reservation_id=r.id and a.enabled_until>now() and a.granted_at<=p.observed_at
    where r.status='confirmed' and r.start_date<=(now() at time zone 'Europe/Paris')::date and r.end_date>(now() at time zone 'Europe/Paris')::date
      and p.observed_at>=now()-interval '15 minutes' and p.observed_at<=now()+interval '30 seconds';
end $$;
revoke all on function public.get_fleet_positions() from public,anon,authenticated;
grant execute on function public.get_fleet_positions() to authenticated;
-- Same-snapshot list of currently confirmed rentals and permitted positions, no identity fields.
create function public.get_fleet_tracking_snapshot() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501'; end if;
  return jsonb_build_object(
    'rentals',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'vehicle_id',r.vehicle_id,'status',r.status,'start_date',r.start_date,'end_date',r.end_date))
      from public.reservations r where r.status='confirmed' and r.start_date<=(now() at time zone 'Europe/Paris')::date and r.end_date>(now() at time zone 'Europe/Paris')::date),'[]'::jsonb),
    'positions',coalesce((select jsonb_agg(to_jsonb(p)) from public.get_fleet_positions() p),'[]'::jsonb));
end $$;
revoke all on function public.get_fleet_tracking_snapshot() from public,anon,authenticated;
grant execute on function public.get_fleet_tracking_snapshot() to authenticated;
-- Housekeeping must be scheduled on staging/production before enabling GPS.
create function public.purge_fleet_positions() returns bigint
language plpgsql security definer set search_path='' as $$
declare n bigint;
begin
  delete from idrive_private.fleet_latest_positions p where p.observed_at<now()-interval '15 minutes'
    or not exists(select 1 from public.reservations r join idrive_private.fleet_tracking_authorizations a on a.reservation_id=r.id
      join idrive_private.fleet_trackers t on t.vehicle_id=r.vehicle_id and t.enabled
      where r.id=p.reservation_id and r.vehicle_id=p.vehicle_id and r.status='confirmed' and a.enabled_until>now() and a.granted_at<=p.observed_at
        and r.start_date<=(now() at time zone 'Europe/Paris')::date and r.end_date>(now() at time zone 'Europe/Paris')::date);
  get diagnostics n=row_count;
  return n;
end $$;
revoke all on function public.purge_fleet_positions() from public,anon,authenticated;
grant execute on function public.purge_fleet_positions() to service_role;
commit;
