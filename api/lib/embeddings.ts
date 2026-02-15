import { pipeline } from '@xenova/transformers';

// Configuration for Embedding Models
export const EMBEDDING_CONFIG = {
  // Use a smaller, faster model by default for development speed
  default: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2', // 384 dim
  // default: 'Xenova/multilingual-e5-large', // 1024 dim
  large: 'Xenova/multilingual-e5-large'
};

let extractor: any = null;
let currentModel = '';

export async function initModel(modelName = EMBEDDING_CONFIG.default) {
  if (extractor && currentModel === modelName) return;

  console.log(`Loading embedding model (${modelName})...`);
  try {
    // Force specific model to avoid dimension mismatch
    extractor = await pipeline('feature-extraction', modelName);
    currentModel = modelName;
    console.log('Embedding model loaded successfully.');
  } catch (error) {
    console.error(`Failed to load ${modelName}`, error);
    // Do NOT fallback silently if dimensions differ.
    throw error;
  }
}

export type EmbeddingTask = 'query' | 'passage' | 'none';

export async function getEmbedding(text: string, task: EmbeddingTask = 'none'): Promise<number[]> {
  if (!extractor) {
    await initModel();
  }

  // Preprocess text for E5 models
  let inputText = text;
  if (currentModel.includes('e5')) {
    if (task === 'query' && !text.startsWith('query:')) {
      inputText = `query: ${text}`;
    } else if (task === 'passage' && !text.startsWith('passage:')) {
      inputText = `passage: ${text}`;
    }
  }

  // Generate embedding
  // E5 usually uses 'mean' pooling, but some implementations suggest 'cls'. 
  // Xenova's default for e5 is usually mean.
  const output = await extractor(inputText, { pooling: 'mean', normalize: true });
  
  return Array.from(output.data);
}
