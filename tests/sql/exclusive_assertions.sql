begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('19000000-0000-4000-8000-000000000001','authenticated','authenticated','ex-client@example.invalid','{}','{}',now(),now(),now()),
 ('19000000-0000-4000-8000-000000000002','authenticated','authenticated','ex-admin@example.invalid','{}','{}',now(),now(),now()),
 ('19000000-0000-4000-8000-000000000003','authenticated','authenticated','ex-other@example.invalid','{}','{}',now(),now(),now());
update public.profiles set role='admin' where id='19000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','19000000-0000-4000-8000-000000000002',true);
do $$
declare customer uuid:='19000000-0000-4000-8000-000000000001'; p uuid:='29000000-0000-4000-8000-000000000001'; o uuid:='39000000-0000-4000-8000-000000000001'; rec public.club_points%rowtype;
begin
 select * into rec from public.club_record_points(p,customer,750,'Verified points');
 if rec.delta<>750 then raise exception 'wrong points';end if;
 perform public.club_record_points(p,customer,750,'Verified points');
 if (select count(*) from public.club_points)<>1 then raise exception 'retry duplication';end if;
 begin
  perform public.club_record_points('29000000-0000-4000-8000-000000000002',customer,-751,'Invalid correction');
  raise exception 'negative balance accepted';
 exception when invalid_parameter_value then null;end;
 perform public.club_save_offer(o,'benefit','Gold advantage','Offer description',1,null,null,true,null);
 perform public.club_save_offer('39000000-0000-4000-8000-000000000002','benefit','Private draft','Draft description',0,null,null,false,null);
 perform public.club_save_offer('39000000-0000-4000-8000-000000000003','benefit','Black selection','Black description',3,null,null,true,null);
 begin
  perform public.club_save_offer(o,'benefit','Overwrite','Offer description',1,null,null,true,null);
  raise exception 'stale edit accepted';
 exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','19000000-0000-4000-8000-000000000001',true);
do $$
declare req uuid:='49000000-0000-4000-8000-000000000001'; o uuid:='39000000-0000-4000-8000-000000000001'; rec public.club_requests%rowtype;
begin
 if (select count(*) from public.club_offers)<>2 or (select sum(delta) from public.club_points)<>750 then raise exception 'RLS incorrect';end if;
 begin
  perform public.club_record_points('29000000-0000-4000-8000-000000000005','19000000-0000-4000-8000-000000000001',1000,'bad award');
  raise exception 'client points mutation';
 exception when insufficient_privilege then null;end;
 begin
  perform public.club_create_request('49000000-0000-4000-8000-000000000002','39000000-0000-4000-8000-000000000003','','Locked offer');
  raise exception 'tier bypass';
 exception when insufficient_privilege then null;end;
 begin
  perform public.club_create_request('49000000-0000-4000-8000-000000000003','39000000-0000-4000-8000-000000000002','','Draft offer');
  raise exception 'draft requested';
 exception when invalid_parameter_value then null;end;
 select * into rec from public.club_create_request(req,o,'ignored','Please contact me');
 if rec.title<>'Gold advantage' or rec.customer_id<>'19000000-0000-4000-8000-000000000001' then raise exception 'wrong derived owner/title';end if;
 perform public.club_create_request(req,o,'ignored','Please contact me');
 if (select count(*) from public.club_requests)<>1 then raise exception 'duplicate retry';end if;
 begin
  perform public.club_resolve_request(req,'handled','Self approval');
  raise exception 'client self-approved';
 exception when insufficient_privilege then null;end;
 begin
  update public.club_points set delta=999;
  raise exception 'direct write';
 exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','19000000-0000-4000-8000-000000000003',true);
do $$ begin
 if (select count(*) from public.club_points)<>0 or (select count(*) from public.club_requests)<>0 then raise exception 'foreign data visible';end if;
 begin
  perform public.club_resolve_request('49000000-0000-4000-8000-000000000001','withdrawn','');
  raise exception 'foreign withdrawal';
 exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','19000000-0000-4000-8000-000000000002',true);
select public.club_resolve_request('49000000-0000-4000-8000-000000000001','handled','We will contact you');
select set_config('request.jwt.claim.sub','19000000-0000-4000-8000-000000000001',true);
do $$ begin
 if (select status from public.club_requests where id='49000000-0000-4000-8000-000000000001')<>'handled' then raise exception 'response not visible';end if;
end $$;
reset role;
rollback;
