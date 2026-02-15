import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { getEmbedding } from './api/lib/embeddings';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function fixMissing() {
    const jsonPath = path.resolve('jordan_labor_law_1996_full.json');
    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const articles = JSON.parse(rawData);

    // Get the document ID
    const { data: docs } = await supabaseAdmin
        .from('documents')
        .select('id')
        .eq('file_name', 'Jordan_Labor_Law_1996_Full_Clean.json')
        .single();
    
    if (!docs) {
        console.error('Document not found!');
        return;
    }
    const docId = docs.id;
    console.log(`Target Document ID: ${docId}`);

    // Articles to fix (based on logs)
    const targetArticles = [120, 121]; 
    // Or I can check all? 
    // Let's check all just in case.
    
    console.log('Checking for missing articles...');
    
    // Fetch all chunk contents to see what we have
    // Note: This might be heavy if lots of text, but for 155 chunks it's fine.
    const { data: chunks, error } = await supabaseAdmin
        .from('document_embeddings')
        .select('chunk_content')
        .eq('document_id', docId);

    if (error) {
        console.error('Error fetching chunks:', error);
        return;
    }

    const allContent = chunks.map(c => c.chunk_content).join(' ');
    
    for (const article of articles) {
        const artNum = article.metadata?.article_number;
        // Search for "المادة {artNum}" in the content
        // Note: This is a loose check, but sufficient for verification
        const pattern = `المادة ${artNum}`;
        if (!allContent.includes(pattern)) {
            console.log(`Missing Article ${artNum}. Re-inserting...`);
            await insertArticle(article, docId);
        }
    }
    console.log('Fix complete.');
}

async function insertArticle(article: any, docId: string) {
    const text = article.text;
    const articleNum = article.metadata?.article_number;
    
    // Simple chunking logic from ingest script
    let chunks = [text]; // Assume it fits for now, or use slice if needed
    if (text.length > 1000) {
         // quick chunking
         chunks = [];
         for (let i = 0; i < text.length; i += 1000) {
             chunks.push(text.substring(i, Math.min(i + 1000, text.length)));
         }
    }

    for (const chunk of chunks) {
        const embedding = await getEmbedding(chunk);
        const { error } = await supabaseAdmin
            .from('document_embeddings')
            .insert({
                document_id: docId,
                chunk_index: 999, // Append
                chunk_content: chunk,
                embedding: embedding
            });
        if (error) console.error(`Failed to insert Art ${articleNum}:`, error);
        else console.log(`Inserted Art ${articleNum}`);
    }
}

fixMissing();
