-- Only on the test project; all fixtures roll back.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('13400000-0000-4000-8000-000000000001','authenticated','authenticated','phase34-a@example.invalid','{}','{"display_name":"Phase 34 A"}',now(),now(),now()),
       ('13400000-0000-4000-8000-000000000002','authenticated','authenticated','phase34-b@example.invalid','{}','{"display_name":"Phase 34 B"}',now(),now(),now()),
       ('13400000-0000-4000-8000-000000000003','authenticated','authenticated','phase34-admin@example.invalid','{}','{"display_name":"Phase 34 Admin"}',now(),now(),now());
update public.profiles set role='admin' where id='13400000-0000-4000-8000-000000000003';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents)
values ('23400000-0000-4000-8000-000000000001','Test','Payment','Testville','Sportive','Essence','Automatique',5,5500);
insert into public.reservations(id,request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents,options,status)
values ('33400000-0000-4000-8000-000000000001','33400000-0000-4000-8000-000000000011','13400000-0000-4000-8000-000000000001','23400000-0000-4000-8000-000000000001',(now() at time zone 'Europe/Paris')::date+15,(now() at time zone 'Europe/Paris')::date+17,5500,0,'{}','confirmed'),
       ('33400000-0000-4000-8000-000000000002','33400000-0000-4000-8000-000000000012','13400000-0000-4000-8000-000000000001','23400000-0000-4000-8000-000000000001',(now() at time zone 'Europe/Paris')::date+18,(now() at time zone 'Europe/Paris')::date+20,5500,0,'{}','pending'),
       ('33400000-0000-4000-8000-000000000003','33400000-0000-4000-8000-000000000013','13400000-0000-4000-8000-000000000001','23400000-0000-4000-8000-000000000001',(now() at time zone 'Europe/Paris')::date+21,(now() at time zone 'Europe/Paris')::date+23,5500,0,'{}','confirmed');

set local role service_role;
do $$
declare uid uuid:='13400000-0000-4000-8000-000000000001'; rid uuid:='33400000-0000-4000-8000-000000000001'; p public.test_payments%rowtype; retry public.test_payments%rowtype;
begin
  begin
    perform public.prepare_test_payment('13400000-0000-4000-8000-000000000002',rid,30,'https://sandbox.example');
    raise exception 'other client checkout';
  exception when insufficient_privilege then null; end;
  begin
    perform public.prepare_test_payment(uid,'33400000-0000-4000-8000-000000000002',30,'https://sandbox.example');
    raise exception 'pending checkout';
  exception when sqlstate 'P3401' then null; end;
  select * into p from public.prepare_test_payment(uid,rid,30,'https://sandbox.example');
  if p.amount_cents<>3300 or p.reservation_total_cents<>11000 or p.status<>'creating' then raise exception 'server amount invalid'; end if;
  begin
    perform public.prepare_test_payment(uid,rid,100,'https://different.example');
    raise exception 'full amount policy accepted';
  exception when invalid_parameter_value then null; end;
  select * into retry from public.prepare_test_payment(uid,rid,30,'https://different.example');
  if retry.id<>p.id or retry.amount_cents<>3300 or retry.return_origin<>'https://sandbox.example' then raise exception 'retry changed original payment'; end if;
  begin
    perform public.bind_test_checkout(p.id,'cs_live_fixture',3300,'eur');
    raise exception 'live session accepted';
  exception when sqlstate 'P3401' then null; end;
  begin
    perform public.bind_test_checkout(p.id,'cs_test_fixture',1,'eur');
    raise exception 'wrong amount accepted';
  exception when sqlstate 'P3401' then null; end;
  select * into p from public.bind_test_checkout(p.id,'cs_test_fixture',3300,'eur');
  if p.status<>'open' or p.paid_at is not null then raise exception 'session marked paid on create'; end if;
  begin
    perform public.record_test_payment_event('evt_bad','checkout.session.completed',p.id,'cs_test_wrong','pi_fixture',3300,'eur');
    raise exception 'wrong session completed';
  exception when sqlstate 'P3401' then null; end;
  begin
    perform public.record_test_payment_event('evt_bad','checkout.session.completed',p.id,'cs_test_fixture','pi_fixture',1,'eur');
    raise exception 'wrong amount completed';
  exception when sqlstate 'P3401' then null; end;
  select * into p from public.record_test_payment_event('evt_fixture','checkout.session.completed',p.id,'cs_test_fixture','pi_fixture',3300,'eur');
  if p.status<>'paid' or p.paid_at is null then raise exception 'paid event not applied'; end if;
  perform public.record_test_payment_event('evt_fixture','checkout.session.completed',p.id,'cs_test_fixture','pi_fixture',3300,'eur');
  perform public.record_test_payment_event('evt_late','checkout.session.expired',p.id,'cs_test_fixture',null,3300,'eur');
  select * into retry from public.bind_test_checkout(p.id,'cs_test_fixture',3300,'eur');
  if retry.status<>'paid' or retry.paid_at<>p.paid_at then raise exception 'state regression'; end if;
  begin
    perform public.prepare_test_payment(uid,rid,30,'https://sandbox.example');
    raise exception 'duplicate checkout after paid';
  exception when sqlstate 'P3401' then null; end;
  select * into p from public.prepare_test_payment(uid,'33400000-0000-4000-8000-000000000003',30,'https://sandbox.example');
  if p.amount_cents<>3300 then raise exception 'deposit amount incorrect'; end if;
  perform public.bind_test_checkout(p.id,'cs_test_expired',3300,'eur');
  select * into p from public.record_test_payment_event('evt_expired','checkout.session.expired',p.id,'cs_test_expired',null,3300,'eur');
  if p.status<>'expired' then raise exception 'expiry not applied'; end if;
  begin
    perform public.prepare_test_payment(uid,p.reservation_id,30,'https://sandbox.example');
    raise exception 'duplicate checkout after expiry';
  exception when sqlstate 'P3401' then null; end;
