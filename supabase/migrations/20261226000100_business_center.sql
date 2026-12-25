-- Business Center: admin-only manual reconciliation; no real charge, payout or Stripe activation.
begin;
create table public.business_cash_entries (
 id uuid primary key,
 kind text not null check(kind in ('deposit','balance','deposit_refund','balance_refund','guarantee','guarantee_return','expense','expense_refund')),
 reservation_id uuid references public.reservations(id) on delete restrict,
 original_id uuid references public.business_cash_entries(id) on delete restrict,
 category text not null check(category in ('rental','guarantee','fleet','rent','staff','marketing','utilities','tax','fees','other')),
 amount_cents integer not null check(amount_cents between 1 and 365985500),
 movement_on date not null,
 reference text not null check(char_length(btrim(reference)) between 1 and 100),
 description text not null check(char_length(btrim(description)) between 1 and 160),
 method text not null check(method in ('bank','card','cash','other')),
 created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
 created_at timestamptz not null default now(),
 check ((kind in ('expense','expense_refund')) = (reservation_id is null)),
 check ((kind in ('deposit_refund','balance_refund','guarantee_return','expense_refund')) = (original_id is not null))
);
create unique index business_cash_reference on public.business_cash_entries(lower(btrim(reference)));
create index business_cash_day on public.business_cash_entries(movement_on);
create index business_cash_reservation on public.business_cash_entries(reservation_id);
create index business_cash_original on public.business_cash_entries(original_id);
create table public.business_invoice_refs (
 id uuid primary key,
 reservation_id uuid not null unique references public.reservations(id) on delete restrict,
 invoice_number text not null check(char_length(btrim(invoice_number)) between 1 and 100),
 issued_on date not null,
 amount_cents bigint not null check(amount_cents>0),
 created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
 created_at timestamptz not null default now()
);
create unique index business_invoice_number on public.business_invoice_refs(lower(btrim(invoice_number)));
create table public.business_month_goals (
 month_on date primary key check(extract(day from month_on)=1),
 amount_cents integer not null check(amount_cents between 1 and 1000000000),
 request_id uuid not null unique,
 updated_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
 updated_at timestamptz not null default now()
);
alter table public.business_cash_entries enable row level security;
alter table public.business_invoice_refs enable row level security;
alter table public.business_month_goals enable row level security;
revoke all on public.business_cash_entries,public.business_invoice_refs,public.business_month_goals from public,anon,authenticated;
grant select on public.business_cash_entries,public.business_invoice_refs,public.business_month_goals to authenticated;
create policy business_cash_admin on public.business_cash_entries for select to authenticated using ((select idrive_private.is_admin()));
create policy business_invoice_admin on public.business_invoice_refs for select to authenticated using ((select idrive_private.is_admin()));
create policy business_goal_admin on public.business_month_goals for select to authenticated using ((select idrive_private.is_admin()));

-- Append-only ledger, one unique reconciliation reference per movement. No real payment call.
create function public.record_business_cash(p_id uuid,p_kind text,p_reservation_id uuid,p_original_id uuid,
 p_category text,p_amount_cents integer,p_movement_on date,p_reference text,p_description text,p_method text)
returns public.business_cash_entries language plpgsql security definer set search_path='' as $$
declare e public.business_cash_entries%rowtype; o public.business_cash_entries%rowtype;
 r public.reservations%rowtype; used bigint; cap bigint; base_kind text;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_kind is null or p_kind not in ('deposit','balance','deposit_refund','balance_refund','guarantee','guarantee_return','expense','expense_refund')
 or p_category is null or p_amount_cents is null or p_amount_cents not between 1 and 365985500
 or p_movement_on is null or not isfinite(p_movement_on) or p_movement_on<date '2000-01-01' or p_movement_on>(now() at time zone 'Europe/Paris')::date
 or p_reference is null or char_length(btrim(p_reference)) not between 1 and 100
 or p_description is null or char_length(btrim(p_description)) not between 1 and 160
 or p_method is null or p_method not in ('bank','card','cash','other')
 then raise exception 'invalid cash movement' using errcode='22023';end if;
 -- Serialize writes, including retries, allocation and reversal limits.
 perform pg_catalog.pg_advisory_xact_lock(72626001);
 select * into e from public.business_cash_entries where id=p_id;
 if found then
  if e.kind=p_kind and e.reservation_id is not distinct from p_reservation_id and e.original_id is not distinct from p_original_id
   and e.category=p_category and e.amount_cents=p_amount_cents and e.movement_on=p_movement_on and e.reference=btrim(p_reference)
   and e.description=btrim(p_description) and e.method=p_method then return e;end if;
  raise exception 'operation id already used' using errcode='22023';
 end if;
 if (p_kind in ('expense','expense_refund'))<>(p_reservation_id is null) then raise exception 'invalid reservation' using errcode='22023';end if;
 if p_reservation_id is not null then
  select * into r from public.reservations where id=p_reservation_id for update;
  if not found then raise exception 'unknown reservation' using errcode='22023';end if;
 end if;
 if p_kind in ('deposit_refund','balance_refund','guarantee_return','expense_refund') then
  base_kind:=case p_kind when 'deposit_refund' then 'deposit' when 'balance_refund' then 'balance' when 'guarantee_return' then 'guarantee' else 'expense' end;
  select * into o from public.business_cash_entries where id=p_original_id;
  if not found or o.kind<>base_kind or o.reservation_id is distinct from p_reservation_id or o.category<>p_category or p_movement_on<o.movement_on
  then raise exception 'invalid original movement' using errcode='22023';end if;
  select coalesce(sum(amount_cents),0) into used from public.business_cash_entries where original_id=o.id;
  if used+p_amount_cents>o.amount_cents then raise exception 'reversal exceeds original' using errcode='22023';end if;
 else
  if p_original_id is not null then raise exception 'unexpected original' using errcode='22023';end if;
  if p_kind='expense' then
   if p_category not in ('fleet','rent','staff','marketing','utilities','tax','fees','other') then raise exception 'invalid category' using errcode='22023';end if;
  elsif p_kind='guarantee' then
   if p_category<>'guarantee' or r.status<>'confirmed' then raise exception 'invalid guarantee' using errcode='22023';end if;
  else
   if p_category<>'rental' or r.status<>'confirmed' then raise exception 'reservation must be confirmed' using errcode='22023';end if;
   cap:=floor((r.total_cents*30+50)/100);
   if p_kind='balance' then cap:=r.total_cents-cap;end if;
   select coalesce(sum(case when kind=p_kind then amount_cents else -amount_cents end),0) into used
    from public.business_cash_entries where reservation_id=p_reservation_id and kind in (p_kind,p_kind||'_refund');
   if used+p_amount_cents>cap then raise exception 'receipt exceeds outstanding allocation' using errcode='22023';end if;
  end if;
 end if;
 insert into public.business_cash_entries(id,kind,reservation_id,original_id,category,amount_cents,movement_on,reference,description,method)
 values(p_id,p_kind,p_reservation_id,p_original_id,p_category,p_amount_cents,p_movement_on,btrim(p_reference),btrim(p_description),p_method) returning * into e;
 return e;
