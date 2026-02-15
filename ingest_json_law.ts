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

function chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    let chunk = text.substring(start, end);
    if (end < text.length) {
      const lastSpace = chunk.lastIndexOf(' ');
      if (lastSpace > chunkSize * 0.8) {
        chunk = chunk.substring(0, lastSpace);
        start += lastSpace + 1 - overlap;
      } else {
        start += chunkSize - overlap;
      }
    } else {
      start += chunkSize - overlap;
    }
    if (chunk.trim().length > 20) chunks.push(chunk.trim()); // Min length 20
  }
  return chunks;
}

async function ingestJson() {
    const jsonPath = path.resolve('jordan_labor_law_1996_full.json');
    console.log(`Reading JSON file: ${jsonPath}`);
    
    if (!fs.existsSync(jsonPath)) {
        console.error('JSON file not found!');
        return;
    }

    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const articles = JSON.parse(rawData);

    console.log(`Loaded ${articles.length} articles from JSON.`);

    // 1. DELETE ALL EXISTING DATA
    console.log('Deleting ALL existing documents and embeddings...');
    
    // Delete embeddings first (if no cascade)
    const { error: delEmbError } = await supabaseAdmin
        .from('document_embeddings')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
    
    if (delEmbError) {
        console.error('Error deleting embeddings:', delEmbError);
        // Continue anyway, maybe table is empty
    }

    const { error: delDocError } = await supabaseAdmin
        .from('documents')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

    if (delDocError) {
        console.error('Error deleting documents:', delDocError);
    } else {
        console.log('Successfully deleted old data.');
    }

    // 2. FETCH VALID USER ID
    console.log('Fetching a valid user ID for uploaded_by...');
    const { data: { users }, error: userError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (userError || !users || users.length === 0) {
        console.error('Error fetching users or no users found:', userError);
        // Fallback to a random UUID if no users found (might fail if FK exists)
        // But usually there is at least one user.
        return;
    }
    
    const userId = users[0].id;
    console.log(`Using User ID: ${userId}`);

    // 3. CREATE NEW DOCUMENT RECORD
    const fileName = 'Jordan_Labor_Law_1996_Full_Clean.json';
    console.log('Creating new document record...');
    
    const { data: newDoc, error: createError } = await supabaseAdmin
        .from('documents')
        .insert({
            file_name: fileName,
            file_size_bytes: Buffer.byteLength(rawData),
            storage_path: jsonPath,
            file_type: 'application/json',
            // mime_type: 'application/json', // Removed to avoid schema cache error
            jurisdiction: 'Jordan',
            category: 'Labor',
            uploaded_by: userId
        })
        .select()
        .single();
        
    if (createError) {
        console.error('Error creating document:', createError);
        return;
    }
    const docId = newDoc.id;
    console.log(`Created new document ID: ${docId}`);

    // 3. PROCESS AND EMBED ARTICLES
    console.log('Processing articles...');
    let totalChunks = 0;
    let processedArticles = 0;

    console.log('Loading embedding model...');
    // Trigger model load once
    await getEmbedding('warmup'); 
    console.log('Model loaded.');

    for (const article of articles) {
        const text = article.text;
        const articleTitle = article.metadata?.title || '';
        const articleNum = article.metadata?.article_number || '';
        
        // Chunking
        // For very short articles (e.g. definitions), keep as one.
        // For long ones, split.
        let chunks: string[] = [];
        
        if (text.length <= 1200) {
            chunks = [text];
        } else {
            chunks = chunkText(text, 1000, 200);
        }

        // If we split a long article, we should ensure the context (Article Name) is in every chunk
        if (chunks.length > 1) {
            chunks = chunks.map((c, idx) => {
                if (idx === 0) return c; // First chunk usually has the header
                // Prepend header to subsequent chunks if missing
                if (!c.includes(`المادة ${articleNum}`)) {
                    return `(تابع المادة ${articleNum}: ${articleTitle})\n${c}`;
                }
                return c;
            });
        }

        for (let i = 0; i < chunks.length; i++) {
            try {
                const chunkContent = chunks[i];
                const embedding = await getEmbedding(chunkContent);
                
                const { error: insertError } = await supabaseAdmin
                    .from('document_embeddings')
                    .insert({
                        document_id: docId,
                        chunk_index: totalChunks, // Global index or per doc? schema usually just int.
                        chunk_content: chunkContent,
                        embedding: embedding
                    });
                
                if (insertError) {
                    console.error(`Error inserting chunk for Art ${articleNum}:`, insertError);
                } else {
                    totalChunks++;
                }
            } catch (e) {
                console.error(`Exception embedding Art ${articleNum}:`, e);
            }
        }
        
        processedArticles++;
        if (processedArticles % 10 === 0) process.stdout.write('.');
    }

    console.log(`\n\nIngestion Complete!`);
    console.log(`Processed ${processedArticles} articles.`);
    console.log(`Total chunks created: ${totalChunks}`);
}

ingestJson();
