
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function check() {
  console.log('Checking DB...');
  
  // Check Consultations
  const { data: cons, error: consError } = await supabase.from('consultations').select('*').limit(1);
  if (consError) {
    console.log('Error checking consultations:', consError.message);
  } else {
    console.log('Consultations table exists.');
    // Check for 'metadata' column by trying to select it specifically if possible, 
    // or just rely on the fact that select * worked.
  }

  // Check RPC
  const { data: rpc, error: rpcError } = await supabase.rpc('match_law_articles', {
    query_embedding: [0.1, 0.1, 0.1], // dummy
    match_threshold: 0.1,
    match_count: 1,
    filter_jurisdiction: 'Jordan',
    filter_category: 'Labor'
  });
  
  if (rpcError) {
    console.log('RPC match_law_articles check:', rpcError.message);
  } else {
    console.log('RPC match_law_articles exists.');
  }
}

check();
