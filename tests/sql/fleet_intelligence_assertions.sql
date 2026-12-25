-- Transactional tests on disposable CI PostgreSQL / Supabase staging only.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('16000000-0000-4000-8000-000000000001','authenticated','authenticated','fleet-client@example.invalid','{}','{"display_name":"Fleet client"}',now(),now(),now()),
       ('16000000-0000-4000-8000-000000000002','authenticated','authenticated','fleet-admin@example.invalid','{}','{"display_name":"Fleet admin"}',now(),now(),now());
update public.profiles set role='admin' where id='16000000-0000-4000-8000-000000000002';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents)
values ('26000000-0000-4000-8000-000000000001','Test','Fleet 1','Testville','Sportive','Essence','Automatique',5,5500),
       ('26000000-0000-4000-8000-000000000002','Test','Fleet 2','Testville','Sportive','Essence','Automatique',5,5500);
insert into public.reservations(id,request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents,options,status)
values ('36000000-0000-4000-8000-000000000001','36000000-0000-4000-8000-000000000011','16000000-0000-4000-8000-000000000001','26000000-0000-4000-8000-000000000001',(now() at time zone 'Europe/Paris')::date-1,(now() at time zone 'Europe/Paris')::date+1,5500,0,'{}','confirmed'),
       ('36000000-0000-4000-8000-000000000002','36000000-0000-4000-8000-000000000012','16000000-0000-4000-8000-000000000001','26000000-0000-4000-8000-000000000002',(now() at time zone 'Europe/Paris')::date+1,(now() at time zone 'Europe/Paris')::date+3,5500,0,'{}','confirmed');
insert into idrive_private.fleet_trackers(device_ref,vehicle_id,enabled) values ('fixture-1','26000000-0000-4000-8000-000000000001',true),('fixture-2','26000000-0000-4000-8000-000000000002',true);
insert into idrive_private.fleet_tracking_authorizations(reservation_id,granted_at,enabled_until)
values ('36000000-0000-4000-8000-000000000001',now()-interval '10 minutes',now()+interval '20 minutes'),
       ('36000000-0000-4000-8000-000000000002',now()-interval '10 minutes',now()+interval '20 minutes');

set local role authenticated;
select set_config('request.jwt.claim.sub','16000000-0000-4000-8000-000000000002',true);
do $$
declare m public.fleet_maintenance%rowtype;e public.fleet_expenses%rowtype;
begin
 select * into m from public.record_fleet_maintenance('46000000-0000-4000-8000-000000000001','26000000-0000-4000-8000-000000000001','Vidange',(now() at time zone 'Europe/Paris')::date,'Test');
 if m.created_by<>'16000000-0000-4000-8000-000000000002' or m.completed_on is not null then raise exception 'incorrect maintenance';end if;
 perform public.record_fleet_maintenance(m.id,m.vehicle_id,m.title,m.due_on,m.notes);
 if (select count(*) from public.fleet_maintenance)<>1 then raise exception 'idempotence maintenance';end if;
 begin
  perform public.record_fleet_maintenance(m.id,m.vehicle_id,'Different',m.due_on,m.notes);
  raise exception 'changed payload accepted';
 exception when invalid_parameter_value then null;end;
 select * into m from public.complete_fleet_maintenance(m.id,(now() at time zone 'Europe/Paris')::date,42000);
 if m.completed_on is null or m.odometer_km<>42000 then raise exception 'completion invalid';end if;
 begin
  perform public.complete_fleet_maintenance(m.id,m.completed_on,42001);
  raise exception 'rewrote completion';
 exception when invalid_parameter_value then null;end;
 select * into e from public.record_fleet_expense('46000000-0000-4000-8000-000000000002',m.vehicle_id,'maintenance','Vidange',m.completed_on,12550);
 perform public.record_fleet_expense(e.id,e.vehicle_id,e.category,e.description,e.incurred_on,e.amount_cents);
 if e.amount_cents<>12550 or (select count(*) from public.fleet_expenses)<>1 then raise exception 'expense idempotence';end if;
 begin
  perform public.record_fleet_expense('46000000-0000-4000-8000-000000000003',m.vehicle_id,'maintenance','Invalid',m.completed_on,-5);
  raise exception 'negative expense accepted';
 exception when invalid_parameter_value then null;end;
 begin
  perform public.record_fleet_position('fixture-1',48.1,-1.7,10,20,now());
  raise exception 'admin browser can spoof GPS';
 exception when insufficient_privilege then null;end;
end $$;

reset role;
set local role service_role;
do $$
begin
 if not public.record_fleet_position('fixture-1',48.1,-1.7,10,20,now()-interval '5 seconds') then raise exception 'valid fix not saved';end if;
 if public.record_fleet_position('fixture-1',48.2,-1.8,12,30,now()-interval '15 seconds') then raise exception 'out of order fix accepted';end if;
 begin
  perform public.record_fleet_position('fixture-2',48.1,-1.7,10,20,now());
  raise exception 'future reservation tracked';
 exception when insufficient_privilege then null;end;
 begin
  perform public.record_fleet_position('fixture-1',48.1,-1.7,10,20,now()-interval '20 minutes');
  raise exception 'stale fix accepted';
 exception when invalid_parameter_value then null;end;
 begin
  perform public.record_fleet_position('fixture-1',100,-1.7,10,20,now());
  raise exception 'invalid coordinates accepted';
 exception when invalid_parameter_value then null;end;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','16000000-0000-4000-8000-000000000001',true);
do $$
begin
 if exists(select from public.fleet_maintenance) or exists(select from public.fleet_expenses) then raise exception 'client reads admin registry';end if;
 begin
  perform public.get_fleet_tracking_snapshot();
  raise exception 'client reads GPS';
 exception when insufficient_privilege then null;end;
 begin
  perform public.get_fleet_positions();
  raise exception 'client reads GPS';
 exception when insufficient_privilege then null;end;
 begin
  perform public.record_fleet_expense('46000000-0000-4000-8000-000000000003','26000000-0000-4000-8000-000000000001','other','Spoof',(now() at time zone 'Europe/Paris')::date,100);
  raise exception 'client writes expense';
 exception when insufficient_privilege then null;end;
 begin
  perform latitude from idrive_private.fleet_latest_positions;
  raise exception 'client reads raw fix';
 exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','16000000-0000-4000-8000-000000000002',true);
do $$
declare s jsonb;
begin
 s:=public.get_fleet_tracking_snapshot();
 if jsonb_array_length(s->'rentals')<>1 or jsonb_array_length(s->'positions')<>1 or (s->'positions'->0->>'latitude')::numeric<>48.1 then raise exception 'invalid admin snapshot';end if;
 if (s->'rentals'->0) ? 'customer_id' or (s->'positions'->0) ? 'device_ref' then raise exception 'GPS exposed identity';end if;
end $$;
reset role;
delete from idrive_private.fleet_tracking_authorizations where reservation_id='36000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','16000000-0000-4000-8000-000000000002',true);
do $$ begin if exists(select from public.get_fleet_positions()) then raise exception 'revoked rental still tracked';end if;end $$;
reset role;
set local role service_role;
do $$ begin if public.purge_fleet_positions()<>1 then raise exception 'revoked GPS not purged';end if;end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.get_fleet_tracking_snapshot();raise exception 'anon reads GPS';exception when insufficient_privilege then null;end;
 begin perform * from public.fleet_expenses;raise exception 'anon reads expenses';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
