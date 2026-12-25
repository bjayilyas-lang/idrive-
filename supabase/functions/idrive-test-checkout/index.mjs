import {createClient} from 'npm:@supabase/supabase-js@2.121.0';
import {corsHeaders} from 'npm:@supabase/supabase-js@2.121.0/cors';
import {checkoutHandler} from '../_shared/http-test.mjs';
Deno.serve(checkoutHandler({readEnv:()=>Deno.env.toObject(),createClient,corsHeaders}));