end $$;
reset role;
do $$
begin
  if (select count(*) from public.test_payment_events where event_id='evt_fixture')<>1 then raise exception 'event not idempotent'; end if;
  if not exists(select 1 from public.reservations where id='33400000-0000-4000-8000-000000000001' and status='confirmed' and total_cents=11000) then raise exception 'booking changed by payment'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','13400000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"13400000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
begin
  if (select count(id) from public.test_payments where reservation_id in ('33400000-0000-4000-8000-000000000001','33400000-0000-4000-8000-000000000003'))<>2 then raise exception 'own payments unreadable'; end if;
  if has_column_privilege('authenticated','public.test_payments','stripe_session_id','select') then raise exception 'provider identifier exposed'; end if;
  if has_function_privilege('authenticated','public.record_test_payment_event(text,text,uuid,text,text,integer,text)','execute') then raise exception 'browser can forge webhook'; end if;
  begin
    update public.test_payments set status='paid' where reservation_id='33400000-0000-4000-8000-000000000003';
    raise exception 'direct payment write';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','13400000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"13400000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if exists(select id from public.test_payments) then raise exception 'cross-client payment leak'; end if;
end $$;
select set_config('request.jwt.claim.sub','13400000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"13400000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$ begin
  if (select count(id) from public.test_payments where reservation_id in ('33400000-0000-4000-8000-000000000001','33400000-0000-4000-8000-000000000003'))<>2 then raise exception 'admin payment read failed'; end if;
  if has_function_privilege('authenticated','public.prepare_test_payment(uuid,uuid,integer,text)','execute') then raise exception 'browser can prepare payment directly'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
  if has_column_privilege('anon','public.test_payments','id','select') or has_function_privilege('anon','public.prepare_test_payment(uuid,uuid,integer,text)','execute') then raise exception 'anonymous access'; end if;
end $$;
reset role;
select 'OK: Phase 3.4 — sandbox, amount, authorization, idempotency, events and isolation' as result;
rollback;
