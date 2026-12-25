-- Disposable database transactional recipe only.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('17000000-0000-4000-8000-000000000001','authenticated','authenticated','bc-client@example.invalid','{}','{}',now(),now(),now()),
 ('17000000-0000-4000-8000-000000000002','authenticated','authenticated','bc-admin@example.invalid','{}','{}',now(),now(),now());
update public.profiles set role='admin' where id='17000000-0000-4000-8000-000000000002';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents)
values ('27000000-0000-4000-8000-000000000001','Test','Business','Testville','Sportive','Essence','Automatique',5,5000);
insert into public.reservations(id,request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents,options,status)
values ('37000000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000011','17000000-0000-4000-8000-000000000001','27000000-0000-4000-8000-000000000001',current_date,current_date+2,5000,0,'{}','confirmed');
set local role authenticated;
select set_config('request.jwt.claim.sub','17000000-0000-4000-8000-000000000002',true);
do $$
declare d date:=(now() at time zone 'Europe/Paris')::date;r uuid:='37000000-0000-4000-8000-000000000001';a uuid:='47000000-0000-4000-8000-000000000001';e public.business_cash_entries%rowtype;i public.business_invoice_refs%rowtype;
begin
 select * into e from public.record_business_cash(a,'deposit',r,null,'rental',3000,d,'BANK-001','Verified deposit','bank');
 if e.amount_cents<>3000 or e.created_by<>'17000000-0000-4000-8000-000000000002' then raise exception 'incorrect receipt';end if;
 perform public.record_business_cash(a,'deposit',r,null,'rental',3000,d,'BANK-001','Verified deposit','bank');
 if (select count(*) from public.business_cash_entries)<>1 then raise exception 'non-idempotent receipt';end if;
 begin
  perform public.record_business_cash('47000000-0000-4000-8000-000000000009','deposit',r,null,'rental',1,d,'BANK-009','Over cap','bank');
  raise exception 'overpayment allowed';
 exception when invalid_parameter_value then null;end;
 perform public.record_business_cash('47000000-0000-4000-8000-000000000002','deposit_refund',r,a,'rental',1000,d,'BANK-002','Verified refund','bank');
 begin
  perform public.record_business_cash('47000000-0000-4000-8000-000000000009','deposit_refund',r,a,'rental',2001,d,'BANK-009','Over refund','bank');
  raise exception 'excess refund allowed';
 exception when invalid_parameter_value then null;end;
 perform public.record_business_cash('47000000-0000-4000-8000-000000000003','guarantee',r,null,'guarantee',100000,d,'BANK-003','Verified guarantee','bank');
 perform public.record_business_cash('47000000-0000-4000-8000-000000000004','expense',null,null,'fleet',2000,d,'BANK-004','Verified cost','bank');
 begin
  perform public.record_business_cash('47000000-0000-4000-8000-000000000009','expense',null,null,'fleet',2000,d,'bank-004','Duplicate reference','bank');
  raise exception 'duplicate reference allowed';
 exception when unique_violation then null;end;
 begin
  perform public.record_business_cash('47000000-0000-4000-8000-000000000009','expense',null,null,'fleet',2000,d+1,'BANK-009','Future expense','bank');
  raise exception 'future movement allowed';
 exception when invalid_parameter_value then null;end;
 select * into i from public.record_business_invoice('57000000-0000-4000-8000-000000000001',r,'FAC-001',d);
 if i.amount_cents<>10000 then raise exception 'invoice amount not derived from reservation';end if;
 perform public.set_business_goal('67000000-0000-4000-8000-000000000001',date_trunc('month',d)::date,500000,null);
 perform public.set_business_goal('67000000-0000-4000-8000-000000000001',date_trunc('month',d)::date,500000,null);
 begin
  perform public.set_business_goal('67000000-0000-4000-8000-000000000002',date_trunc('month',d)::date,400000,null);
  raise exception 'stale goal update accepted';
 exception when invalid_parameter_value then null;end;
 begin
  update public.business_cash_entries set amount_cents=1;
  raise exception 'direct mutation allowed';
 exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','17000000-0000-4000-8000-000000000001',true);
do $$ begin
 if (select count(*) from public.business_cash_entries)<>0 or (select count(*) from public.business_invoice_refs)<>0 or (select count(*) from public.business_month_goals)<>0 then raise exception 'client financial leak';end if;
 begin
  perform public.record_business_cash('47000000-0000-4000-8000-000000000008','expense',null,null,'fleet',1000,current_date,'BAD','Unauthorized','bank');
  raise exception 'client write allowed';
 exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
