-- Run as postgres in an isolated Supabase development project after migration.
-- This is a rollback-only integration test, not a production seed.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values
 ('10000000-0000-4000-8000-000000000001','authenticated','authenticated','phase2-client-a@example.invalid','{}','{"display_name":"Client A","role":"admin"}',now(),now(),now()),
 ('10000000-0000-4000-8000-000000000002','authenticated','authenticated','phase2-client-b@example.invalid','{}','{"display_name":"Client B"}',now(),now(),now()),
 ('10000000-0000-4000-8000-000000000003','authenticated','authenticated','phase2-admin@example.invalid','{}','{"display_name":"Admin"}',now(),now(),now());
update public.profiles set role='admin' where id='10000000-0000-4000-8000-000000000003';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents)
values ('20000000-0000-4000-8000-000000000001','Test','Unit','Testville','Citadine','Essence','Manuelle',5,5500);
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents,on_request,image_url,source_url)
values ('20000000-0000-4000-8000-000000000002','Test','Event','Testville','Événement','Essence','À confirmer',5,24900,true,'https://example.invalid/car.webp','https://example.invalid/listing');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare
  a public.reservations%rowtype;
  b public.reservations%rowtype;
  d date := (now() at time zone 'Europe/Paris')::date + 10;
  v uuid := '20000000-0000-4000-8000-000000000001';
begin
  if (select count(*) from public.profiles)<>1 or (select role from public.profiles) <> 'client' then
    raise exception 'profiles RLS or metadata privilege escalation failed';
  end if;
  begin
    update public.profiles set role='admin' where id=auth.uid();
    raise exception 'client could change role';
  exception when insufficient_privilege then null; end;
  begin
    update public.vehicles set daily_rate_cents=100 where id=v;
    if found then raise exception 'client could change vehicle price'; end if;
  exception when insufficient_privilege then null; end;
  begin
    insert into public.reservations(request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents)
    values ('30000000-0000-4000-8000-000000000001',auth.uid(),v,d,d+3,100,0);
    raise exception 'direct reservation write allowed';
  exception when insufficient_privilege then null; end;

  if not exists(select 1 from public.vehicles where id='20000000-0000-4000-8000-000000000002' and on_request and image_url is not null) then
    raise exception 'event listing or photo unavailable';
  end if;
  if exists(select 1 from public.available_vehicle_ids(d,d+3,'Testville') where vehicle_id='20000000-0000-4000-8000-000000000002') then
    raise exception 'event listing advertised as bookable';
  end if;
  begin
    perform public.create_reservation('20000000-0000-4000-8000-000000000002',d,d+3,array[]::text[],'30000000-0000-4000-8000-000000000099');
    raise exception 'event listing directly booked';
  exception when invalid_parameter_value then null; end;
  begin
    update public.vehicles set image_url='https://example.invalid/replaced.webp', on_request=false where id='20000000-0000-4000-8000-000000000002';
    if found then raise exception 'client could change vehicle media or mode'; end if;
  exception when insufficient_privilege then null; end;
  select * into a from public.create_reservation(v,d,d+3,array['optInsurance','optDriver'],'30000000-0000-4000-8000-000000000001');
  if a.customer_id<>auth.uid() or a.total_cents<>21900 or a.status<>'pending' then
    raise exception 'identity, server price, or pending state incorrect';
  end if;
  select * into b from public.create_reservation(v,d,d+3,array['optDriver','optInsurance'],'30000000-0000-4000-8000-000000000001');
  if b.id<>a.id then raise exception 'idempotency failed'; end if;
  begin
    perform public.create_reservation(v,d,d+4,array[]::text[],'30000000-0000-4000-8000-000000000001');
    raise exception 'request reuse with changed input allowed';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.review_reservation(a.id,'confirmed');
    raise exception 'client could approve own reservation';
  exception when insufficient_privilege then null; end;
  insert into public.favorites(vehicle_id) values(v);
  if (select count(*) from public.favorites)<>1 then raise exception 'favorite insert failed'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
declare
  d date := (now() at time zone 'Europe/Paris')::date + 10;
  v uuid := '20000000-0000-4000-8000-000000000001';
  adjacent public.reservations%rowtype;
begin
  if exists(select 1 from public.reservations) or exists(select 1 from public.favorites) then raise exception 'cross-client isolation failed'; end if;
  if exists(select 1 from public.available_vehicle_ids(d,d+3,'Testville') where vehicle_id=v) then raise exception 'availability leaked occupied vehicle'; end if;
  begin
    perform public.create_reservation(v,d+1,d+2,array[]::text[],'30000000-0000-4000-8000-000000000002');
    raise exception 'overlap accepted';
  exception when exclusion_violation then null; end;
  select * into adjacent from public.create_reservation(v,d+3,d+4,array[]::text[],'30000000-0000-4000-8000-000000000003');
  if adjacent.total_cents<>5500 then raise exception 'adjacent booking failed'; end if;
  perform public.review_reservation(adjacent.id,'cancelled');
  if not exists(select 1 from public.available_vehicle_ids(d+3,d+4,'Testville') where vehicle_id=v) then raise exception 'cancelled period still blocked'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$
declare r public.reservations%rowtype;
begin
  if (select count(*) from public.profiles where id in ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003'))<>3 then raise exception 'admin profiles scope failed'; end if;
  select * into r from public.reservations where request_id='30000000-0000-4000-8000-000000000001';
  if r.id is null then raise exception 'admin reservation scope failed'; end if;
  perform public.review_reservation(r.id,'confirmed');
  if (select status from public.reservations where id=r.id)<>'confirmed' then raise exception 'approval failed'; end if;
  update public.vehicles set image_url='https://example.invalid/admin.webp' where id=r.vehicle_id;
  if not found then raise exception 'admin photo update failed'; end if;
  update public.vehicles set daily_rate_cents=6500 where id=r.vehicle_id;
  if not found or (select total_cents from public.reservations where id=r.id)<>21900 then raise exception 'historical price changed'; end if;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
begin
  begin
    perform count(*) from public.reservations;
    raise exception 'anonymous database access allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.available_vehicle_ids(current_date+1,current_date+2,null);
    raise exception 'anonymous RPC access allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'OK: Phase 2 isolation, roles, pricing, availability, status, idempotency' as result;
rollback;
