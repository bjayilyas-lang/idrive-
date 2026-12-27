-- V6 additive workflows. No payments, booking mutations, public private-data links or mail.
begin;
create function idrive_private.v6_free(p_vehicle uuid,p_start date,p_end date) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.vehicles v where v.id=p_vehicle and v.is_active and not v.on_request)
 and not exists(select 1 from public.reservations r where r.vehicle_id=p_vehicle and r.status in ('pending','confirmed') and r.start_date<p_end and p_start<r.end_date);
$$;
revoke all on function idrive_private.v6_free(uuid,date,date) from public,anon,authenticated;
create function public.v6_radar(p_start date,p_length integer) returns table(vehicle_id uuid,day date,available boolean)
language plpgsql stable security definer set search_path='' as $$
declare today date:=(now() at time zone 'Europe/Paris')::date;
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501';end if;
 if p_start is null or p_length is null or not isfinite(p_start) or p_length not between 1 and 14 or p_start<today or p_start+p_length>today+365 then raise exception 'invalid calendar' using errcode='22023';end if;
 return query select v.id,p_start+g.i,idrive_private.v6_free(v.id,p_start+g.i,p_start+g.i+1)
 from public.vehicles v cross join generate_series(0,p_length-1) as g(i) where v.is_active and not v.on_request order by v.id,g.i;
end $$;
create table public.v6_watches(
 id uuid primary key,customer_id uuid not null references public.profiles(id) on delete cascade,vehicle_id uuid not null references public.vehicles(id) on delete cascade,
 start_on date not null,end_on date not null,created_at timestamptz not null default now(),
 check(isfinite(start_on) and isfinite(end_on) and end_on-start_on between 1 and 30),unique(customer_id,vehicle_id,start_on,end_on)
);
alter table public.v6_watches enable row level security;
revoke all on public.v6_watches from public,anon,authenticated;
grant select on public.v6_watches to authenticated;
create policy v6_watches_owner on public.v6_watches for select to authenticated using(customer_id=(select auth.uid()));
create function public.v6_watch(p_id uuid,p_vehicle uuid,p_start date,p_end date) returns public.v6_watches
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();today date:=(now() at time zone 'Europe/Paris')::date;w public.v6_watches%rowtype;
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid and role='client') then raise exception 'client required' using errcode='42501';end if;
 if p_id is null or p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_start<today or p_end>today+365 or p_end-p_start not between 1 and 30 or not exists(select 1 from public.vehicles where id=p_vehicle and is_active and not on_request) then raise exception 'invalid watch' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('v6-watch:'||uid::text,0));
 select * into w from public.v6_watches where customer_id=uid and vehicle_id=p_vehicle and start_on=p_start and end_on=p_end;
 if found then return w;end if;
 if (select count(*) from public.v6_watches where customer_id=uid)>=20 then raise exception 'watch limit' using errcode='22023';end if;
 insert into public.v6_watches(id,customer_id,vehicle_id,start_on,end_on) values(p_id,uid,p_vehicle,p_start,p_end) returning * into w;return w;
