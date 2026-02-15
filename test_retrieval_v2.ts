
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { getEmbedding } from './api/lib/embeddings';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function testRetrieval() {
    const query = "اذكر لي المادة 40 من قانون العمل"; // User's exact query
    console.log(`Query: "${query}"`);

    // 1. Generate Embedding
    const embedding = await getEmbedding(query);
    console.log('Embedding generated.');

    // 2. Search
    const { data: documents, error } = await supabaseAdmin.rpc('match_documents', {
        query_embedding: embedding,
        match_threshold: 0.1, // Low threshold to see what we get
        match_count: 5,
        filter_jurisdiction: 'Jordan',
        filter_category: 'Labor'
    });

    if (error) {
        console.error('Search Error:', error);
        return;
    }

    console.log(`Found ${documents.length} matches.`);
    documents.forEach((doc: any, i: number) => {
        console.log(`\n--- Match ${i + 1} (Score: ${doc.similarity.toFixed(4)}) ---`);
        console.log(doc.chunk_content.substring(0, 200) + '...');
    });
}

testRetrieval();
