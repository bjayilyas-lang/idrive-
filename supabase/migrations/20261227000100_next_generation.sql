-- iDrive Next Generation: additive, apply to staging before production.
begin;
-- Approved date-window rates. Existing reservations remain immutable snapshots.
create table public.pricing_rules(
 id uuid primary key, vehicle_id uuid not null references public.vehicles(id) on delete restrict,
 start_on date not null, end_on date not null, min_days integer not null check(min_days between 1 and 365),
 adjustment_pct integer not null check(adjustment_pct between -20 and 25),
 active boolean not null default true,
 approved_by uuid not null references public.profiles(id) on delete restrict,
 created_at timestamptz not null default clock_timestamp(),
 check(isfinite(start_on) and isfinite(end_on) and end_on>start_on and end_on-start_on<=365 and min_days<=end_on-start_on)
);
create index pricing_rules_vehicle on public.pricing_rules(vehicle_id,active,start_on,end_on);
alter table public.pricing_rules enable row level security;
revoke all on public.pricing_rules from public,anon,authenticated;
grant select on public.pricing_rules to authenticated;
create policy pricing_rules_admin on public.pricing_rules for select to authenticated using((select idrive_private.is_admin()));
create function public.approve_pricing_rule(p_id uuid,p_vehicle_id uuid,p_start_on date,p_end_on date,p_min_days integer,p_adjustment_pct integer,p_expected_rate integer)
returns public.pricing_rules language plpgsql security definer set search_path='' as $$
declare v public.vehicles%rowtype; rr public.pricing_rules%rowtype;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_vehicle_id is null or p_start_on is null or p_end_on is null or p_min_days is null or p_adjustment_pct is null or p_expected_rate is null
 or not isfinite(p_start_on) or not isfinite(p_end_on) or p_start_on<(now() at time zone 'Europe/Paris')::date or p_end_on-p_start_on not between 1 and 365
 or p_start_on>(now() at time zone 'Europe/Paris')::date+730 or p_min_days not between 1 and p_end_on-p_start_on or p_adjustment_pct not between -20 and 25 then
 raise exception 'invalid pricing rule' using errcode='22023';end if;
 select * into v from public.vehicles where id=p_vehicle_id for update;
 if not found or not v.is_active or v.on_request or v.daily_rate_cents<>p_expected_rate then raise exception 'vehicle price changed or unavailable' using errcode='22023';end if;
 select * into rr from public.pricing_rules where id=p_id;
 if found then
  if rr.vehicle_id=p_vehicle_id and rr.start_on=p_start_on and rr.end_on=p_end_on and rr.min_days=p_min_days and rr.adjustment_pct=p_adjustment_pct then return rr;end if;
  raise exception 'operation id already used' using errcode='22023';
 end if;
 insert into public.pricing_rules(id,vehicle_id,start_on,end_on,min_days,adjustment_pct,approved_by)
 values(p_id,p_vehicle_id,p_start_on,p_end_on,p_min_days,p_adjustment_pct,auth.uid()) returning * into rr;
 return rr;
end $$;
create function public.disable_pricing_rule(p_id uuid) returns public.pricing_rules
language plpgsql security definer set search_path='' as $$
declare rr public.pricing_rules%rowtype;vid uuid;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 select vehicle_id into vid from public.pricing_rules where id=p_id;
 if not found then raise exception 'rule not found' using errcode='22023';end if;
 perform 1 from public.vehicles where id=vid for update;
 update public.pricing_rules set active=false where id=p_id returning * into rr;
 return rr;
end $$;
create function idrive_private.next_daily_rate(p_vehicle uuid,p_start date,p_end date,p_base integer) returns integer
language sql stable security definer set search_path='' as $$
 select greatest(100,least(1000000,round(p_base::numeric*(100+coalesce(
 (select adjustment_pct from public.pricing_rules where vehicle_id=p_vehicle and active
 and start_on<=p_start and end_on>=p_end and p_end-p_start>=min_days order by created_at desc,id desc limit 1),0))/100)::integer));
$$;
revoke all on function idrive_private.next_daily_rate(uuid,date,date,integer) from public,anon,authenticated;
revoke all on function public.approve_pricing_rule(uuid,uuid,date,date,integer,integer,integer),public.disable_pricing_rule(uuid) from public,anon,authenticated;
grant execute on function public.approve_pricing_rule(uuid,uuid,date,date,integer,integer,integer),public.disable_pricing_rule(uuid) to authenticated;

