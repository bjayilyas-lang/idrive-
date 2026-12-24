-- Phase 3.3: manual estimates. These do not hold inventory or create bookings.
begin;
create table public.manual_quotes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  request_id uuid not null,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  vehicle_label text not null,
  city text not null,
  start_date date not null,
  end_date date not null,
  details text not null default '' check (char_length(details)<=500),
  status text not null default 'requested' check (status in ('requested','offered','accepted','declined','withdrawn','rejected')),
  total_cents integer check (total_cents between 100 and 100000000),
  offer_details text not null default '' check (char_length(offer_details)<=500),
  created_at timestamptz not null default now(),
  offered_at timestamptz,
  expires_at timestamptz,
  resolved_at timestamptz,
  constraint manual_quote_dates check (end_date > start_date and end_date-start_date <= 365),
  constraint manual_quote_retry unique(customer_id,request_id),
  constraint manual_quote_offer check (
    (total_cents is null and offered_at is null and expires_at is null and offer_details='' and status in ('requested','withdrawn','rejected'))
    or (total_cents is not null and offered_at is not null and expires_at is not null and expires_at>offered_at and status<>'requested')
  ),
  constraint manual_quote_resolution check ((status in ('requested','offered') and resolved_at is null) or (status not in ('requested','offered') and resolved_at is not null))
);
create index manual_quotes_customer_created on public.manual_quotes(customer_id,created_at desc);
alter table public.manual_quotes enable row level security;
revoke all on public.manual_quotes from public, anon, authenticated;
grant select on public.manual_quotes to authenticated;
create policy manual_quotes_read on public.manual_quotes for select to authenticated
using (customer_id=(select auth.uid()) or (select idrive_private.is_admin()));

create function public.request_manual_quote(p_vehicle_id uuid,p_start date,p_end date,p_details text,p_request_id uuid)
returns public.manual_quotes language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); v public.vehicles%rowtype; q public.manual_quotes%rowtype; note text:=btrim(coalesce(p_details,''));
begin
  if uid is null or not exists(select 1 from public.profiles where id=uid and role='client') then
    raise exception 'client authentication required' using errcode='42501';
  end if;
  if p_vehicle_id is null or p_request_id is null or p_start is null or p_end is null or char_length(note)>500 then
    raise exception 'invalid request' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('manual:'||uid::text||':'||p_request_id::text,0));
  select * into q from public.manual_quotes where customer_id=uid and request_id=p_request_id;
  if found then
    if q.vehicle_id<>p_vehicle_id or q.start_date<>p_start or q.end_date<>p_end or q.details<>note then
      raise exception 'request already used for different parameters' using errcode='22023';
    end if;
    return q;
  end if;
  if p_start<(now() at time zone 'Europe/Paris')::date or p_end<=p_start or p_end-p_start>365 then
    raise exception 'invalid dates' using errcode='22023';
  end if;
  select * into v from public.vehicles where id=p_vehicle_id for share;
  if not found or not v.is_active or not v.on_request then
    raise exception 'vehicle not eligible for manual quote' using errcode='22023';
  end if;
  insert into public.manual_quotes(customer_id,request_id,vehicle_id,vehicle_label,city,start_date,end_date,details)
  values(uid,p_request_id,v.id,v.brand||' '||v.model,v.city,p_start,p_end,note) returning * into q;
  return q;
end $$;

create function public.offer_manual_quote(p_quote_id uuid,p_total_cents integer,p_details text)
returns public.manual_quotes language plpgsql security definer set search_path='' as $$
declare q public.manual_quotes%rowtype; note text:=btrim(coalesce(p_details,''));
begin
  if auth.uid() is null or not idrive_private.is_admin() then raise exception 'admin required' using errcode='42501'; end if;
  if p_total_cents is null or p_total_cents not between 100 and 100000000 or char_length(note)>500 then
    raise exception 'invalid offer' using errcode='22023';
  end if;
  select * into q from public.manual_quotes where id=p_quote_id for update;
  if not found then raise exception 'quote not accessible' using errcode='42501'; end if;
  -- Retry of the exact offer cannot alter price, terms or expiration.
  if q.status='offered' and q.total_cents=p_total_cents and q.offer_details=note then return q; end if;
  if q.status<>'requested' or q.start_date<(now() at time zone 'Europe/Paris')::date then
    raise exception 'quote no longer open' using errcode='P3301';
  end if;
  if not exists(select 1 from public.vehicles where id=q.vehicle_id and is_active and on_request) then
    raise exception 'vehicle no longer eligible' using errcode='22023';
  end if;
  update public.manual_quotes set status='offered',total_cents=p_total_cents,offer_details=note,
    offered_at=now(),expires_at=now()+interval '7 days' where id=q.id returning * into q;
  return q;
end $$;

create function public.respond_manual_quote(p_quote_id uuid,p_status text,p_expected_total_cents integer default null)
returns public.manual_quotes language plpgsql security definer set search_path='' as $$
declare q public.manual_quotes%rowtype; admin_user boolean:=idrive_private.is_admin(); uid uuid:=auth.uid();
begin
  if uid is null or p_status is null or p_status not in ('accepted','declined','withdrawn','rejected') then
    raise exception 'not permitted' using errcode='42501';
  end if;
  select * into q from public.manual_quotes where id=p_quote_id for update;
  if not found or (not admin_user and q.customer_id<>uid) then
    raise exception 'quote not accessible' using errcode='42501';
  end if;
  if (admin_user and p_status<>'rejected') or (not admin_user and p_status='rejected') then
    raise exception 'transition not permitted' using errcode='42501';
  end if;
  if p_status='accepted' and (p_expected_total_cents is null or q.total_cents is distinct from p_expected_total_cents) then
    raise exception 'offer amount mismatch' using errcode='P3301';
  end if;
  if q.status=p_status then return q; end if;
  if admin_user and q.status in ('requested','offered') and p_status='rejected' then null;
  elsif not admin_user and q.status='requested' and p_status='withdrawn' then null;
  elsif not admin_user and q.status='offered' and p_status='declined' then null;
  elsif not admin_user and q.status='offered' and p_status='accepted' and q.expires_at>now() and q.start_date>=(now() at time zone 'Europe/Paris')::date
    and exists(select 1 from public.vehicles where id=q.vehicle_id and is_active and on_request) then null;
  else raise exception 'quote no longer open' using errcode='P3301';
  end if;
  update public.manual_quotes set status=p_status,resolved_at=now() where id=q.id returning * into q;
  return q;
end $$;
revoke all on function public.request_manual_quote(uuid,date,date,text,uuid),public.offer_manual_quote(uuid,integer,text),public.respond_manual_quote(uuid,text,integer) from public, anon, authenticated;
grant execute on function public.request_manual_quote(uuid,date,date,text,uuid),public.offer_manual_quote(uuid,integer,text),public.respond_manual_quote(uuid,text,integer) to authenticated;
commit;
