import {createClient} from 'npm:@supabase/supabase-js@2.121.0';
import {webhookHandler} from '../_shared/http-test.mjs';
Deno.serve(webhookHandler({readEnv:()=>Deno.env.toObject(),createClient}));