-- Delivery request: private address, separate quote, never a charge.
create table public.delivery_requests(
 id uuid primary key, reservation_id uuid not null references public.reservations(id) on delete restrict,
 customer_id uuid not null references public.profiles(id) on delete restrict,
 kind text not null check(kind in ('departure','return')),
 address text not null check(char_length(btrim(address)) between 6 and 250),
 scheduled_on date not null, slot text not null check(slot in ('morning','afternoon','evening')),
 distance_km integer not null check(distance_km between 1 and 200),
 fee_cents integer check(fee_cents between 2620 and 26500),
 status text not null default 'requested' check(status in ('requested','offered','accepted','en_route','completed','cancelled')),
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 unique(reservation_id,kind),check(status in ('requested','cancelled') or fee_cents is not null)
);
alter table public.delivery_requests enable row level security;
revoke all on public.delivery_requests from public,anon,authenticated;
grant select on public.delivery_requests to authenticated;
create policy delivery_read on public.delivery_requests for select to authenticated using(customer_id=(select auth.uid()) or (select idrive_private.is_admin()));
create function public.request_delivery(p_id uuid,p_reservation_id uuid,p_kind text,p_address text,p_slot text,p_distance integer)
returns public.delivery_requests language plpgsql security definer set search_path='' as $$
declare r public.reservations%rowtype;d public.delivery_requests%rowtype;day date;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role='client') then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_reservation_id is null or p_kind is null or p_kind not in ('departure','return') or p_address is null or char_length(btrim(p_address)) not between 6 and 250 or p_slot is null or p_slot not in ('morning','afternoon','evening') or p_distance is null or p_distance not between 1 and 200 then raise exception 'invalid delivery request' using errcode='22023';end if;
 select * into r from public.reservations where id=p_reservation_id for update;
 if not found or r.customer_id<>auth.uid() or r.status<>'confirmed' then raise exception 'reservation not accessible' using errcode='42501';end if;
 day:=case when p_kind='departure' then r.start_date else r.end_date end;
 if day<(now() at time zone 'Europe/Paris')::date then raise exception 'past appointment' using errcode='22023';end if;
 select * into d from public.delivery_requests where reservation_id=r.id and kind=p_kind;
 if found then
  if d.id=p_id and d.address=btrim(p_address) and d.slot=p_slot and d.distance_km=p_distance then return d;end if;
  raise exception 'appointment already requested' using errcode='23505';
 end if;
 insert into public.delivery_requests(id,reservation_id,customer_id,kind,address,scheduled_on,slot,distance_km)
 values(p_id,r.id,r.customer_id,p_kind,btrim(p_address),day,p_slot,p_distance) returning * into d;
 return d;
end $$;
create function public.advance_delivery(p_id uuid,p_action text,p_distance integer default null,p_expected_fee integer default null)
returns public.delivery_requests language plpgsql security definer set search_path='' as $$
declare d public.delivery_requests%rowtype;r public.reservations%rowtype;adm boolean:=idrive_private.is_admin();rid uuid;
begin
 if auth.uid() is null then raise exception 'not permitted' using errcode='42501';end if;
 select reservation_id into rid from public.delivery_requests where id=p_id;
 if not found then raise exception 'not accessible' using errcode='42501';end if;
 select * into r from public.reservations where id=rid for update;
 select * into d from public.delivery_requests where id=p_id for update;
 if not adm and d.customer_id<>auth.uid() then raise exception 'not accessible' using errcode='42501';end if;
 if p_action='cancelled' and d.status in ('requested','offered','accepted') then
  update public.delivery_requests set status='cancelled',updated_at=clock_timestamp() where id=p_id returning * into d;return d;
 end if;
 if r.status<>'confirmed' then raise exception 'reservation no longer confirmed' using errcode='22023';end if;
 if adm and p_action='offered' and d.status='requested' and p_distance between 1 and 200 then
  update public.delivery_requests set status='offered',distance_km=p_distance,fee_cents=2500+120*p_distance,updated_at=clock_timestamp() where id=p_id returning * into d;
 elsif not adm and p_action='accepted' and d.status='offered' and p_expected_fee=d.fee_cents then
  update public.delivery_requests set status='accepted',updated_at=clock_timestamp() where id=p_id returning * into d;
 elsif adm and ((p_action='en_route' and d.status='accepted' and d.scheduled_on=(now() at time zone 'Europe/Paris')::date) or (p_action='completed' and d.status='en_route')) then
  update public.delivery_requests set status=p_action,updated_at=clock_timestamp() where id=p_id returning * into d;
 else raise exception 'transition not permitted' using errcode='22023';
 end if;
 return d;
