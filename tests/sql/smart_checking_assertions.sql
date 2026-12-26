-- Disposable, isolated SQL test. No production data.
begin;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('18000000-0000-4000-8000-000000000001','authenticated','authenticated','sc-client@example.invalid','{}','{}',now(),now(),now()),
 ('18000000-0000-4000-8000-000000000002','authenticated','authenticated','sc-admin@example.invalid','{}','{}',now(),now(),now());
update public.profiles set role='admin' where id='18000000-0000-4000-8000-000000000002';
insert into public.vehicles(id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents)
values ('28000000-0000-4000-8000-000000000001','Test','Checking','Testville','Sportive','Essence','Automatique',5,5000);
insert into public.reservations(id,request_id,customer_id,vehicle_id,start_date,end_date,daily_rate_cents,option_daily_cents,options,status)
values ('38000000-0000-4000-8000-000000000001','38000000-0000-4000-8000-000000000011','18000000-0000-4000-8000-000000000001','28000000-0000-4000-8000-000000000001',current_date,current_date+2,5000,0,'{}','confirmed');
set local role authenticated;
select set_config('request.jwt.claim.sub','18000000-0000-4000-8000-000000000002',true);
do $$
declare r uuid:='38000000-0000-4000-8000-000000000001';a uuid:='48000000-0000-4000-8000-000000000001';b uuid:='48000000-0000-4000-8000-000000000002';
 img text:='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCAAoAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDy2iiux8Iald6R4P8AE99Yy+TcRfZdj7Q2MyMDwQR0JrprVHThzJXd0vvaXn3OClBTlZu2/wCCucdRXT/8LH8V/wDQV/8AJeL/AOJo/wCFj+K/+gr/AOS8X/xNZ82I/lj/AOBP/wCRL5aP8z+5f/JHMUV0/wDwsfxX/wBBX/yXi/8AiaP+Fj+K/wDoK/8AkvF/8TRzYj+WP/gT/wDkQ5aP8z+5f/JHMUV22r63qGvfDBbrUrjz5k1YRhtirhRCTjCgDqTXE1dGo6ifMrNO3f8AREVYKDVndMK6fQf+Sf8Aiv8A7dP/AEaa5ius8M2txeeB/FMFrBJPM/2TbHGpZjiQk4A56CoxTtTTfeP/AKUi8Orzsuz/ACZydFan/CMa9/0BNR/8BX/wo/4RjXv+gJqP/gK/+Fa+2p/zL7zP2c+zMuitT/hGNe/6Amo/+Ar/AOFH/CMa9/0BNR/8BX/wo9tT/mX3h7OfZmn/AM0k/wC4z/7QrmK6+8sbvT/hUIr21ntZDrG4JNGUJHk4zg9uD+VchWWGaak13ZpXTXKn2QVastTv9O3/AGG+ubTzMb/JlZN2OmcHnqfzoorpaUlZmCbTui1/wk+vf9BvUf8AwKf/ABo/4SfXv+g3qP8A4FP/AI0UVn7Gn/KvuL9pPuw/4SfXv+g3qP8A4FP/AI0f8JPr3/Qb1H/wKf8Axooo9jT/AJV9we0n3ZXvNY1PUIRFe6jd3UYbcEmmZwD0zgnryfzqnRRVxioqyRLberP/2Q=='; ph jsonb; dm jsonb:='[{"zone":"left","type":"scratch","severity":"minor","status":"existing","note":"Fixture","x":40,"y":50}]'; result uuid;
begin
 select jsonb_object_agg(z,jsonb_build_object('image',img,'width',64,'height',40)) into ph from unnest(array['front','rear','left','right','interior','dash']) z;
 begin perform public.record_vehicle_inspection(b,r,'return',250,50,ph,dm,'','Test Client',img,true);raise exception 'return without departure accepted';exception when invalid_parameter_value then null;end;
 begin perform public.record_vehicle_inspection(a,r,'departure',100,100,ph-'dash',dm,'','Test Client',img,true);raise exception 'missing photo accepted';exception when invalid_parameter_value then null;end;
 begin perform public.record_vehicle_inspection(a,r,'departure',100,100,ph,dm,'','Test Client',img,false);raise exception 'unsigned inspection accepted';exception when invalid_parameter_value then null;end;
 begin perform public.record_vehicle_inspection(a,r,'departure',100,100,ph,jsonb_set(dm,'{0,x}','200'),'', 'Test Client',img,true);raise exception 'invalid marker accepted';exception when invalid_parameter_value then null;end;
 result:=public.record_vehicle_inspection(a,r,'departure',100,100,ph,dm,'','Test Client',img,true);
 if result<>a or (select damage_count from public.vehicle_inspections where id=a)<>1 then raise exception 'incorrect departure';end if;
 perform public.record_vehicle_inspection(a,r,'departure',100,100,ph,dm,'','Test Client',img,true);
 begin perform public.record_vehicle_inspection(a,r,'departure',101,100,ph,dm,'','Test Client',img,true);raise exception 'changed retry accepted';exception when invalid_parameter_value then null;end;
 begin perform public.record_vehicle_inspection(b,r,'return',99,80,ph,dm,'','Test Client',img,true);raise exception 'odometer decreased';exception when invalid_parameter_value then null;end;
 perform public.record_vehicle_inspection(b,r,'return',120,80,ph,dm,'','Test Client',img,true);
 if (select count(*) from public.vehicle_inspections)<>2 then raise exception 'duplicate records';end if;
 begin update public.vehicle_inspections set odometer_km=50 where id=a;raise exception 'mutable record';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','18000000-0000-4000-8000-000000000001',true);
do $$ begin
 if (select count(*) from public.vehicle_inspections)<>0 then raise exception 'client evidence leak';end if;
 begin perform public.record_vehicle_inspection(null,null,null,null,null,null,null,null,null,null,false);raise exception 'client write allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
