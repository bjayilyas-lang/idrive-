-- Phase 3.1 integration test; run only in a test project. Everything rolls back.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values
 ('11000000-0000-4000-8000-000000000001','authenticated','authenticated','phase3-a@example.invalid','{}','{"display_name":"Phase 3 A"}',now(),now(),now()),
 ('11000000-0000-4000-8000-000000000002','authenticated','authenticated','phase3-b@example.invalid','{}','{"display_name":"Phase 3 B"}',now(),now(),now()),
 ('11000000-0000-4000-8000-000000000003','authenticated','authenticated','phase3-admin@example.invalid','{}','{"display_name":"Phase 3 Admin"}',now(),now(),now());
update public.profiles set role='admin' where id='11000000-0000-4000-8000-000000000003';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents,on_request)
values ('21000000-0000-4000-8000-000000000001','Test','Phase 3','Testville','Citadine','Essence','Manuelle',5,5500,false),
       ('21000000-0000-4000-8000-000000000002','Test','Event','Testville','Événement','Essence','À confirmer',5,24900,true);
set local role authenticated;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare
  v uuid := '21000000-0000-4000-8000-000000000001';
  event_v uuid := '21000000-0000-4000-8000-000000000002';
  nonce uuid := '31000000-0000-4000-8000-000000000001';
  d date := (now() at time zone 'Europe/Paris')::date + 10;
  q record;
  r public.reservations%rowtype;
  retry public.reservations%rowtype;
begin
  select * into q from public.get_reservation_quote(v,d,d+3,array['optInsurance','optDriver','optSeat','optGps']);
  if q.days<>3 or q.daily_rate_cents<>5500 or q.option_daily_cents<>2700 or q.base_cents<>16500 or q.options_cents<>8100 or q.total_cents<>24600 then
    raise exception 'quote arithmetic incorrect';
  end if;
  begin
    perform public.get_reservation_quote(v,d,d+3,array['optInsurance','optInsurance']);
    raise exception 'duplicate options accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.get_reservation_quote(v,d-365,d,array[]::text[]);
    raise exception 'past dates accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.get_reservation_quote(event_v,d,d+3,array[]::text[]);
    raise exception 'event listing quoted automatically';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.create_reservation_quoted(v,d,d+3,array['optInsurance','optDriver','optSeat','optGps'],nonce,5500,2700,1);
    raise exception 'forged expected price accepted';
  exception when sqlstate 'P3001' then null; end;
  if exists(select 1 from public.reservations where request_id=nonce) then raise exception 'rejected quote inserted a reservation'; end if;
  select * into r from public.create_reservation_quoted(v,d,d+3,array['optInsurance','optDriver','optSeat','optGps'],nonce,5500,2700,24600);
  if r.customer_id<>auth.uid() or r.total_cents<>24600 or r.status<>'pending' then raise exception 'accepted quote mismatch'; end if;
  select * into retry from public.create_reservation_quoted(v,d,d+3,array['optGps','optSeat','optDriver','optInsurance'],nonce,5500,2700,24600);
  if retry.id<>r.id or (select count(*) from public.reservation_events where reservation_id=r.id)<>1 then raise exception 'retry created duplicate reservation or event'; end if;
  if not exists(select 1 from public.reservation_events where reservation_id=r.id and event_type='created' and actor_type='client' and status='pending') then raise exception 'creation event missing'; end if;
  begin
    insert into public.reservation_events(reservation_id,event_type,status,actor_type) values(r.id,'snapshot','confirmed','admin');
    raise exception 'client could insert history';
  exception when insufficient_privilege then null; end;
  begin
    update public.reservation_events set status='confirmed' where reservation_id=r.id;
    raise exception 'client could edit history';
  exception when insufficient_privilege then null; end;
  begin
    perform public.review_reservation(r.id,'confirmed');
    raise exception 'client could approve own request';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
declare
  v uuid := '21000000-0000-4000-8000-000000000001';
  d date := (now() at time zone 'Europe/Paris')::date + 10;
  r public.reservations%rowtype;
begin
  if exists(select 1 from public.reservation_events) then raise exception 'cross-client timeline leak'; end if;
  begin
    perform public.get_reservation_quote(v,d+1,d+2,array[]::text[]);
    raise exception 'quote offered for an occupied period';
  exception when exclusion_violation then null; end;
  -- The previous UI remains compatible and still produces a history event.
  select * into r from public.create_reservation(v,d+3,d+4,array[]::text[],'31000000-0000-4000-8000-000000000002');
  perform public.review_reservation(r.id,'cancelled');
  perform public.review_reservation(r.id,'cancelled');
  if (select count(*) from public.reservation_events where reservation_id=r.id)<>2 then raise exception 'cancellation idempotency failed'; end if;
  if not exists(select 1 from public.reservation_events where reservation_id=r.id and previous_status='pending' and status='cancelled' and actor_type='client') then raise exception 'cancellation event missing'; end if;
end $$;

select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$
declare r public.reservations%rowtype; d date := (now() at time zone 'Europe/Paris')::date + 10;
begin
  select * into r from public.reservations where request_id='31000000-0000-4000-8000-000000000001';
  if r.id is null then raise exception 'admin reservation missing'; end if;
  perform public.review_reservation(r.id,'confirmed');
  perform public.review_reservation(r.id,'confirmed');
  if (select count(*) from public.reservation_events where reservation_id=r.id)<>2 or not exists(select 1 from public.reservation_events where reservation_id=r.id and previous_status='pending' and status='confirmed' and actor_type='admin') then raise exception 'admin approval history incorrect'; end if;
  update public.vehicles set daily_rate_cents=6500 where id=r.vehicle_id;
  if (select total_cents from public.reservations where id=r.id)<>24600 then raise exception 'historical price changed'; end if;
  begin
    perform public.get_reservation_quote(r.vehicle_id,d+3,d+4,array[]::text[]);
    raise exception 'admin can start client checkout';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.reservation_events where reservation_id=r.id;
    raise exception 'admin could erase timeline';
  exception when insufficient_privilege then null; end;
end $$;

-- Retry of an accepted request remains valid after a later rate change.
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare
  v uuid := '21000000-0000-4000-8000-000000000001';
  d date := (now() at time zone 'Europe/Paris')::date + 10;
  r public.reservations%rowtype;
  nonce uuid := '31000000-0000-4000-8000-000000000003';
begin
  select * into r from public.create_reservation_quoted(v,d,d+3,array['optInsurance','optDriver','optSeat','optGps'],'31000000-0000-4000-8000-000000000001',5500,2700,24600);
  if r.total_cents<>24600 or r.status<>'confirmed' then raise exception 'retry after repricing failed'; end if;
  begin
    perform public.create_reservation_quoted(v,d+3,d+4,array[]::text[],nonce,5500,0,5500);
    raise exception 'outdated quote accepted';
  exception when sqlstate 'P3001' then null; end;
  if exists(select 1 from public.reservations where request_id=nonce) then raise exception 'stale quote was retained'; end if;
  select * into r from public.create_reservation_quoted(v,d+3,d+4,array[]::text[],nonce,6500,0,6500);
  if r.total_cents<>6500 then raise exception 'updated quote not accepted'; end if;
end $$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
begin
  begin
    perform count(*) from public.reservation_events;
    raise exception 'anonymous history read allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.get_reservation_quote('21000000-0000-4000-8000-000000000001',current_date+1,current_date+2,array[]::text[]);
    raise exception 'anonymous quote allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'OK: Phase 3.1 quotes, consent, idempotency, history and isolation' as result;
rollback;
