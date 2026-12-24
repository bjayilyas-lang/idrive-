-- Execute only on an isolated test project after the Phase 3.3 migration.
-- All fixtures and updates roll back; no emails, payment or booking.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('13300000-0000-4000-8000-000000000001','authenticated','authenticated','phase33-a@example.invalid','{}','{"display_name":"Phase 33 A"}',now(),now(),now()),
       ('13300000-0000-4000-8000-000000000002','authenticated','authenticated','phase33-b@example.invalid','{}','{"display_name":"Phase 33 B"}',now(),now(),now()),
       ('13300000-0000-4000-8000-000000000003','authenticated','authenticated','phase33-admin@example.invalid','{}','{"display_name":"Phase 33 Admin"}',now(),now(),now());
update public.profiles set role='admin' where id='13300000-0000-4000-8000-000000000003';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents,on_request)
values ('23300000-0000-4000-8000-000000000001','Test','Manual','Testville','Événement','Essence','Automatique',5,24900,true),
       ('23300000-0000-4000-8000-000000000002','Test','Automatic','Testville','Sportive','Essence','Automatique',5,5500,false);
set local role authenticated;
select set_config('request.jwt.claim.sub','13300000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"13300000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare d date:=(now() at time zone 'Europe/Paris')::date+15; v uuid:='23300000-0000-4000-8000-000000000001';
        nonce uuid:='33300000-0000-4000-8000-000000000001'; q public.manual_quotes%rowtype; retry public.manual_quotes%rowtype;
begin
  select * into q from public.request_manual_quote(v,d,d+2,'Événement',nonce);
  if q.customer_id<>auth.uid() or q.status<>'requested' or q.total_cents is not null or q.vehicle_label<>'Test Manual' then raise exception 'request invalid'; end if;
  select * into retry from public.request_manual_quote(v,d,d+2,'Événement',nonce);
  if q.id<>retry.id then raise exception 'retry duplicate'; end if;
  begin
    perform public.request_manual_quote(v,d,d+3,'Événement',nonce);
    raise exception 'nonce reused with different dates';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.request_manual_quote('23300000-0000-4000-8000-000000000002',d,d+2,'','33300000-0000-4000-8000-000000000002');
    raise exception 'ordinary vehicle manual quote allowed';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.request_manual_quote(v,d-365,d,'','33300000-0000-4000-8000-000000000002');
    raise exception 'past dates accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.offer_manual_quote(q.id,45000,'');
    raise exception 'client may set price';
  exception when insufficient_privilege then null; end;
  begin
    update public.manual_quotes set status='accepted' where id=q.id;
    raise exception 'direct update';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.manual_quotes(customer_id,request_id,vehicle_id,vehicle_label,city,start_date,end_date)
    values(auth.uid(),gen_random_uuid(),v,'Fake','Test',d,d+1);
    raise exception 'direct insert';
  exception when insufficient_privilege then null; end;
  begin
    perform public.respond_manual_quote(q.id,'accepted',100);
    raise exception 'unoffered acceptance';
  exception when sqlstate 'P3301' then null; end;
  perform public.request_manual_quote(v,d,d+1,'Second request','33300000-0000-4000-8000-000000000003');
end $$;
reset role;
select set_config('idrive.test_quote_id',(select id::text from public.manual_quotes where request_id='33300000-0000-4000-8000-000000000001'),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','13300000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"13300000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
begin
  if exists(select 1 from public.manual_quotes) then raise exception 'cross-client quote leak'; end if;
  begin
    perform public.respond_manual_quote(current_setting('idrive.test_quote_id')::uuid,'withdrawn',null);
    raise exception 'cross-client mutation';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','13300000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"13300000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$
declare q public.manual_quotes%rowtype; retry public.manual_quotes%rowtype;
begin
  select * into q from public.offer_manual_quote(current_setting('idrive.test_quote_id')::uuid,45000,'Service');
  if q.status<>'offered' or q.total_cents<>45000 or q.expires_at<>q.offered_at+interval '7 days' then raise exception 'invalid offer'; end if;
  select * into retry from public.offer_manual_quote(q.id,45000,'Service');
  if retry.expires_at<>q.expires_at or retry.id<>q.id then raise exception 'offer retry changed'; end if;
  begin
    perform public.offer_manual_quote(q.id,1,'');
    raise exception 'invalid amount accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.offer_manual_quote(q.id,55000,'Service');
    raise exception 'offer price overwritten';
  exception when sqlstate 'P3301' then null; end;
  begin
    perform public.respond_manual_quote(q.id,'accepted',45000);
    raise exception 'admin accepted in client name';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.manual_quotes where id=q.id;
    raise exception 'admin erased quote';
  exception when insufficient_privilege then null; end;
  perform public.offer_manual_quote((select id from public.manual_quotes where request_id='33300000-0000-4000-8000-000000000003'),50000,'Other service');
end $$;
-- Expiration test changes only a transaction-local fixture as database owner.
reset role;
update public.manual_quotes set offered_at=now()-interval '8 days',expires_at=now()-interval '1 day' where request_id='33300000-0000-4000-8000-000000000003';
set local role authenticated;
select set_config('request.jwt.claim.sub','13300000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"13300000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare q public.manual_quotes%rowtype; id uuid:=current_setting('idrive.test_quote_id')::uuid;
begin
  begin
    perform public.respond_manual_quote(id,'accepted',1);
    raise exception 'forged acceptance price';
  exception when sqlstate 'P3301' then null; end;
  select * into q from public.respond_manual_quote(id,'accepted',45000);
  if q.status<>'accepted' or q.total_cents<>45000 or q.resolved_at is null then raise exception 'acceptance invalid'; end if;
  perform public.respond_manual_quote(id,'accepted',45000);
  begin
    perform public.respond_manual_quote((select m.id from public.manual_quotes m where m.request_id='33300000-0000-4000-8000-000000000003'),'accepted',50000);
    raise exception 'expired offer accepted';
  exception when sqlstate 'P3301' then null; end;
  if exists(select 1 from public.reservations where customer_id=auth.uid()) then raise exception 'manual quote blocked inventory'; end if;
end $$;
reset role;
set local role anon;
do $$
begin
  if has_table_privilege('anon','public.manual_quotes','select') then raise exception 'anonymous select grant'; end if;
  if has_function_privilege('anon','public.request_manual_quote(uuid,date,date,text,uuid)','execute') then raise exception 'anonymous execute grant'; end if;
end $$;
reset role;
select 'OK: Phase 3.3 — manual quote roles, consent, idempotency, expiration and isolation' as result;
rollback;
