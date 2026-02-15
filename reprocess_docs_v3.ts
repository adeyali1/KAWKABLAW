
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { getEmbedding } from './api/lib/embeddings'; // tsx should resolve this

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const require = createRequire(import.meta.url);
const PDFParse = require('pdf-parse');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

function fixArabicText(text: string): string {
  if (!text) return '';

  // 1. Aggressive Cleaning: Keep Arabic, English, Numbers, Punctuation, Newlines
  let cleaned = text.replace(/[^\u0600-\u06FF\u0020-\u007E\n\r\t]/g, ' ');

  // 2. Collapse multiple spaces
  cleaned = cleaned.replace(/\s+/g, ' ');

  // 3. Fix specific reversed keywords (Token-based replacement)
  const replacements: Record<string, string> = {
    'ةداملا': 'المادة',
    'نوناق': 'قانون',
    'نوناقلا': 'القانون',
    'ندرالا': 'الأردن',
    'عيرشتلا': 'التشريع',
    'ماظنلا': 'النظام',
    'تلايدعتلا': 'التعديلات',
    'لمعلا': 'العمل',
    'ةيراشتسالا': 'الاستشارية',
    'ةينويلملا': 'المليونية'
  };

  for (const [key, val] of Object.entries(replacements)) {
    const regex = new RegExp(key, 'g');
    cleaned = cleaned.replace(regex, val);
  }

  // 4. Fix specific reversed years
  cleaned = cleaned
    .replace(/\b6991\b/g, '1996')
    .replace(/\b9102\b/g, '2019')
    .replace(/\b3202\b/g, '2023')
    .replace(/\b4202\b/g, '2024')
    .replace(/\b5202\b/g, '2025');

  // 5. Fix "Article - Number" pattern to "Article Number"
  cleaned = cleaned.replace(/المادة\s*-\s*(\d+)/g, 'المادة $1');
  
  // 6. Fix "Number - Article" reversed pattern
  cleaned = cleaned.replace(/(\d+)\s*-\s*المادة/g, 'المادة $1');

  return cleaned;
}

function chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  const chunks: string[] = [];
  let start = 0;
  
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    let chunk = text.substring(start, end);
    
    // Try to break at a space if we are not at the end
    if (end < text.length) {
      const lastSpace = chunk.lastIndexOf(' ');
      if (lastSpace > chunkSize * 0.8) { // Only trim if space is near the end
        chunk = chunk.substring(0, lastSpace);
        start += lastSpace + 1 - overlap;
      } else {
        start += chunkSize - overlap;
      }
    } else {
      start += chunkSize - overlap;
    }

    if (chunk.trim().length > 50) { // Ignore tiny chunks
      chunks.push(chunk.trim());
    }
  }
  
  return chunks;
}

async function processDocument(docId: string, filePath: string) {
    console.log(`Processing document ${docId} from ${filePath}...`);
    
    // 1. Read and Parse PDF
    const dataBuffer = fs.readFileSync(filePath);
    const data = await PDFParse(dataBuffer);
    const rawText = data.text;
    
    // 2. Fix Text
    const fixedText = fixArabicText(rawText);
    
    // Debug: Save fixed text
    fs.writeFileSync(`reprocessed_text_${docId}.txt`, fixedText);
    console.log(`Saved fixed text to reprocessed_text_${docId}.txt`);

    // 3. Delete existing embeddings
    console.log('Deleting existing embeddings...');
    const { error: deleteError } = await supabaseAdmin
        .from('document_embeddings')
        .delete()
        .eq('document_id', docId);
    
    if (deleteError) {
        console.error('Error deleting embeddings:', deleteError);
        return;
    }

    // 4. Chunk and Embed
    const chunks = chunkText(fixedText);
    console.log(`Generated ${chunks.length} chunks. Starting embedding...`);

    let processed = 0;
    for (const chunk of chunks) {
        try {
            const embedding = await getEmbedding(chunk);
            
            const { error: insertError } = await supabaseAdmin
                .from('document_embeddings')
                .insert({
                    document_id: docId,
                    chunk_content: chunk,
                    embedding: embedding
                });

            if (insertError) {
                console.error('Error inserting chunk:', insertError);
            }
            
            processed++;
            if (processed % 10 === 0) {
                process.stdout.write(`Embedded ${processed}/${chunks.length}\r`);
            }
        } catch (err) {
            console.error('Error embedding chunk:', err);
        }
    }
    console.log(`\nFinished processing document ${docId}`);
}

async function run() {
    // Files to process
    const files = [
        {
            name: 'قانون_العمل_رقم_8_لسنة_1996_وتعديلاته_وملحقاته.pdf',
            path: 'c:/Users/User/Downloads/law/قانون_العمل_رقم_8_لسنة_1996_وتعديلاته_وملحقاته.pdf'
        },
        {
            name: 'قانون_رقم_11_لسنة_2019_(قانون_تنظيم_العمل_المهني_لسنة_2019)_وتعديلاته.pdf',
            path: 'c:/Users/User/Downloads/law/قانون_رقم_11_لسنة_2019_(قانون_تنظيم_العمل_المهني_لسنة_2019)_وتعديلاته.pdf'
        }
    ];

    for (const file of files) {
        // Find doc ID
        const { data: docs } = await supabaseAdmin
            .from('documents')
            .select('id')
            .ilike('file_name', `%${file.name.substring(0, 20)}%`) // fuzzy match start
            .limit(1);
        
        if (docs && docs.length > 0) {
            await processDocument(docs[0].id, file.path);
        } else {
            console.error(`Document not found in DB: ${file.name}`);
        }
    }
}

run();
