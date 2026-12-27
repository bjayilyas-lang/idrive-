begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('1c000000-0000-4000-8000-000000000001','authenticated','authenticated','v6-client@example.invalid','{}','{}',now(),now(),now()),
 ('1c000000-0000-4000-8000-000000000002','authenticated','authenticated','v6-admin@example.invalid','{}','{}',now(),now(),now()),
 ('1c000000-0000-4000-8000-000000000003','authenticated','authenticated','v6-other@example.invalid','{}','{}',now(),now(),now());
update public.profiles set role='admin' where id='1c000000-0000-4000-8000-000000000002';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents) values
 ('2c000000-0000-4000-8000-000000000001','Audi','V6 A','Rennes','Sportive','Essence','Automatique',5,10000),
 ('2c000000-0000-4000-8000-000000000002','Audi','V6 B','Rennes','Sportive','Essence','Automatique',5,20000),
 ('2c000000-0000-4000-8000-000000000003','Audi','V6 C','Rennes','Sportive','Essence','Automatique',5,30000);
set local role authenticated;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000001',true);
do $$
declare today date:=(now() at time zone 'Europe/Paris')::date;a uuid:='2c000000-0000-4000-8000-000000000001';r public.reservations%rowtype;
begin
 select * into r from public.create_reservation_quoted(a,today+1,today+3,'{}','4c000000-0000-4000-8000-000000000001',10000,0,20000);
 perform set_config('v6.test.reservation',r.id::text,true);
 if (select count(*) from public.v6_radar(today,7) where vehicle_id=a and not available)<>2 then raise exception 'radar availability invalid';end if;
 perform public.v6_watch('5c000000-0000-4000-8000-000000000001',a,today+1,today+3);
 if exists(select from public.v6_watch_status() where available) then raise exception 'watch incorrectly free';end if;
end $$;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000002',true);
select public.review_reservation(current_setting('v6.test.reservation')::uuid,'confirmed');
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000001',true);
do $$
declare today date:=(now() at time zone 'Europe/Paris')::date;a uuid:='2c000000-0000-4000-8000-000000000001';b uuid:='2c000000-0000-4000-8000-000000000002';c uuid:='2c000000-0000-4000-8000-000000000003';r public.v6_requests%rowtype;res uuid:=current_setting('v6.test.reservation')::uuid;
begin
 select * into r from public.v6_create_request('6c000000-0000-4000-8000-000000000001','convoy',array[b,c],null,today+5,today+7,null,'weekend',null);
 if r.estimate_cents<>100000 then raise exception 'wrong group amount';end if;
 begin perform public.v6_advance_request(r.id,'offered',100000,null);raise exception 'client offered';exception when invalid_parameter_value then null;end;
 select * into r from public.v6_create_request('6c000000-0000-4000-8000-000000000002','extension',array[a],res,today+3,today+5,null,null,null);
 if r.estimate_cents<>20000 then raise exception 'wrong extension amount';end if;
 select * into r from public.v6_create_request('6c000000-0000-4000-8000-000000000003','upgrade',array[b],res,today+1,today+3,null,null,null);
 if r.estimate_cents<>20000 then raise exception 'wrong upgrade amount';end if;
 select * into r from public.v6_create_request('6c000000-0000-4000-8000-000000000004','gift',array[c],null,null,null,null,'signature',2);
 if r.estimate_cents<>60000 then raise exception 'wrong gift amount';end if;
 perform public.v6_create_request('6c000000-0000-4000-8000-000000000005','viewing',array[a],null,today+1,today+2,'morning',null,null);
end $$;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000003',true);
do $$
declare today date:=(now() at time zone 'Europe/Paris')::date;a uuid:='2c000000-0000-4000-8000-000000000001';
begin
 if exists(select from public.v6_requests) or exists(select from public.v6_watch_status()) then raise exception 'private data exposed';end if;
 begin perform public.v6_advance_request('6c000000-0000-4000-8000-000000000001','accepted',100000,null);raise exception 'foreign request accepted';exception when insufficient_privilege then null;end;
 begin perform public.v6_create_request('6c000000-0000-4000-8000-000000000008','extension',array[a],current_setting('v6.test.reservation')::uuid,today+3,today+5,null,null,null);raise exception 'foreign extension allowed';exception when insufficient_privilege then null;end;
 perform public.v6_create_request('6c000000-0000-4000-8000-000000000006','viewing',array[a],null,today+1,today+2,'morning',null,null);
end $$;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000002',true);
do $$
begin
 if (select count(*) from public.v6_requests)<>6 then raise exception 'admin requests missing';end if;
 perform public.v6_advance_request('6c000000-0000-4000-8000-000000000001','offered',101000,null);
 begin perform public.v6_advance_request('6c000000-0000-4000-8000-000000000005','offered',0,'https://meet.google.com.evil.test/abc-defg-hij');raise exception 'unsafe meeting';exception when invalid_parameter_value then null;end;
 perform public.v6_advance_request('6c000000-0000-4000-8000-000000000005','offered',0,'https://meet.google.com/abc-defg-hij');
 begin perform public.v6_advance_request('6c000000-0000-4000-8000-000000000006','offered',0,'https://meet.google.com/abc-defg-hij');raise exception 'double viewing slot';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000001',true);
do $$
begin
 begin perform public.v6_advance_request('6c000000-0000-4000-8000-000000000001','accepted',100000,null);raise exception 'wrong amount accepted';exception when invalid_parameter_value then null;end;
 perform public.v6_advance_request('6c000000-0000-4000-8000-000000000001','accepted',101000,null);
 perform public.v6_advance_request('6c000000-0000-4000-8000-000000000005','accepted',0,null);
 if (select count(*) from public.reservations)<>1 or (select total_cents from public.reservations where id=current_setting('v6.test.reservation')::uuid)<>20000 then raise exception 'reservation changed by V6';end if;
end $$;
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000002',true);
select public.v6_advance_request('6c000000-0000-4000-8000-000000000001','completed',null,null);
select public.review_reservation(current_setting('v6.test.reservation')::uuid,'cancelled');
select set_config('request.jwt.claim.sub','1c000000-0000-4000-8000-000000000001',true);
do $$ begin if not exists(select from public.v6_watch_status() where available) then raise exception 'watch did not update';end if;end $$;
rollback;