end $$;
create function public.v6_unwatch(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'client required' using errcode='42501';end if;
 delete from public.v6_watches where id=p_id and customer_id=auth.uid();
end $$;
create function public.v6_watch_status() returns table(id uuid,vehicle_id uuid,start_on date,end_on date,available boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'client required' using errcode='42501';end if;
 return query select w.id,w.vehicle_id,w.start_on,w.end_on,w.start_on>=(now() at time zone 'Europe/Paris')::date and idrive_private.v6_free(w.vehicle_id,w.start_on,w.end_on)
 from public.v6_watches w where w.customer_id=auth.uid() order by w.created_at desc;
end $$;

create table public.v6_requests(
 id uuid primary key, customer_id uuid not null references public.profiles(id) on delete restrict,
 kind text not null check(kind in ('convoy','extension','upgrade','gift','viewing')),
 vehicle_ids uuid[] not null check(cardinality(vehicle_ids) between 1 and 4 and array_position(vehicle_ids,null) is null),
 reservation_id uuid references public.reservations(id) on delete restrict,
 start_on date,end_on date,slot text,variant text,units integer,
 estimate_cents bigint not null check(estimate_cents between -365000000 and 1500000000),
 offer_cents bigint check(offer_cents between -365000000 and 1500000000),
 meeting_url text check(meeting_url is null or char_length(meeting_url)<=400),
 status text not null default 'requested' check(status in ('requested','offered','accepted','completed','cancelled','declined')),
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 check(status not in ('offered','accepted','completed') or offer_cents is not null)
);
create index v6_requests_customer on public.v6_requests(customer_id,created_at desc);
alter table public.v6_requests enable row level security;
revoke all on public.v6_requests from public,anon,authenticated;
grant select on public.v6_requests to authenticated;
create policy v6_requests_read on public.v6_requests for select to authenticated using(customer_id=(select auth.uid()) or (select idrive_private.is_admin()));

-- Only two explicitly permitted HTTPS provider paths; no arbitrary links, credentials, or redirects.
create function idrive_private.v6_meeting(p_url text) returns boolean language sql immutable set search_path='' as $$
 select coalesce(char_length(p_url)<=400 and (p_url ~ '^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$' or p_url ~ '^https://(www\.)?zoom\.us/j/[0-9]{9,11}(\?pwd=[A-Za-z0-9._~-]{1,100})?$'),false)
$$;
revoke all on function idrive_private.v6_meeting(text) from public,anon,authenticated;
create function idrive_private.v6_request_ready(p_kind text,p_ids uuid[],p_reservation uuid,p_start date,p_end date) returns boolean
language sql stable security definer set search_path='' as $$
 select (p_reservation is null or exists(select 1 from public.reservations where id=p_reservation and status='confirmed'))
 and not exists(select 1 from unnest(p_ids) as u(id) where not exists(select 1 from public.vehicles v where v.id=u.id and v.is_active and not v.on_request))
 and (p_kind='gift' or p_start>=(now() at time zone 'Europe/Paris')::date)
 and (p_kind in ('gift','viewing') or not exists(select 1 from unnest(p_ids) as u(id) where not idrive_private.v6_free(u.id,p_start,p_end)));
$$;
revoke all on function idrive_private.v6_request_ready(text,uuid[],uuid,date,date) from public,anon,authenticated;
create function public.v6_create_request(p_id uuid,p_kind text,p_ids uuid[],p_reservation uuid,p_start date,p_end date,p_slot text,p_variant text,p_units integer)
returns public.v6_requests language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();today date:=(now() at time zone 'Europe/Paris')::date;r public.reservations%rowtype;v public.v6_requests%rowtype;amount bigint;n integer;
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid and role='client') then raise exception 'client required' using errcode='42501';end if;
 if p_id is null or p_kind is null or p_kind not in ('convoy','extension','upgrade','gift','viewing') or p_ids is null or cardinality(p_ids) not between 1 and 4 or array_position(p_ids,null) is not null or (select count(distinct u.id) from unnest(p_ids) as u(id))<>cardinality(p_ids) then raise exception 'invalid request' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('v6-request:'||uid::text,0));
 select * into v from public.v6_requests where id=p_id;
 if found then
  if v.customer_id=uid and v.kind=p_kind and v.vehicle_ids=p_ids and v.reservation_id is not distinct from p_reservation and v.start_on is not distinct from p_start and v.end_on is not distinct from p_end and v.slot is not distinct from p_slot and v.variant is not distinct from p_variant and v.units is not distinct from p_units then return v;end if;
  raise exception 'request id already used' using errcode='22023';
 end if;
 if (select count(*) from public.v6_requests where customer_id=uid and status in ('requested','offered','accepted'))>=30 then raise exception 'request limit' using errcode='22023';end if;
 if p_kind<>'gift' then
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_start<today or p_end>today+365 or p_end-p_start not between 1 and 365 then raise exception 'invalid period' using errcode='22023';end if;
  n:=p_end-p_start;
 end if;
 if p_kind='convoy' then
  if cardinality(p_ids) not between 2 and 4 or p_reservation is not null or n>30 or p_slot is not null or p_units is not null or p_variant is null or p_variant not in ('weekend','wedding','friends','business') then raise exception 'invalid convoy' using errcode='22023';end if;
 elsif p_kind in ('extension','upgrade') then
  if cardinality(p_ids)<>1 or p_reservation is null or p_slot is not null or p_variant is not null or p_units is not null then raise exception 'invalid change' using errcode='22023';end if;
  select * into r from public.reservations where id=p_reservation;
  if not found or r.customer_id<>uid or r.status<>'confirmed' or r.end_date<today then raise exception 'reservation not accessible' using errcode='42501';end if;
  if p_kind='extension' and (p_ids[1]<>r.vehicle_id or p_start<>r.end_date or n>30) or p_kind='upgrade' and (p_ids[1]=r.vehicle_id or r.start_date<today or p_start<>r.start_date or p_end<>r.end_date) then raise exception 'invalid change dates' using errcode='22023';end if;
 elsif p_kind='gift' then
  if cardinality(p_ids)<>1 or p_reservation is not null or p_start is not null or p_end is not null or p_slot is not null or p_variant is null or p_variant not in ('discovery','signature','exception') or p_units is null or p_units not between 1 and 3 then raise exception 'invalid gift' using errcode='22023';end if;
 elsif p_kind='viewing' then
  if cardinality(p_ids)<>1 or p_reservation is not null or n<>1 or p_variant is not null or p_units is not null or p_slot is null or p_slot not in ('morning','afternoon','evening') then raise exception 'invalid viewing' using errcode='22023';end if;
 end if;
 if not idrive_private.v6_request_ready(p_kind,p_ids,p_reservation,p_start,p_end) then raise exception 'service or dates unavailable' using errcode='22023';end if;
 if p_kind='viewing' then amount:=0;
 elsif p_kind='gift' then select daily_rate_cents::bigint*p_units into amount from public.vehicles where id=p_ids[1];
 else
  select sum(idrive_private.next_daily_rate(id,p_start,p_end,daily_rate_cents)::bigint*n) into amount from public.vehicles where id=any(p_ids);
  if p_kind='extension' then amount:=amount+n::bigint*r.option_daily_cents;elsif p_kind='upgrade' then amount:=amount-n::bigint*r.daily_rate_cents;end if;
 end if;
 insert into public.v6_requests(id,customer_id,kind,vehicle_ids,reservation_id,start_on,end_on,slot,variant,units,estimate_cents)
 values(p_id,uid,p_kind,p_ids,p_reservation,p_start,p_end,p_slot,p_variant,p_units,amount) returning * into v;return v;
