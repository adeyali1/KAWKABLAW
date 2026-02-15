
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function testTextSearch() {
    const articleNum = "40";
    const pattern = `%المادة ${articleNum}:%`; // Try to match "المادة 40:"
    console.log(`Searching for pattern: "${pattern}"`);

    const { data: documents, error } = await supabaseAdmin
        .from('document_embeddings')
        .select('chunk_content')
        .ilike('chunk_content', pattern)
        .limit(5);

    if (error) {
        console.error('Search Error:', error);
        return;
    }

    console.log(`Found ${documents.length} matches.`);
    documents.forEach((doc: any, i: number) => {
        console.log(`\n--- Match ${i + 1} ---`);
        console.log(doc.chunk_content.substring(0, 200) + '...');
    });
}

testTextSearch();
