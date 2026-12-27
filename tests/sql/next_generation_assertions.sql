begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('1b000000-0000-4000-8000-000000000001','authenticated','authenticated','ng-client@example.invalid','{}','{}',now(),now(),now()),
 ('1b000000-0000-4000-8000-000000000002','authenticated','authenticated','ng-admin@example.invalid','{}','{}',now(),now(),now()),
 ('1b000000-0000-4000-8000-000000000003','authenticated','authenticated','ng-other@example.invalid','{}','{}',now(),now(),now());
update public.profiles set role='admin' where id='1b000000-0000-4000-8000-000000000002';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents) values('2b000000-0000-4000-8000-000000000001','Audi','NG Test','Rennes','Sportive','Essence','Automatique',5,10000);
set local role authenticated;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000002',true);
do $$
declare today date:=(now() at time zone 'Europe/Paris')::date;v uuid:='2b000000-0000-4000-8000-000000000001';
begin
 perform public.approve_pricing_rule('3b000000-0000-4000-8000-000000000001',v,today,today+10,2,10,10000);
 if (select count(*) from public.pricing_rules)<>1 then raise exception 'pricing not recorded';end if;
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000001',true);
do $$
declare today date:=(now() at time zone 'Europe/Paris')::date;v uuid:='2b000000-0000-4000-8000-000000000001';r public.reservations%rowtype;q record;
begin
 if exists(select from public.pricing_rules) then raise exception 'rules exposed to client';end if;
 begin
  perform public.approve_pricing_rule('3b000000-0000-4000-8000-000000000002',v,today,today+10,2,10,10000);
  raise exception 'client approved rate';
 exception when insufficient_privilege then null;end;
 select * into q from public.get_reservation_quote(v,today,today+1,'{}');
 if q.daily_rate_cents<>10000 then raise exception 'minimum duration violated';end if;
 select * into q from public.get_reservation_quote(v,today,today+2,'{}');
 if q.daily_rate_cents<>11000 or q.total_cents<>22000 then raise exception 'rate rule not applied';end if;
 begin
  perform public.create_reservation_quoted(v,today,today+2,'{}','4b000000-0000-4000-8000-000000000001',10000,0,20000);
  raise exception 'unaccepted rate booked';
 exception when sqlstate 'P3001' then null;end;
 select * into r from public.create_reservation_quoted(v,today,today+2,'{}','4b000000-0000-4000-8000-000000000001',11000,0,22000);
 perform set_config('ng.test.reservation',r.id::text,true);
 if r.daily_rate_cents<>11000 or r.total_cents<>22000 then raise exception 'bad reservation snapshot';end if;
 begin perform public.issue_digital_pass(r.id);raise exception 'pending pass accepted';exception when insufficient_privilege then null;end;
 for i in 1..12 loop if not public.claim_concierge_query() then raise exception 'quota premature';end if;end loop;
 if public.claim_concierge_query() then raise exception 'quota exceeded';end if;
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000002',true);
select public.review_reservation(current_setting('ng.test.reservation')::uuid,'confirmed');
select public.disable_pricing_rule('3b000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000001',true);
do $$
declare r uuid:=current_setting('ng.test.reservation')::uuid;t text;d public.delivery_requests%rowtype;q record;today date:=(now() at time zone 'Europe/Paris')::date;
begin
 select * into q from public.get_reservation_quote('2b000000-0000-4000-8000-000000000001',today+2,today+5,'{}');
 if q.daily_rate_cents<>10000 or (select daily_rate_cents from public.reservations where id=r)<>11000 then raise exception 'disable changed snapshot';end if;
 select token into t from public.issue_digital_pass(r);
 if length(t)<>64 then raise exception 'invalid pass';end if;
 perform set_config('ng.test.token',t,true);
 begin perform public.verify_digital_pass(t);raise exception 'client verified pass';exception when insufficient_privilege then null;end;
 select * into d from public.request_delivery('5b000000-0000-4000-8000-000000000001',r,'departure','Adresse fictive de recette','morning',10);
 if d.status<>'requested' or d.fee_cents is not null then raise exception 'wrong initial delivery state';end if;
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000003',true);
do $$
begin
 if exists(select from public.delivery_requests) then raise exception 'private address exposed';end if;
 begin perform public.issue_digital_pass(current_setting('ng.test.reservation')::uuid);raise exception 'other client issued pass';exception when insufficient_privilege then null;end;
 begin perform public.advance_delivery('5b000000-0000-4000-8000-000000000001','accepted',null,3700);raise exception 'other client accepted delivery';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000002',true);
do $$
declare d public.delivery_requests%rowtype;
begin
 if (select count(*) from public.verify_digital_pass(current_setting('ng.test.token')))<>1 then raise exception 'valid pass rejected';end if;
 select * into d from public.advance_delivery('5b000000-0000-4000-8000-000000000001','offered',20,null);
 if d.fee_cents<>4900 then raise exception 'wrong proposed fee';end if;
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000001',true);
do $$
declare t text;d public.delivery_requests%rowtype;
begin
 begin perform public.advance_delivery('5b000000-0000-4000-8000-000000000001','accepted',null,1);raise exception 'wrong fee accepted';exception when invalid_parameter_value then null;end;
 select * into d from public.advance_delivery('5b000000-0000-4000-8000-000000000001','accepted',null,4900);
 if d.status<>'accepted' then raise exception 'delivery not accepted';end if;
 select token into t from public.issue_digital_pass(current_setting('ng.test.reservation')::uuid);
 perform set_config('ng.test.new_token',t,true);
end $$;
select set_config('request.jwt.claim.sub','1b000000-0000-4000-8000-000000000002',true);
do $$
begin
 if exists(select from public.verify_digital_pass(current_setting('ng.test.token'))) then raise exception 'old token still valid';end if;
 if not exists(select from public.verify_digital_pass(current_setting('ng.test.new_token'))) then raise exception 'renewed token invalid';end if;
 perform public.advance_delivery('5b000000-0000-4000-8000-000000000001','en_route',null,null);
 perform public.advance_delivery('5b000000-0000-4000-8000-000000000001','completed',null,null);
 perform public.review_reservation(current_setting('ng.test.reservation')::uuid,'cancelled');
 if exists(select from public.verify_digital_pass(current_setting('ng.test.new_token'))) then raise exception 'cancelled pass still valid';end if;
end $$;
rollback;
