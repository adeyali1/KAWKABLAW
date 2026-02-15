
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function debug() {
  console.log('--- Debugging Article 8 ---');

  // 1. Find the document
  const { data: docs, error: docError } = await supabase
    .from('documents')
    .select('*')
    .ilike('file_name', '%قانون_العمل_رقم_8%')
    .limit(1);

  if (docError) {
    console.error('Error fetching document:', docError);
    return;
  }

  if (!docs || docs.length === 0) {
    console.error('Document not found!');
    return;
  }

  const doc = docs[0];
  console.log('Found Document:', doc.file_name, '(ID:', doc.id, ')');

  // 2. Search for chunks containing "8"
  // We want to see how "Article 8" is represented. It could be "المادة 8", "8 المادة", "ةداملا 8", etc.
  // We'll fetch a few chunks that have the number "8" to inspect them.
  
  const { data: chunks, error: chunkError } = await supabase
    .from('document_embeddings')
    .select('chunk_content')
    .eq('document_id', doc.id)
    .textSearch('chunk_content', "'8'", { config: 'english' }) // Simple text search might fail if not indexed, let's use like
    .limit(20);

   // Fallback to simple ilike if textSearch fails or returns nothing (since full text search might not be setup for arabic/numbers well)
   const { data: chunksLike, error: chunksLikeError } = await supabase
    .from('document_embeddings')
    .select('chunk_content')
    .eq('document_id', doc.id)
    .ilike('chunk_content', '%8%')
    .limit(20);

  if (chunksLikeError) {
      console.error('Error searching chunks:', chunksLikeError);
      return;
  }

  console.log(`Found ${chunksLike?.length} chunks containing "8". Inspecting a few...`);

  chunksLike?.forEach((chunk, index) => {
      // Filter for chunks that look like they might be Article 8 (e.g. have "المادة" or "ةداملا")
      if (chunk.chunk_content.includes('المادة') || chunk.chunk_content.includes('ةداملا')) {
          console.log(`\n--- Chunk ${index + 1} ---`);
          console.log(chunk.chunk_content.substring(0, 300)); // Print first 300 chars
      }
  });

  // Also specifically look for "Article 8" patterns
  const patterns = ['المادة 8', '8 المادة', 'المادة (8)', '(8) المادة', 'ةداملا 8', '8 ةداملا'];
  
  console.log('\n--- Checking specific patterns ---');
  for (const pattern of patterns) {
      const { count } = await supabase
        .from('document_embeddings')
        .select('*', { count: 'exact', head: true })
        .eq('document_id', doc.id)
        .ilike('chunk_content', `%${pattern}%`);
      
      console.log(`Pattern "${pattern}": ${count} matches`);
  }
}

debug();
