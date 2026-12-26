-- iDrive Exclusif: club points and requests. No payment, automatic discount or reservation priority.
begin;
create table public.club_points (
 id uuid primary key,
 customer_id uuid not null references public.profiles(id) on delete restrict,
 delta integer not null check(delta between -100000 and 100000 and delta<>0),
 reason text not null check(char_length(btrim(reason)) between 3 and 160),
 created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index club_points_customer on public.club_points(customer_id,created_at);
create table public.club_offers (
 id uuid primary key,
 kind text not null check(kind in ('benefit','vehicle','event')),
 title text not null check(char_length(btrim(title)) between 3 and 90),
 description text not null check(char_length(btrim(description)) between 3 and 600),
 min_tier integer not null check(min_tier between 0 and 3),
 vehicle_id uuid references public.vehicles(id) on delete restrict,
 event_on date,
 published boolean not null default false,
 version integer not null default 1 check(version>0),
 updated_at timestamptz not null default now(),
 check((kind='vehicle')=(vehicle_id is not null)),
 check((kind='event')=(event_on is not null))
);
create table public.club_requests (
 id uuid primary key,
 customer_id uuid not null references public.profiles(id) on delete restrict,
 kind text not null check(kind in ('concierge','benefit','vehicle','event')),
 offer_id uuid references public.club_offers(id) on delete restrict,
 title text not null check(char_length(btrim(title)) between 3 and 90),
 details text not null check(char_length(btrim(details)) between 5 and 600),
 status text not null default 'pending' check(status in ('pending','handled','declined','withdrawn')),
 reply text not null default '' check(char_length(reply)<=600),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check((kind='concierge')=(offer_id is null))
);
create index club_requests_customer on public.club_requests(customer_id,created_at);
create unique index club_request_open_offer on public.club_requests(customer_id,offer_id) where status='pending' and offer_id is not null;
alter table public.club_points enable rec level security;
alter table public.club_offers enable rec level security;
alter table public.club_requests enable rec level security;
revoke all on public.club_points,public.club_offers,public.club_requests from public,anon,authenticated;
grant select on public.club_points,public.club_offers,public.club_requests to authenticated;
create policy club_points_read on public.club_points for select to authenticated using(customer_id=(select auth.uid()) or (select idrive_private.is_admin()));
create policy club_requests_read on public.club_requests for select to authenticated using(customer_id=(select auth.uid()) or (select idrive_private.is_admin()));
create policy club_offers_read on public.club_offers for select to authenticated using(published or (select idrive_private.is_admin()));

-- All points are recorded after admin verification, not inferred from payments or date expiry.
create function public.club_record_points(p_id uuid,p_customer_id uuid,p_delta integer,p_reason text)
returns public.club_points language plpgsql security definer set search_path='' as $$
declare rec public.club_points%rowtype; balance bigint;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_customer_id is null or p_delta is null or p_delta=0 or p_delta not between -100000 and 100000
 or p_reason is null or char_length(btrim(p_reason)) not between 3 and 160 then raise exception 'invalid points' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(72626003);
 select * into rec from public.club_points where id=p_id;
 if found then
  if rec.customer_id=p_customer_id and rec.delta=p_delta and rec.reason=btrim(p_reason) then return rec;end if;
  raise exception 'operation id used' using errcode='22023';
 end if;
 if not exists(select 1 from public.profiles where id=p_customer_id and role='client') then raise exception 'invalid client' using errcode='22023';end if;
 select coalesce(sum(delta),0) into balance from public.club_points where customer_id=p_customer_id;
 if balance+p_delta not between 0 and 1000000 then raise exception 'invalid balance' using errcode='22023';end if;
 insert into public.club_points(id,customer_id,delta,reason) values(p_id,p_customer_id,p_delta,btrim(p_reason)) returning * into rec;
 return rec;
end $$;

create function public.club_save_offer(p_id uuid,p_kind text,p_title text,p_description text,p_min_tier integer,p_vehicle_id uuid,p_event_on date,p_published boolean,p_expected integer)
returns public.club_offers language plpgsql security definer set search_path='' as $$
declare rec public.club_offers%rowtype;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_kind is null or p_kind not in ('benefit','vehicle','event') or p_title is null or char_length(btrim(p_title)) not between 3 and 90
 or p_description is null or char_length(btrim(p_description)) not between 3 and 600 or p_min_tier is null or p_min_tier not between 0 and 3 or p_published is null
 or (p_kind='vehicle')<>(p_vehicle_id is not null) or (p_kind='event')<>(p_event_on is not null)
 or (p_event_on is not null and (not isfinite(p_event_on) or p_event_on<date '2000-01-01' or p_event_on>(now() at time zone 'Europe/Paris')::date+730))
 then raise exception 'invalid offer' using errcode='22023';end if;
 if p_vehicle_id is not null and not exists(select 1 from public.vehicles where id=p_vehicle_id and (is_active or not p_published)) then raise exception 'invalid vehicle' using errcode='22023';end if;
 if p_published and p_event_on<(now() at time zone 'Europe/Paris')::date then raise exception 'past event' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(72626003);
 select * into rec from public.club_offers where id=p_id;
 if found then
  if rec.version is distinct from p_expected then raise exception 'offer changed; reload' using errcode='22023';end if;
  update public.club_offers set kind=p_kind,title=btrim(p_title),description=btrim(p_description),min_tier=p_min_tier,vehicle_id=p_vehicle_id,event_on=p_event_on,published=p_published,version=version+1,updated_at=now() where id=p_id returning * into rec;
 else
  if p_expected is not null then raise exception 'unknown offer' using errcode='22023';end if;
  insert into public.club_offers(id,kind,title,description,min_tier,vehicle_id,event_on,published)
  values(p_id,p_kind,btrim(p_title),btrim(p_description),p_min_tier,p_vehicle_id,p_event_on,p_published) returning * into rec;
 end if;
 return rec;
end $$;

create function public.club_create_request(p_id uuid,p_offer_id uuid,p_title text,p_details text)
returns public.club_requests language plpgsql security definer set search_path='' as $$
declare rec public.club_requests%rowtype; offer public.club_offers%rowtype; balance bigint; tier integer; uid uuid:=auth.uid();
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid and role='client') then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_details is null or char_length(btrim(p_details)) not between 5 and 600
 or (p_offer_id is null and (p_title is null or char_length(btrim(p_title)) not between 3 and 90))
 then raise exception 'invalid request' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(72626003);
 select * into rec from public.club_requests where id=p_id;
 if found then
  if rec.customer_id=uid and rec.offer_id is not distinct from p_offer_id and rec.details=btrim(p_details) and (p_offer_id is not null or rec.title=btrim(p_title)) then return rec;end if;
  raise exception 'request id used' using errcode='22023';
 end if;
 if (select count(*) from public.club_requests where customer_id=uid and status='pending')>=10 then raise exception 'too many pending requests' using errcode='22023';end if;
 if p_offer_id is not null then
  select * into offer from public.club_offers where id=p_offer_id and published;
  if not found or (offer.kind='event' and offer.event_on<(now() at time zone 'Europe/Paris')::date)
   or (offer.kind='vehicle' and not exists(select 1 from public.vehicles where id=offer.vehicle_id and is_active)) then raise exception 'offer unavailable' using errcode='22023';end if;
  select coalesce(sum(delta),0) into balance from public.club_points where customer_id=uid;
  tier:=case when balance>=5000 then 3 when balance>=2000 then 2 when balance>=500 then 1 else 0 end;
  if tier<offer.min_tier then raise exception 'tier insufficient' using errcode='42501';end if;
 end if;
 insert into public.club_requests(id,customer_id,kind,offer_id,title,details)
 values(p_id,uid,coalesce(offer.kind,'concierge'),p_offer_id,case when p_offer_id is null then btrim(p_title) else offer.title end,btrim(p_details)) returning * into rec;
 return rec;
