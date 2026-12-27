import {createClient} from 'npm:@supabase/supabase-js@2.121.0';
import {corsHeaders} from 'npm:@supabase/supabase-js@2.121.0/cors';
import {handler} from '../_shared/concierge.mjs';
Deno.serve(handler({readEnv:()=>Deno.env.toObject(),createClient,corsHeaders}));
