import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { getEmbedding } from './api/lib/embeddings';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function verify() {
    const queries = ["عقد العمل الجماعي", "ما هي المادة 40؟"];
    
    for (const query of queries) {
        console.log(`\n==========================================`);
        console.log(`Query: ${query}`);
        
        const embedding = await getEmbedding(query);
        
        const { data: documents, error } = await supabaseAdmin.rpc('match_documents', {
            query_embedding: embedding,
            match_threshold: 0.1, 
            match_count: 5,
            filter_jurisdiction: 'Jordan',
            filter_category: 'Labor'
        });

        if (error) {
            console.error('Error:', error);
            continue;
        }

        console.log(`Found ${documents.length} matches.`);
        documents.forEach((doc: any) => {
            console.log(`\n--- Match (Score: ${doc.similarity.toFixed(4)}) ---`);
            console.log(doc.chunk_content.substring(0, 100).replace(/\n/g, ' ') + '...');
        });
    }

    console.log('\n--- Direct Text Search for Article 40 ---');
    const { data: textMatches } = await supabaseAdmin
        .from('document_embeddings')
        .select('chunk_content')
        .ilike('chunk_content', '%المادة 40:%') // Note: JSON has "المادة 40:"
        .limit(1);
    
    if (textMatches && textMatches.length > 0) {
        console.log('Article 40 FOUND in DB:');
        console.log(textMatches[0].chunk_content.substring(0, 200));
    } else {
        console.log('Article 40 NOT found via text search.');
        // Try without colon
         const { data: textMatches2 } = await supabaseAdmin
            .from('document_embeddings')
            .select('chunk_content')
            .ilike('chunk_content', '%المادة 40%')
            .limit(1);
         if (textMatches2 && textMatches2.length > 0) {
             console.log('Article 40 FOUND (variant):');
             console.log(textMatches2[0].chunk_content.substring(0, 200));
         } else {
             console.log('Article 40 definitely NOT found.');
         }
    }
}

verify();