end $$;

create function public.club_resolve_request(p_id uuid,p_status text,p_reply text)
returns public.club_requests language plpgsql security definer set search_path='' as $$
declare rec public.club_requests%rowtype; is_admin boolean:=idrive_private.is_admin();
begin
 if auth.uid() is null then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_status is null or p_status not in ('handled','declined','withdrawn') or p_reply is null or char_length(btrim(p_reply))>600 then raise exception 'invalid decision' using errcode='22023';end if;
 select * into rec from public.club_requests where id=p_id for update;
 if not found or not (is_admin or (rec.customer_id=auth.uid() and p_status='withdrawn' and p_reply=''))
 or (is_admin and (p_status='withdrawn' or char_length(btrim(p_reply))<3)) then raise exception 'not permitted' using errcode='42501';end if;
 if rec.status=p_status and rec.reply=btrim(p_reply) then return rec;end if;
 if rec.status<>'pending' then raise exception 'already resolved' using errcode='22023';end if;
 update public.club_requests set status=p_status,reply=btrim(p_reply),updated_at=now() where id=p_id returning * into rec;
 return rec;
end $$;
revoke all on function public.club_record_points(uuid,uuid,integer,text),public.club_save_offer(uuid,text,text,text,integer,uuid,date,boolean,integer),public.club_create_request(uuid,uuid,text,text),public.club_resolve_request(uuid,text,text) from public,anon,authenticated;
grant execute on function public.club_record_points(uuid,uuid,integer,text),public.club_save_offer(uuid,text,text,text,integer,uuid,date,boolean,integer),public.club_create_request(uuid,uuid,text,text),public.club_resolve_request(uuid,text,text) to authenticated;
commit;