end $$;
create function public.v6_advance_request(p_id uuid,p_action text,p_amount bigint,p_meeting text)
returns public.v6_requests language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();adm boolean:=idrive_private.is_admin();v public.v6_requests%rowtype;
begin
 if uid is null then raise exception 'not permitted' using errcode='42501';end if;
 select * into v from public.v6_requests where id=p_id for update;
 if not found or (not adm and v.customer_id<>uid) then raise exception 'not accessible' using errcode='42501';end if;
 if p_action='cancelled' and v.status in ('requested','offered','accepted') then
  update public.v6_requests set status=p_action,updated_at=clock_timestamp() where id=p_id returning * into v;
 elsif p_action='declined' and adm and v.status in ('requested','offered') then
  update public.v6_requests set status=p_action,updated_at=clock_timestamp() where id=p_id returning * into v;
 elsif p_action='offered' and adm and v.status='requested' then
  if p_amount is null or p_amount not between (case when v.kind='upgrade' then -365000000 else 0 end) and 1500000000 or (v.kind='viewing' and (p_amount<>0 or not idrive_private.v6_meeting(p_meeting))) or (v.kind<>'viewing' and p_meeting is not null) or not idrive_private.v6_request_ready(v.kind,v.vehicle_ids,v.reservation_id,v.start_on,v.end_on) then raise exception 'invalid proposal' using errcode='22023';end if;
  if v.kind='viewing' then perform pg_advisory_xact_lock(hashtextextended('v6-viewing:'||v.start_on::text||':'||v.slot,0));end if;
  if v.kind='viewing' and exists(select 1 from public.v6_requests x where x.kind='viewing' and x.start_on=v.start_on and x.slot=v.slot and x.status in ('offered','accepted') and x.id<>v.id) then raise exception 'slot unavailable' using errcode='22023';end if;
  update public.v6_requests set status=p_action,offer_cents=p_amount,meeting_url=p_meeting,updated_at=clock_timestamp() where id=p_id returning * into v;
 elsif p_action='accepted' and not adm and v.status='offered' then
  if p_amount is distinct from v.offer_cents or not idrive_private.v6_request_ready(v.kind,v.vehicle_ids,v.reservation_id,v.start_on,v.end_on) then raise exception 'proposal invalid or availability changed' using errcode='22023';end if;
  update public.v6_requests set status=p_action,updated_at=clock_timestamp() where id=p_id returning * into v;
 elsif p_action='completed' and adm and v.status='accepted' then
  update public.v6_requests set status=p_action,updated_at=clock_timestamp() where id=p_id returning * into v;
 else raise exception 'transition not permitted' using errcode='22023';end if;
 return v;
end $$;
-- Privileges: all writes and availability checks are scoped RPCs only.
revoke all on function public.v6_radar(date,integer),public.v6_watch(uuid,uuid,date,date),public.v6_unwatch(uuid),public.v6_watch_status(),public.v6_create_request(uuid,text,uuid[],uuid,date,date,text,text,integer),public.v6_advance_request(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.v6_radar(date,integer),public.v6_watch(uuid,uuid,date,date),public.v6_unwatch(uuid),public.v6_watch_status(),public.v6_create_request(uuid,text,uuid[],uuid,date,date,text,text,integer),public.v6_advance_request(uuid,text,bigint,text) to authenticated;
commit;
