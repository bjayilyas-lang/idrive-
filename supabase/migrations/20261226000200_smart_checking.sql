-- Smart Checking: admin-only, immutable inspection records. Private evidence, never public Storage.
begin;
create table public.vehicle_inspections (
 id uuid primary key,
 reservation_id uuid not null references public.reservations(id) on delete restrict,
 vehicle_id uuid not null references public.vehicles(id) on delete restrict,
 customer_id uuid not null references public.profiles(id) on delete restrict,
 stage text not null check(stage in ('departure','return')),
 odometer_km integer not null check(odometer_km between 0 and 9999999),
 fuel_pct integer not null check(fuel_pct between 0 and 100),
 photos jsonb not null check(jsonb_typeof(photos)='object'),
 damages jsonb not null check(jsonb_typeof(damages)='array'),
 damage_count integer generated always as (jsonb_array_length(damages)) stored,
 notes text not null check(char_length(notes)<=1500),
 signer_name text not null check(char_length(btrim(signer_name)) between 2 and 100),
 signature text not null,
 acknowledged boolean not null check(acknowledged),
 created_by uuid not null references public.profiles(id) on delete restrict,
 created_at timestamptz not null default now(),
 unique(reservation_id,stage)
);
create index vehicle_inspections_vehicle on public.vehicle_inspections(vehicle_id,created_at desc);
alter table public.vehicle_inspections enable row level security;
revoke all on public.vehicle_inspections from public,anon,authenticated;
grant select on public.vehicle_inspections to authenticated;
create policy vehicle_inspections_admin on public.vehicle_inspections for select to authenticated using ((select idrive_private.is_admin()));

-- All images are normalized JPEG data URLs, with strict bounded payloads.
create function idrive_private.checking_jpeg(p_image text,p_limit integer) returns boolean
language plpgsql immutable set search_path='' as $$
declare b bytea;
begin
 if p_image is null or char_length(p_image)>p_limit or p_image !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$' then return false;end if;
 begin b:=decode(substring(p_image from 24),'base64'); exception when others then return false;end;
 return length(b)>=16 and get_byte(b,0)=255 and get_byte(b,1)=216 and get_byte(b,length(b)-2)=255 and get_byte(b,length(b)-1)=217;
end $$;
revoke all on function idrive_private.checking_jpeg(text,integer) from public,anon,authenticated;

create function public.record_vehicle_inspection(p_id uuid,p_reservation_id uuid,p_stage text,p_odometer_km integer,p_fuel_pct integer,p_photos jsonb,p_damages jsonb,p_notes text,p_signer_name text,p_signature text,p_acknowledged boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare r public.reservations%rowtype; prior public.vehicle_inspections%rowtype; old public.vehicle_inspections%rowtype; z text; j jsonb;
 zones constant text[]:=array['front','rear','left','right','interior','dash'];
begin
 if not idrive_private.is_admin() then raise exception 'not permitted' using errcode='42501';end if;
 if p_id is null or p_reservation_id is null or p_stage is null or p_stage not in ('departure','return')
 or p_odometer_km is null or p_odometer_km not between 0 and 9999999 or p_fuel_pct is null or p_fuel_pct not between 0 and 100
 or p_notes is null or char_length(p_notes)>1500 or p_signer_name is null or char_length(btrim(p_signer_name)) not between 2 and 100
 or p_acknowledged is distinct from true or not idrive_private.checking_jpeg(p_signature,150000)
 or p_photos is null or jsonb_typeof(p_photos)<>'object' or p_damages is null or jsonb_typeof(p_damages)<>'array'
 then raise exception 'invalid inspection' using errcode='22023';end if;
 if pg_column_size(p_photos)>2800000 or pg_column_size(p_damages)>40000 or jsonb_array_length(p_damages)>40
 or (select count(*) from jsonb_object_keys(p_photos))<>6 then raise exception 'invalid evidence' using errcode='22023';end if;
 foreach z in array zones loop
  j:=p_photos->z;
  if j is null or jsonb_typeof(j)<>'object' or (select count(*) from jsonb_object_keys(j))<>3
   or jsonb_typeof(j->'image') is distinct from 'string' or not idrive_private.checking_jpeg(j->>'image',450000)
   or jsonb_typeof(j->'width') is distinct from 'number' or (j->>'width') !~ '^[0-9]{1,4}$'
   or jsonb_typeof(j->'height') is distinct from 'number' or (j->>'height') !~ '^[0-9]{1,4}$'
  then raise exception 'missing or invalid photo' using errcode='22023';end if;
  if (j->>'width')::integer not between 1 and 1600 or (j->>'height')::integer not between 1 and 1600
  then raise exception 'invalid dimensions' using errcode='22023';end if;
 end loop;
 for j in select value from jsonb_array_elements(p_damages) loop
  if jsonb_typeof(j)<>'object' or (select count(*) from jsonb_object_keys(j))<>7
   or coalesce(j->>'zone','')<>all(zones) or coalesce(j->>'type','') not in ('scratch','dent','chip','stain','other')
   or coalesce(j->>'severity','') not in ('minor','moderate','major')
   or coalesce(j->>'status','') not in ('existing','new','unassessed')
   or (p_stage='departure' and j->>'status'<>'existing')
   or jsonb_typeof(j->'note') is distinct from 'string' or char_length(j->>'note')>240
   or jsonb_typeof(j->'x') is distinct from 'number' or jsonb_typeof(j->'y') is distinct from 'number'
  then raise exception 'invalid damage' using errcode='22023';end if;
  if (j->>'x')::numeric not between 0 and 100 or (j->>'y')::numeric not between 0 and 100
  then raise exception 'invalid marker' using errcode='22023';end if;
 end loop;
 -- Serialize by reservation; a retry may be acknowledged even after cancellation.
 select * into r from public.reservations where id=p_reservation_id for update;
 if not found then raise exception 'unknown reservation' using errcode='22023';end if;
 select * into old from public.vehicle_inspections where id=p_id;
 if found then
  if old.reservation_id=p_reservation_id and old.stage=p_stage and old.odometer_km=p_odometer_km and old.fuel_pct=p_fuel_pct
   and old.photos=p_photos and old.damages=p_damages and old.notes=p_notes and old.signer_name=btrim(p_signer_name)
   and old.signature=p_signature and old.created_by=auth.uid() then return old.id;end if;
  raise exception 'operation id already used' using errcode='22023';
 end if;
 if r.status<>'confirmed' then raise exception 'reservation must be confirmed' using errcode='22023';end if;
 if p_stage='return' then
  select * into prior from public.vehicle_inspections where reservation_id=r.id and stage='departure';
  if not found or p_odometer_km<prior.odometer_km then raise exception 'departure missing or odometer decreased' using errcode='22023';end if;
 end if;
 insert into public.vehicle_inspections(id,reservation_id,vehicle_id,customer_id,stage,odometer_km,fuel_pct,photos,damages,notes,signer_name,signature,acknowledged,created_by)
 values(p_id,r.id,r.vehicle_id,r.customer_id,p_stage,p_odometer_km,p_fuel_pct,p_photos,p_damages,p_notes,btrim(p_signer_name),p_signature,true,auth.uid());
 return p_id;
end $$;
revoke all on function public.record_vehicle_inspection(uuid,uuid,text,integer,integer,jsonb,jsonb,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.record_vehicle_inspection(uuid,uuid,text,integer,integer,jsonb,jsonb,text,text,text,boolean) to authenticated;
commit;
