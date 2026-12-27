/* Supabase Data API adapter. The browser never supplies a price or role. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DriveBackend = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function validateConfig(config) {
    if (!config || config.mode !== 'supabase') throw new Error('Mode Supabase non configuré.');
    let url;
    try { url = new URL(config.supabaseUrl); } catch { throw new Error('URL Supabase invalide.'); }
    const local = ['localhost','127.0.0.1'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
        url.username || url.password || url.search || url.hash || url.pathname !== '/')
      throw new Error('Utilisez uniquement l’origine HTTPS de votre projet Supabase.');
    if (typeof config.publishableKey !== 'string' || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey))
      throw new Error('Une clé publique sb_publishable_ est requise. Ne jamais utiliser une clé secrète.');
    return {url:url.origin,key:config.publishableKey};
  }
  function unwrap(result) {
    if (result.error) {
      const error = new Error(result.error.message || 'Erreur Supabase.');
      error.code=result.error.code; error.status=result.error.status; throw error;
    }
    return result.data;
  }
  // PostgREST may serialize bigint values as strings. Validate the server's quote
  // before displaying or accepting it, including internal arithmetic consistency.
  function normalizeQuote(data) {
    const row=Array.isArray(data)?(data.length===1?data[0]:null):data;
    if(!row)throw new Error('Devis serveur incomplet.');
    const keys=['days','daily_rate_cents','option_daily_cents','base_cents','options_cents','total_cents'];
    const vals=keys.map(k=>{const v=row[k];return typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;});
    const [days,dailyRate,optionDaily,base,extras,total]=vals;
    if(vals.some(n=>!Number.isSafeInteger(n))||days<1||days>365||dailyRate<100||dailyRate>1000000||optionDaily<0||optionDaily>2700||
       base!==days*dailyRate||extras!==days*optionDaily||total!==base+extras)throw new Error('Devis serveur incohérent.');
    return {days,dailyRate,optionDaily,base,extras,total};
  }
  function createAdapter(sdk, config) {
    const {url,key}=validateConfig(config);
    if (typeof sdk?.createClient !== 'function') throw new Error('SDK Supabase indisponible.');
    const client=sdk.createClient(url,key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    async function pages(makeQuery, orderColumn='id') {
      const rows=[];
      // Read fixed-size pages. Stable ordering avoids duplicate pages in unchanged data.
      for(let offset=0;;offset+=500) {
        const page=unwrap(await makeQuery().order(orderColumn,{ascending:true}).range(offset,offset+499));
        if(!Array.isArray(page)) throw new Error('Réponse de données invalide.');
        rows.push(...page);
        if(page.length<500)return rows;
      }
    }
    async function identity() {
      const {session}=unwrap(await client.auth.getSession());
      if(!session)return null;
      const {user}=unwrap(await client.auth.getUser());
      if(!user || !user.email_confirmed_at) throw new Error('Veuillez vérifier votre adresse email.');
      const profile=unwrap(await client.from('profiles').select('id,display_name,role').eq('id',user.id).single());
      if(!profile || profile.id!==user.id || !['client','admin'].includes(profile.role))throw new Error('Profil non autorisé ou migration incomplète.');
      return {id:user.id,email:user.email,role:profile.role,name:profile.display_name};
    }
    async function data() {
      const [vehicles,reservations,favorites]=await Promise.all([
        pages(()=>client.from('vehicles').select('id,brand,model,city,category,fuel,transmission,seats,daily_rate_cents,color,is_active,on_request,image_url,source_url')),
        pages(()=>client.from('reservations').select('id,vehicle_id,customer_id,start_date,end_date,daily_rate_cents,option_daily_cents,total_cents,status,created_at,options,vehicle:vehicles(brand,model,city),customer:profiles(display_name)')),
        pages(()=>client.from('favorites').select('vehicle_id'),'vehicle_id')
      ]);
      return {vehicles,reservations,favorites:favorites.map(r=>r.vehicle_id)};
    }
    const rpc=async (name,params)=>unwrap(await client.rpc(name,params));
    return {
      identity,data,
      conciergeEnabled:config.conciergeEnabled===true,
      async conciergeInterpret(prompt){if(config.conciergeEnabled!==true)throw Error('IA distante non activée');return unwrap(await client.functions.invoke('idrive-concierge',{body:{prompt,consent:true}}));},
      async pricingRules(){return pages(()=>client.from('pricing_rules').select('id,vehicle_id,start_on,end_on,min_days,adjustment_pct,active,created_at'));},
      approvePricing:p=>rpc('approve_pricing_rule',{p_id:p.id,p_vehicle_id:p.vehicle_id,p_start_on:p.start_on,p_end_on:p.end_on,p_min_days:p.min_days,p_adjustment_pct:p.adjustment_pct,p_expected_rate:p.expected_rate}),
      disablePricing:id=>rpc('disable_pricing_rule',{p_id:id}),
      async deliveries(){return pages(()=>client.from('delivery_requests').select('id,reservation_id,customer_id,kind,address,scheduled_on,slot,distance_km,fee_cents,status,created_at,updated_at'));},
      requestDelivery:p=>rpc('request_delivery',{p_id:p.id,p_reservation_id:p.reservation_id,p_kind:p.kind,p_address:p.address,p_slot:p.slot,p_distance:p.distance_km}),
      advanceDelivery:p=>rpc('advance_delivery',{p_id:p.id,p_action:p.action,p_distance:p.distance_km??null,p_expected_fee:p.expected_fee??null}),
      issuePass:id=>rpc('issue_digital_pass',{p_reservation_id:id}),
      verifyPass:token=>rpc('verify_digital_pass',{p_token:token}),
      v6Radar:(start,length)=>rpc('v6_radar',{p_start:start,p_length:length}),
      v6Watches:()=>rpc('v6_watch_status',{}),
      v6Watch:p=>rpc('v6_watch',{p_id:p.id,p_vehicle:p.vehicle_id,p_start:p.start_on,p_end:p.end_on}),
      v6Unwatch:id=>rpc('v6_unwatch',{p_id:id}),
      async v6Requests(){return pages(()=>client.from('v6_requests').select('id,customer_id,kind,vehicle_ids,reservation_id,start_on,end_on,slot,variant,units,estimate_cents,offer_cents,meeting_url,status,created_at,updated_at,customer:profiles(display_name)'));},
      v6Create:p=>rpc('v6_create_request',{p_id:p.id,p_kind:p.kind,p_ids:p.vehicle_ids,p_reservation:p.reservation_id??null,p_start:p.start_on??null,p_end:p.end_on??null,p_slot:p.slot??null,p_variant:p.variant??null,p_units:p.units??null}),
      v6Advance:p=>rpc('v6_advance_request',{p_id:p.id,p_action:p.action,p_amount:p.amount??null,p_meeting:p.meeting||null}),
      stripeTestEnabled:config.stripeTestEnabled===true,
      async commandClubRequests(){return {requests:await pages(()=>client.from('club_requests').select('id,title,status,created_at'))}},
      async exclusiveData(admin=false){
        const [points,offers,requests,profiles]=await Promise.all([
          pages(()=>client.from('club_points').select('id,customer_id,delta,reason,created_at')),
          pages(()=>client.from('club_offers').select('id,kind,title,description,min_tier,vehicle_id,event_on,published,version,updated_at')),
          pages(()=>client.from('club_requests').select('id,customer_id,kind,offer_id,title,details,status,reply,created_at,updated_at')),
          admin?pages(()=>client.from('profiles').select('id,display_name,role').eq('role','client')):Promise.resolve([])
        ]);
        return {points,offers,requests,profiles};
      },
      clubRecordPoints:p=>rpc('club_record_points',{p_id:p.id,p_customer_id:p.customer_id,p_delta:p.delta,p_reason:p.reason}),
      clubSaveOffer:p=>rpc('club_save_offer',{p_id:p.id,p_kind:p.kind,p_title:p.title,p_description:p.description,p_min_tier:p.min_tier,p_vehicle_id:p.vehicle_id,p_event_on:p.event_on,p_published:p.published,p_expected:p.expected}),
      clubCreateRequest:p=>rpc('club_create_request',{p_id:p.id,p_offer_id:p.offer_id,p_title:p.title,p_details:p.details}),
      clubResolveRequest:p=>rpc('club_resolve_request',{p_id:p.id,p_status:p.status,p_reply:p.reply}),
      async checkingList(){return pages(()=>client.from('vehicle_inspections').select('id,reservation_id,vehicle_id,stage,odometer_km,fuel_pct,damage_count,created_at,signer_name'))},
      async checkingRead(id){return unwrap(await client.from('vehicle_inspections').select('*').eq('id',id).single())},
      async checkingSave(p){return rpc('record_vehicle_inspection',{p_id:p.id,p_reservation_id:p.reservation_id,p_stage:p.stage,p_odometer_km:p.odometer_km,p_fuel_pct:p.fuel_pct,p_photos:p.photos,p_damages:p.damages,p_notes:p.notes,p_signer_name:p.signer_name,p_signature:p.signature,p_acknowledged:p.acknowledged})},
      async businessOperations(){
        const [entries,invoices,goals]=await Promise.all([
          pages(()=>client.from('business_cash_entries').select('id,kind,reservation_id,original_id,category,amount_cents,movement_on,reference,description,method,created_at')),
          pages(()=>client.from('business_invoice_refs').select('id,reservation_id,invoice_number,issued_on,amount_cents,created_at')),
          pages(()=>client.from('business_month_goals').select('month_on,amount_cents,request_id,updated_at'),'month_on')
        ]);
        return {entries,invoices,goals};
      },
      async recordBusinessCash(p){
        return rpc('record_business_cash',{p_id:p.id,p_kind:p.kind,p_reservation_id:p.reservation_id,p_original_id:p.original_id,p_category:p.category,p_amount_cents:p.amount_cents,p_movement_on:p.movement_on,p_reference:p.reference,p_description:p.description,p_method:p.method});
      },
      async recordBusinessInvoice(p){
        return rpc('record_business_invoice',{p_id:p.id,p_reservation_id:p.reservation_id,p_invoice_number:p.invoice_number,p_issued_on:p.issued_on});
      },
      async setBusinessGoal(p){
        return rpc('set_business_goal',{p_request_id:p.id,p_month_on:p.month_on,p_amount_cents:p.amount_cents,p_expected:p.expected});
      },
      async fleetOperations(){
        const [maintenance,expenses]=await Promise.all([
          pages(()=>client.from('fleet_maintenance').select('id,vehicle_id,title,due_on,completed_on,odometer_km,notes,created_at')),
          pages(()=>client.from('fleet_expenses').select('id,vehicle_id,category,description,incurred_on,amount_cents,created_at'))
        ]);
        return {maintenance,expenses};
      },
      async recordFleetMaintenance({id,vehicle_id,title,due_on,notes}){
        return rpc('record_fleet_maintenance',{p_id:id,p_vehicle_id:vehicle_id,p_title:title,p_due_on:due_on,p_notes:notes});
      },
      async completeFleetMaintenance({id,completed_on,odometer_km}){
        return rpc('complete_fleet_maintenance',{p_id:id,p_completed_on:completed_on,p_odometer_km:odometer_km});
      },
      async recordFleetExpense({id,vehicle_id,category,description,incurred_on,amount_cents}){
        return rpc('record_fleet_expense',{p_id:id,p_vehicle_id:vehicle_id,p_category:category,p_description:description,p_incurred_on:incurred_on,p_amount_cents:amount_cents});
      },
      async fleetPositions(){return rpc('get_fleet_tracking_snapshot',{});},
      async testPayments(){
        return pages(()=>client.from('test_payments').select('id,reservation_id,customer_id,reservation_total_cents,percentage,amount_cents,currency,status,created_at,expires_at,paid_at'));
      },
      async startTestCheckout(reservationId){
        if(config.stripeTestEnabled!==true)throw new Error('Stripe sandbox disabled');
        return unwrap(await client.functions.invoke('idrive-test-checkout',{body:{reservationId}}));
      },
      async signIn(email,password){return unwrap(await client.auth.signInWithPassword({email,password}));},
      async signUp(email,password,name,redirect){return unwrap(await client.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:redirect}}));},
      async signOut(){return unwrap(await client.auth.signOut({scope:'local'}));},
      async resetPassword(email,redirect){return unwrap(await client.auth.resetPasswordForEmail(email,{redirectTo:redirect}));},
      async updatePassword(password){return unwrap(await client.auth.updateUser({password}));},
      onAuthChange(callback){return client.auth.onAuthStateChange((event,session)=>callback(event,Boolean(session))).data.subscription;},
      async availability(start,end,city){return (await rpc('available_vehicle_ids',{p_start:start,p_end:end,p_city:city||null})).map(x=>x.vehicle_id);},
      async reserve({vehicleId,start,end,options,requestId}){
        return rpc('create_reservation',{p_vehicle_id:vehicleId,p_start:start,p_end:end,p_options:options,p_request_id:requestId});
      },
      async quote({vehicleId,start,end,options}) {
        return normalizeQuote(await rpc('get_reservation_quote',{p_vehicle_id:vehicleId,p_start:start,p_end:end,p_options:options}));
      },
      async reserveQuoted({vehicleId,start,end,options,requestId,quote}) {
        if(!quote)throw new Error('Accepter le devis serveur avant la réservation.');
        // Expected figures only compare against the database's immutable snapshot.
        const q=normalizeQuote({days:quote.days,daily_rate_cents:quote.dailyRate,option_daily_cents:quote.optionDaily,base_cents:quote.base,options_cents:quote.extras,total_cents:quote.total});
        return rpc('create_reservation_quoted',{p_vehicle_id:vehicleId,p_start:start,p_end:end,p_options:options,p_request_id:requestId,
          p_expected_daily_rate_cents:q.dailyRate,p_expected_option_daily_cents:q.optionDaily,p_expected_total_cents:q.total});
      },
      async manualQuotes() {
        return pages(()=>client.from('manual_quotes').select('id,customer_id,vehicle_id,vehicle_label,city,start_date,end_date,details,status,total_cents,offer_details,created_at,offered_at,expires_at,resolved_at,customer:profiles(display_name)'));
      },
      async requestManualQuote({vehicleId,start,end,details,requestId}){
        return rpc('request_manual_quote',{p_vehicle_id:vehicleId,p_start:start,p_end:end,p_details:details,p_request_id:requestId});
      },
      async offerManualQuote({id,totalCents,details}){
        return rpc('offer_manual_quote',{p_quote_id:id,p_total_cents:totalCents,p_details:details});
      },
      async respondManualQuote({id,status,expectedTotal=null}){
        return rpc('respond_manual_quote',{p_quote_id:id,p_status:status,p_expected_total_cents:expectedTotal});
      },
      async reservationEvents(id) {
        const rows=await pages(()=>client.from('reservation_events').select('id,reservation_id,event_type,previous_status,status,actor_type,occurred_at').eq('reservation_id',id));
        return rows.sort((a,b)=>String(a.occurred_at).localeCompare(String(b.occurred_at))||String(a.id).localeCompare(String(b.id)));
      },
      async review(id,status){return rpc('review_reservation',{p_reservation_id:id,p_status:status});},
      async setFavorite(vehicleId,isFavorite){
        if(isFavorite)return unwrap(await client.from('favorites').insert({vehicle_id:vehicleId}));
        return unwrap(await client.from('favorites').delete().eq('vehicle_id',vehicleId));
      },
      async saveVehicle(fields,id){
        const payload={};for(const key of ['brand','model','city','category','fuel','transmission','seats','daily_rate_cents','color','is_active','on_request','image_url','source_url']){
          if(Object.hasOwn(fields,key))payload[key]=fields[key];
        }
        const query=id?client.from('vehicles').update(payload).eq('id',id):client.from('vehicles').insert(payload);
        return unwrap(await query.select('id').single());
      }
    };
  }
  function estimate(vehicle,start,end,options,core) {
    const days=core.rentalDays(start,end);
    if(!days || days>365 || !vehicle || vehicle.on_request || !Number.isSafeInteger(vehicle.daily_rate_cents) || vehicle.daily_rate_cents<=0)return null;
    const extras=[...new Set(options)].reduce((cents,key)=>cents+(core.OPTION_PRICES[key]||0)*100,0);
    return {days,base:days*vehicle.daily_rate_cents,extras:days*extras,total:days*(vehicle.daily_rate_cents+extras)};
  }
  return {validateConfig,createAdapter,estimate,normalizeQuote};
});
