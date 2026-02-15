
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { getEmbedding } from './api/lib/embeddings';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function debugRetrieval() {
    const query = "مديري طردني من العمل بدون سابق انذار";
    console.log(`Query: "${query}"`);

    // 1. Generate Embedding
    const embedding = await getEmbedding(query);
    console.log(`Embedding generated (len: ${embedding.length})`);

    // 2. Check Document Metadata
    const { data: docs } = await supabaseAdmin.from('documents').select('id, file_name, jurisdiction, category');
    console.log('Documents in DB:', docs);

    // 3. Test RPC with 3 args (Simple)
    console.log('\n--- Testing RPC (3 args) ---');
    const { data: res3, error: err3 } = await supabaseAdmin.rpc('match_documents', {
        query_embedding: embedding,
        match_threshold: 0.01, // Extremely low to catch anything
        match_count: 5
    });
    if (err3) console.log('RPC 3 args error:', err3.message);
    else {
        console.log(`Found ${res3.length} matches.`);
        res3.forEach((d: any) => console.log(`[${d.similarity.toFixed(4)}] ${d.chunk_content.substring(0, 50)}...`));
    }

    // 4. Test RPC with 5 args (Filtered)
    console.log('\n--- Testing RPC (5 args: General/General) ---');
    const { data: res5, error: err5 } = await supabaseAdmin.rpc('match_documents', {
        query_embedding: embedding,
        match_threshold: 0.01,
        match_count: 5,
        filter_jurisdiction: 'General',
        filter_category: 'General'
    });
    if (err5) console.log('RPC 5 args error:', err5.message);
    else {
        console.log(`Found ${res5.length} matches.`);
        res5.forEach((d: any) => console.log(`[${d.similarity.toFixed(4)}] ${d.chunk_content.substring(0, 50)}...`));
    }
}

debugRetrieval();
