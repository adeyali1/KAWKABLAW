
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { getEmbedding, initModel } from './api/lib/embeddings';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// --- HELPER: Chunking ---
function chunkText(text: string, maxLength = 1000, overlap = 200): string[] {
    if (text.length <= maxLength) return [text];
    
    const chunks: string[] = [];
    let startIndex = 0;
    
    while (startIndex < text.length) {
        let endIndex = startIndex + maxLength;
        if (endIndex < text.length) {
            // Try to find a space to break at
            const lastSpace = text.lastIndexOf(' ', endIndex);
            if (lastSpace > startIndex) {
                endIndex = lastSpace;
            }
        }
        
        chunks.push(text.substring(startIndex, endIndex));
        startIndex = endIndex - overlap;
        if (startIndex < 0) startIndex = 0; // Safety
    }
    return chunks;
}

// --- MAIN INGESTION ---
async function ingestV2() {
    console.log('--- Starting Ingestion V2 (Production Safe) ---');
    
    // 1. Load Data
    const jsonPath = path.resolve('jordan_labor_law_1996_full.json');
    if (!fs.existsSync(jsonPath)) {
        console.error('JSON file not found!');
        process.exit(1);
    }
    const articles = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    console.log(`Loaded ${articles.length} articles.`);

    // 2. Initialize Model
    await initModel('Xenova/multilingual-e5-large');

    // 3. Ensure Hierarchy (Collection & Version)
    // In a real SaaS, this would be dynamic. Hardcoding for this dataset.
    const COLLECTION_UID = 'JOR-LAB-1996';
    const VERSION_NAME = 'Original 1996 (Updated 2021)';
    
    // 3.1 Get/Create Collection
    let { data: collection } = await supabaseAdmin
        .from('law_collections')
        .select('id')
        .eq('collection_uid', COLLECTION_UID)
        .single();
        
    if (!collection) {
        console.log('Creating Law Collection...');
        const { data: newColl, error } = await supabaseAdmin
            .from('law_collections')
            .insert({
                collection_uid: COLLECTION_UID,
                name: 'Jordan Labor Law',
                jurisdiction: 'Jordan',
                category: 'Labor'
            })
            .select()
            .single();
        if (error) throw error;
        collection = newColl;
    }

    // 3.2 Get/Create Version
    let { data: version } = await supabaseAdmin
        .from('law_versions')
        .select('id')
        .eq('collection_id', collection.id)
        .eq('version_name', VERSION_NAME)
        .single();
        
    if (!version) {
        console.log('Creating Law Version...');
        const { data: newVer, error } = await supabaseAdmin
            .from('law_versions')
            .insert({
                collection_id: collection.id,
                version_name: VERSION_NAME,
                effective_date: '1996-04-16',
                is_current: true
            })
            .select()
            .single();
        if (error) throw error;
        version = newVer;
    }
    
    const versionId = version.id;
    console.log(`Target Version ID: ${versionId}`);

    // 4. Process Articles (Upsert)
    let processedCount = 0;
    
    for (const article of articles) {
        const artNum = article.metadata?.article_number || 0;
        const articleUid = `${COLLECTION_UID}-ART-${artNum}`;
        const title = article.metadata?.title || `Article ${artNum}`;
        const content = article.text;

        // Check existing
        const { data: existing } = await supabaseAdmin
            .from('law_articles')
            .select('id, content')
            .eq('version_id', versionId)
            .eq('article_uid', articleUid)
            .single();

        let articleId = existing?.id;
        let needsEmbedding = false;

        if (!existing) {
            // INSERT
            console.log(`Inserting Art ${artNum}...`);
            const { data: newArt, error } = await supabaseAdmin
                .from('law_articles')
                .insert({
                    version_id: versionId,
                    article_uid: articleUid,
                    article_number: String(artNum),
                    title: title,
                    content: content,
                    metadata: article.metadata
                })
                .select()
                .single();
            if (error) {
                console.error(`Error inserting Art ${artNum}:`, error);
                continue;
            }
            articleId = newArt.id;
            needsEmbedding = true;
        } else if (existing.content !== content) {
            // UPDATE
            console.log(`Updating Art ${artNum} (Content Changed)...`);
            await supabaseAdmin
                .from('law_articles')
                .update({ content: content, metadata: article.metadata })
                .eq('id', existing.id);
            needsEmbedding = true;
        } else {
            // SKIP (No change)
            // console.log(`Skipping Art ${artNum} (No change).`);
             // Optional: Check if embeddings exist, if not, force re-embed
             const { count } = await supabaseAdmin
                .from('article_embeddings')
                .select('id', { count: 'exact', head: true })
                .eq('article_id', articleId);
             
             if (count === 0) needsEmbedding = true;
        }

        // 5. Embeddings (If needed)
        if (needsEmbedding && articleId) {
            // Chunk
            let chunks = chunkText(content, 1000, 200);
            
            // Add Context to chunks (like before)
            if (chunks.length > 1) {
                chunks = chunks.map((c, idx) => idx === 0 ? c : `(تابع المادة ${artNum}: ${title})\n${c}`);
            }

            // Delete old embeddings for this article
            await supabaseAdmin
                .from('article_embeddings')
                .delete()
                .eq('article_id', articleId);

            // Generate & Insert new
            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                // Use 'passage' task for E5
                const vector = await getEmbedding(chunk, 'passage');
                
                await supabaseAdmin.from('article_embeddings').insert({
                    article_id: articleId,
                    chunk_index: i,
                    chunk_content: chunk,
                    embedding: vector,
                    model_version: 'multilingual-e5-large'
                });
            }
            process.stdout.write('+'); // Progress indicator
        } else {
            process.stdout.write('.');
        }
        
        processedCount++;
    }

    console.log(`\n\nIngestion Complete! Processed ${processedCount} articles.`);
}

ingestV2();
