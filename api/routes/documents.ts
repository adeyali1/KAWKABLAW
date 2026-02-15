
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { createRequire } from 'module';
import { getEmbedding } from '../lib/embeddings.js';

const require = createRequire(import.meta.url);
const PDFParse = require('pdf-parse');
// Note: In production, install 'mammoth' for docx: npm install mammoth
// const mammoth = require('mammoth'); 

function fixArabicText(text: string): string {
  if (!text) return '';
  // 1. Clean up noise
  let cleaned = text.replace(/[^\u0600-\u06FF\u0020-\u007E\n\r\t]/g, ' ');
  // 2. Specific Token Replacements
  cleaned = cleaned
    .replace(/ةداملا/g, 'المادة')
    .replace(/نوناقلا/g, 'القانون')
    .replace(/ندرالا/g, 'الأردن')
    .replace(/عيرشتلا/g, 'التشريع')
    .replace(/ماظنلا/g, 'النظام')
    .replace(/تلايدعتلا/g, 'التعديلات')
    .replace(/لمعلا/g, 'العمل');
  // 3. Fix Common Reversed Years
  cleaned = cleaned
    .replace(/\b6991\b/g, '1996')
    .replace(/\b9102\b/g, '2019')
    .replace(/\b3202\b/g, '2023')
    .replace(/\b4202\b/g, '2024')
    .replace(/\b5202\b/g, '2025');
  // 4. Fix "Number + Article" pattern
  cleaned = cleaned.replace(/(\d+)\s+المادة/g, 'المادة $1');
  // 5. Fix "Article - Number" pattern
  cleaned = cleaned.replace(/المادة\s*-\s*(\d+)/g, 'المادة $1');
  return cleaned;
}

function chunkText(text: string, maxLength = 1000, overlap = 200): string[] {
    if (text.length <= maxLength) return [text];
    const chunks: string[] = [];
    let startIndex = 0;
    while (startIndex < text.length) {
        let endIndex = startIndex + maxLength;
        if (endIndex < text.length) {
            const lastSpace = text.lastIndexOf(' ', endIndex);
            if (lastSpace > startIndex) endIndex = lastSpace;
        }
        chunks.push(text.substring(startIndex, endIndex));
        startIndex = endIndex - overlap;
        if (startIndex < 0) startIndex = 0;
    }
    return chunks;
}

