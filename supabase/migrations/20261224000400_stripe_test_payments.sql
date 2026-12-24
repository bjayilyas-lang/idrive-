-- Phase 3.4: Stripe sandbox only. No alteration to booking status or prices.
begin;
create table public.test_payments (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique references public.reservations(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  reservation_total_cents bigint not null check (reservation_total_cents>0),
  percentage smallint not null check (percentage in (30,100)),
  amount_cents integer not null check (amount_cents between 50 and 99999999),
  currency text not null default 'eur' check (currency='eur'),
  status text not null default 'creating' check (status in ('creating','open','paid','expired')),
  stripe_session_id text unique check (stripe_session_id is null or stripe_session_id ~ '^cs_test_[A-Za-z0-9]+$'),
  stripe_intent_id text unique check (stripe_intent_id is null or stripe_intent_id ~ '^pi_[A-Za-z0-9]+$'),
  return_origin text not null check (return_origin ~ '^https://[a-zA-Z0-9.-]+$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  paid_at timestamptz,
  constraint test_payment_total_consistency check (amount_cents=(reservation_total_cents*percentage+50)/100),
  constraint test_payment_state check (
    (status='creating' and stripe_session_id is null and stripe_intent_id is null and paid_at is null)
    or (status in ('open','expired') and stripe_session_id is not null and stripe_intent_id is null and paid_at is null)
    or (status='paid' and stripe_session_id is not null and stripe_intent_id is not null and paid_at is not null)
  )
);
create index test_payments_customer on public.test_payments(customer_id);
alter table public.test_payments enable row level security;
revoke all on public.test_payments from public, anon, authenticated;
grant select (id,reservation_id,customer_id,reservation_total_cents,percentage,amount_cents,currency,status,created_at,expires_at,paid_at) on public.test_payments to authenticated;
create policy test_payments_read on public.test_payments for select to authenticated
using (customer_id=(select auth.uid()) or (select idrive_private.is_admin()));

-- Append-only event receipt table; never expose raw events or payment identifiers.
create table public.test_payment_events (
  event_id text primary key check (event_id ~ '^evt_[A-Za-z0-9]+$'),
  payment_id uuid not null references public.test_payments(id) on delete restrict,
  event_type text not null check(event_type in ('checkout.session.completed','checkout.session.expired')),
  recorded_at timestamptz not null default now()
);
alter table public.test_payment_events enable row level security;
revoke all on public.test_payment_events from public, anon, authenticated;

-- One checkout per reservation in this pilot. A network retry reuses that
-- record, percentage and origin; no second checkout is created after expiry.
create function public.prepare_test_payment(p_customer_id uuid,p_reservation_id uuid,p_percentage integer,p_origin text)
returns public.test_payments language plpgsql security definer set search_path='' as $$
declare r public.reservations%rowtype; p public.test_payments%rowtype; cents bigint;
begin
  if p_customer_id is null or not exists(select 1 from public.profiles where id=p_customer_id and role='client') then
    raise exception 'not permitted' using errcode='42501';
  end if;
  if p_percentage is null or p_percentage not in (30,100) or p_origin is null or p_origin !~ '^https://[a-zA-Z0-9.-]+$' then
    raise exception 'invalid sandbox policy' using errcode='22023';
  end if;
  select * into r from public.reservations where id=p_reservation_id and customer_id=p_customer_id for update;
  if not found then raise exception 'not permitted' using errcode='42501'; end if;
  if r.status<>'confirmed' or r.start_date<(now() at time zone 'Europe/Paris')::date then
    raise exception 'reservation ineligible' using errcode='P3401';
  end if;
  select * into p from public.test_payments where reservation_id=r.id for update;
  if found then
    if p.status in ('paid','expired') or (p.status='creating' and p.created_at<now()-interval '10 minutes') then
      raise exception 'test checkout no longer reusable' using errcode='P3401';
    end if;
    return p;
  end if;
  cents:=(r.total_cents*p_percentage+50)/100;
  if cents not between 50 and 99999999 then raise exception 'sandbox amount outside supported range' using errcode='22023'; end if;
  insert into public.test_payments(reservation_id,customer_id,reservation_total_cents,percentage,amount_cents,return_origin,expires_at)
  values(r.id,p_customer_id,r.total_cents,p_percentage,cents::integer,p_origin,now()+interval '45 minutes') returning * into p;
  return p;
end $$;

-- Only the trusted Edge Function may bind the verified provider session.
create function public.bind_test_checkout(p_payment_id uuid,p_session_id text,p_amount_cents integer,p_currency text)
returns public.test_payments language plpgsql security definer set search_path='' as $$
declare p public.test_payments%rowtype;
begin
  select * into p from public.test_payments where id=p_payment_id for update;
  if not found or p_session_id is null or p_session_id !~ '^cs_test_[A-Za-z0-9]+$' or p_amount_cents is distinct from p.amount_cents or p_currency is distinct from p.currency then
    raise exception 'checkout mismatch' using errcode='P3401';
  end if;
  if p.stripe_session_id is not null and p.stripe_session_id<>p_session_id then
    raise exception 'checkout mismatch' using errcode='P3401';
  end if;
  if p.status='creating' then
    update public.test_payments set status='open',stripe_session_id=p_session_id where id=p.id returning * into p;
  end if;
  return p;
end $$;

-- Called after signature verification and canonical checkout retrieval.
-- Never treat a return URL, browser price, or checkout creation as a payment.
create function public.record_test_payment_event(p_event_id text,p_event_type text,p_payment_id uuid,p_session_id text,p_intent_id text,p_amount_cents integer,p_currency text)
returns public.test_payments language plpgsql security definer set search_path='' as $$
declare p public.test_payments%rowtype; existing public.test_payment_events%rowtype;
begin
  if p_event_id is null or p_event_id !~ '^evt_[A-Za-z0-9]+$' or p_event_type is null or p_event_type not in ('checkout.session.completed','checkout.session.expired') then
    raise exception 'invalid event' using errcode='22023';
  end if;
  select * into p from public.test_payments where id=p_payment_id for update;
  if not found or p_session_id is null or p_session_id !~ '^cs_test_[A-Za-z0-9]+$' or p_amount_cents is distinct from p.amount_cents or p_currency is distinct from p.currency or
    (p.stripe_session_id is not null and p.stripe_session_id<>p_session_id) then
    raise exception 'checkout mismatch' using errcode='P3401';
  end if;
  insert into public.test_payment_events(event_id,payment_id,event_type) values(p_event_id,p.id,p_event_type) on conflict(event_id) do nothing;
  if not found then
    select * into existing from public.test_payment_events where event_id=p_event_id;
    if existing.payment_id<>p.id or existing.event_type<>p_event_type then raise exception 'event mismatch' using errcode='P3401'; end if;
    return p;
  end if;
  if p_event_type='checkout.session.completed' then
    if p_intent_id is null or p_intent_id !~ '^pi_[A-Za-z0-9]+$' or (p.stripe_intent_id is not null and p.stripe_intent_id<>p_intent_id) then
      raise exception 'payment intent mismatch' using errcode='P3401';
    end if;
    if p.status<>'paid' then
      update public.test_payments set status='paid',stripe_session_id=p_session_id,stripe_intent_id=p_intent_id,paid_at=now() where id=p.id returning * into p;
    end if;
  elsif p.status in ('creating','open') then
    update public.test_payments set status='expired',stripe_session_id=p_session_id where id=p.id returning * into p;
  end if;
  return p;
end $$;

revoke all on function public.prepare_test_payment(uuid,uuid,integer,text),public.bind_test_checkout(uuid,text,integer,text),public.record_test_payment_event(text,text,uuid,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.prepare_test_payment(uuid,uuid,integer,text),public.bind_test_checkout(uuid,text,integer,text),public.record_test_payment_event(text,text,uuid,text,text,integer,text) to service_role;
commit;