end $$;
revoke all on function public.request_delivery(uuid,uuid,text,text,text,integer),public.advance_delivery(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.request_delivery(uuid,uuid,text,text,text,integer),public.advance_delivery(uuid,text,integer,integer) to authenticated;

-- Short-lived, opaque pass: only digest stored, verification admin-only.
create table idrive_private.digital_passes(
 reservation_id uuid primary key references public.reservations(id) on delete cascade,
 token_hash bytea not null unique, expires_at timestamptz not null
);
revoke all on table idrive_private.digital_passes from public,anon,authenticated;
create function public.issue_digital_pass(p_reservation_id uuid) returns table(token text,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare r public.reservations%rowtype;t text;expiry timestamptz;day date:=(now() at time zone 'Europe/Paris')::date;
begin
 if auth.uid() is null then raise exception 'not accessible' using errcode='42501';end if;
 select * into r from public.reservations where id=p_reservation_id for update;
 if not found or r.customer_id<>auth.uid() or r.status<>'confirmed' or r.end_date<day or day<r.start_date-1 then raise exception 'pass unavailable' using errcode='42501';end if;
 t:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 expiry:=clock_timestamp()+interval '10 minutes';
 insert into idrive_private.digital_passes(reservation_id,token_hash,expires_at) values(r.id,sha256(convert_to(t,'UTF8')),expiry)
 on conflict(reservation_id) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at;
 return query select t,expiry;
end $$;
create function public.verify_digital_pass(p_token text) returns table(reservation_id uuid,vehicle_id uuid,start_date date,end_date date,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then return;end if;
 return query select r.id,r.vehicle_id,r.start_date,r.end_date,d.expires_at from idrive_private.digital_passes d join public.reservations r on r.id=d.reservation_id
 where d.token_hash=sha256(convert_to(p_token,'UTF8')) and d.expires_at>clock_timestamp() and r.status='confirmed'
 and (now() at time zone 'Europe/Paris')::date between r.start_date-1 and r.end_date;
end $$;
revoke all on function public.issue_digital_pass(uuid),public.verify_digital_pass(text) from public,anon,authenticated;
grant execute on function public.issue_digital_pass(uuid),public.verify_digital_pass(text) to authenticated;

-- Per-account quota for optional external AI interpretation; no prompt stored.
create table idrive_private.concierge_quotas(user_id uuid primary key references public.profiles(id) on delete cascade,window_on date not null,used integer not null check(used between 1 and 12));
revoke all on idrive_private.concierge_quotas from public,anon,authenticated;
create function public.claim_concierge_query() returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();today date:=(now() at time zone 'UTC')::date;used_count integer;
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid and role='client') then raise exception 'not permitted' using errcode='42501';end if;
 insert into idrive_private.concierge_quotas(user_id,window_on,used) values(uid,today,1)
 on conflict(user_id) do update set used=case when concierge_quotas.window_on<excluded.window_on then 1 else concierge_quotas.used+1 end,window_on=excluded.window_on
 where concierge_quotas.window_on<excluded.window_on or concierge_quotas.used<12 returning used into used_count;
 return used_count is not null;
end $$;
revoke all on function public.claim_concierge_query() from public,anon,authenticated;
grant execute on function public.claim_concierge_query() to authenticated;

-- Both quote and writer use the identical effective rate, with the original snapshot, collision and consent checks.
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
  values (p_request_id,uid,p_vehicle_id,p_start,p_end,idrive_private.next_daily_rate(selected.id,p_start,p_end,selected.daily_rate_cents),extra,normalized)
  returning * into result;
  return result;
exception when exclusion_violation then
  raise exception 'vehicle already reserved for this period' using errcode='23P01';
end;
$$;

create or replace function public.get_reservation_quote(p_vehicle_id uuid, p_start date, p_end date, p_options text[])
returns table(days integer, daily_rate_cents integer, option_daily_cents integer,
  base_cents bigint, options_cents bigint, total_cents bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  v public.vehicles%rowtype;
  extra integer;
  duration integer;
  rate integer;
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
  rate:=idrive_private.next_daily_rate(v.id,p_start,p_end,v.daily_rate_cents);
  return query select duration,rate,extra,
    duration::bigint*rate,duration::bigint*extra,duration::bigint*(rate+extra);
end;
$$;

commit;