// Advanced Processor using New Schema
async function processAdminUpload(
    content: string, 
    metadata: { 
        collection_uid: string, 
        version_name: string, 
        jurisdiction: string, 
        category: string,
        is_json?: boolean
    }
) {
    console.log(`Processing admin upload for ${metadata.collection_uid}...`);

    // 1. Ensure Collection Exists
    let { data: collection } = await supabaseAdmin
        .from('law_collections')
        .select('id')
        .eq('collection_uid', metadata.collection_uid)
        .single();
        
    if (!collection) {
        const { data: newColl, error } = await supabaseAdmin
            .from('law_collections')
            .insert({
                collection_uid: metadata.collection_uid,
                name: metadata.collection_uid, // Fallback name
                jurisdiction: metadata.jurisdiction,
                category: metadata.category
            })
            .select()
            .single();
        if (error) throw error;
        collection = newColl;
    }

    // 2. Ensure Version Exists
    let { data: version } = await supabaseAdmin
        .from('law_versions')
        .select('id')
        .eq('collection_id', collection.id)
        .eq('version_name', metadata.version_name)
        .single();
        
    if (!version) {
        const { data: newVer, error } = await supabaseAdmin
            .from('law_versions')
            .insert({
                collection_id: collection.id,
                version_name: metadata.version_name,
                is_current: true
            })
            .select()
            .single();
        if (error) throw error;
        version = newVer;
    }

    // 3. Split by Articles
    const articles = [];

    if (metadata.is_json) {
        // --- JSON Parsing Strategy ---
        try {
            const rawData = JSON.parse(content);
            const items = Array.isArray(rawData) ? rawData : (rawData.articles || []);
            
            for (const item of items) {
                // Adapt to Jordan Labor Law JSON structure
                // Expecting keys like "article_number", "text", "content", or "description"
                // Also check metadata.article_number if present
                const num = item.article_number || item.number || (item.metadata && item.metadata.article_number) || item.id || '0';
                const text = item.text || item.content || item.description || '';
                
                if (text) {
                    articles.push({
                        num: String(num),
                        start: 0,
                        content: fixArabicText(text) // Clean Arabic
                    });
                }
            }
            console.log(`Parsed ${articles.length} articles from JSON.`);
        } catch (e) {
            console.error('JSON Parse Error:', e);
            return; // Abort
        }
    } else {
        // --- Regex Strategy (PDF/Text) ---
        const articleRegex = /(?:المادة|Article)\s*(\d+)/g;
        let match;
        let lastIndex = 0;

        while ((match = articleRegex.exec(content)) !== null) {
            const artNum = match[1];
            const start = match.index;
            
            // If we have a previous article, capture its text
            if (articles.length > 0) {
                const prev = articles[articles.length - 1];
                prev.content = content.substring(prev.start, start).trim();
            }

            articles.push({
                num: artNum,
                start: start,
                content: '' // will fill on next iteration or end
            });
            lastIndex = start;
        }

        // Capture last article
        if (articles.length > 0) {
            const last = articles[articles.length - 1];
            last.content = content.substring(last.start).trim();
        } else {
            // Treat whole file as one "Article 0" or Introduction
            articles.push({ num: '0', start: 0, content: content.trim() });
        }
    }

    // 4. Upsert Articles & Embed
    for (const art of articles) {
        console.log(`[Process] Processing article ${art.num}...`);
        const articleUid = `${metadata.collection_uid}-ART-${art.num}`;
        
        // Upsert Article
        const { data: upsertedArt, error: upsertError } = await supabaseAdmin
            .from('law_articles')
            .upsert({
                version_id: version.id,
                article_uid: articleUid,
                article_number: art.num,
                title: `Article ${art.num}`,
                content: art.content
            }, { onConflict: 'version_id, article_uid' })
            .select()
            .single();

        if (upsertError) {
            console.error(`[Error] Upserting article ${art.num}:`, upsertError);
            continue;
        }

        // Generate Embeddings
        try {
            const chunks = chunkText(art.content);
            console.log(`[Process] Generated ${chunks.length} chunks for article ${art.num}`);
            
            // Delete old embeddings
            await supabaseAdmin.from('article_embeddings').delete().eq('article_id', upsertedArt.id);

            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                const contextChunk = chunks.length > 1 && i > 0 
                    ? `(تابع المادة ${art.num})\n${chunk}` 
                    : chunk;

                console.log(`[Process] Generating embedding for chunk ${i}...`);
                const vector = await getEmbedding(contextChunk, 'passage');
                console.log(`[Process] Embedding generated. Vector length: ${vector.length}`);
                
                const { error: embedError } = await supabaseAdmin.from('article_embeddings').insert({
                    article_id: upsertedArt.id,
                    chunk_index: i,
                    chunk_content: contextChunk,
                    embedding: vector,
                    model_version: 'multilingual-e5-large' // Keeping name for tracking, but using MiniLM content
                });

                if (embedError) {
                    console.error(`[Error] Insert embedding for article ${art.num}:`, embedError.message);
                } else {
                    console.log(`[Success] Saved embedding for chunk ${i}`);
                }
            }
        } catch (embErr) {
            console.error(`[Error] Embedding generation failed for article ${art.num}:`, embErr);
        }
    }
}

const router = Router();

// Existing user upload endpoint (kept for compatibility)
router.post('/upload', requireAuth, upload.single('file'), async (req: AuthRequest, res) => {
    // ... (Existing logic, maybe deprecated later) ...
    res.status(501).json({ error: 'Use admin upload for now' });
});

// NEW: Admin Upload Endpoint
router.post('/admin/upload', requireAuth, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    console.log('[API] /admin/upload called');
    const file = req.file;
    const { collection_uid, version_name, jurisdiction, category } = req.body;

    if (!file) {
        console.error('[API] No file uploaded');
        return res.status(400).json({ error: 'No file uploaded' });
    }
    console.log(`[API] File received: ${file.originalname}, Size: ${file.size}, Mime: ${file.mimetype}`);

    if (!collection_uid) return res.status(400).json({ error: 'collection_uid is required' });

    let content = '';
    
    // Extract Text
    try {
      if (file.mimetype === 'application/pdf') {
        const parser = new PDFParse({ data: file.buffer });
        const result = await parser.getText();
        content = fixArabicText(result.text);
      } else if (file.mimetype === 'application/json' || file.originalname.endsWith('.json')) {
         content = file.buffer.toString('utf-8');
         // Validate JSON
         try { JSON.parse(content); } catch (e) { throw new Error('Invalid JSON file'); }
      } else {
         // Assume text/plain or other
         content = file.buffer.toString('utf-8');
      }
      console.log(`[API] Content extracted. Length: ${content.length}`);
    } catch (parseError: any) {
        console.error('[API] File parsing failed:', parseError);
        return res.status(400).json({ error: `File parsing failed: ${parseError.message}` });
    }

    if (!content) return res.status(400).json({ error: 'Could not extract text' });

    // Process Background
    processAdminUpload(content, {
        collection_uid,
        version_name: version_name || 'Original',
        jurisdiction: jurisdiction || 'General',
        category: category || 'General',
        is_json: file.mimetype === 'application/json' || file.originalname.endsWith('.json')
    }).catch(e => console.error('[Background] Admin upload processing failed:', e));

    res.json({ success: true, message: 'Processing started' });

  } catch (error: any) {
    console.error('[API] Admin upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