end $$;

-- Existing external invoice reference, not tax invoice issuance. Amount comes from reservation.
create function public.record_business_invoice(p_id uuid,p_reservation_id uuid,p_invoice_number text,p_issued_on date)
returns public.business_invoice_refs language plpgsql security definer set search_path='' as $$
declare i public.business_invoice_refs%rowtype;r public.reservations%rowtype;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_invoice_number is null or char_length(btrim(p_invoice_number)) not between 1 and 100
 or p_issued_on is null or not isfinite(p_issued_on) or p_issued_on<date '2000-01-01' or p_issued_on>(now() at time zone 'Europe/Paris')::date
 then raise exception 'invalid invoice reference' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(72626001);
 select * into i from public.business_invoice_refs where id=p_id;
 if found then
  if i.reservation_id=p_reservation_id and i.invoice_number=btrim(p_invoice_number) and i.issued_on=p_issued_on then return i;end if;
  raise exception 'operation id already used' using errcode='22023';
 end if;
 select * into r from public.reservations where id=p_reservation_id for update;
 if not found or r.status<>'confirmed' then raise exception 'invalid reservation' using errcode='22023';end if;
 insert into public.business_invoice_refs(id,reservation_id,invoice_number,issued_on,amount_cents)
 values(p_id,p_reservation_id,btrim(p_invoice_number),p_issued_on,r.total_cents) returning * into i;
 return i;
end $$;

create function public.set_business_goal(p_request_id uuid,p_month_on date,p_amount_cents integer,p_expected integer)
returns public.business_month_goals language plpgsql security definer set search_path='' as $$
declare g public.business_month_goals%rowtype;
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_request_id is null or p_month_on is null or not isfinite(p_month_on) or extract(day from p_month_on)<>1 or p_month_on<date '2000-01-01'
 or p_month_on>(now() at time zone 'Europe/Paris')::date+730 or p_amount_cents is null or p_amount_cents not between 1 and 1000000000
 then raise exception 'invalid goal' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(72626001);
 select * into g from public.business_month_goals where request_id=p_request_id;
 if found then
  if g.month_on=p_month_on and g.amount_cents=p_amount_cents then return g;end if;
  raise exception 'operation id already used' using errcode='22023';
 end if;
 select * into g from public.business_month_goals where month_on=p_month_on;
 if g.amount_cents is distinct from p_expected then raise exception 'goal changed; reload' using errcode='22023';end if;
 insert into public.business_month_goals(month_on,amount_cents,request_id)
 values(p_month_on,p_amount_cents,p_request_id)
 on conflict(month_on) do update set amount_cents=excluded.amount_cents,request_id=excluded.request_id,updated_by=auth.uid(),updated_at=now()
 returning * into g;
 return g;
end $$;
revoke all on function public.record_business_cash(uuid,text,uuid,uuid,text,integer,date,text,text,text),
 public.record_business_invoice(uuid,uuid,text,date),public.set_business_goal(uuid,date,integer,integer) from public,anon,authenticated;
grant execute on function public.record_business_cash(uuid,text,uuid,uuid,text,integer,date,text,text,text),
 public.record_business_invoice(uuid,uuid,text,date),public.set_business_goal(uuid,date,integer,integer) to authenticated;
commit;
