
import { supabaseAdmin } from './supabase.js';
import { generateCompletion } from './deepseek.js';
import { getEmbedding } from './embeddings.js';
import { generateStructuredLegalPrompt } from './prompts/structuredLegal.js';

export const processConsultation = async (consultationId: string, query: string, promptConfigOverride: any = null, onToken?: (token: string) => void) => {
  try {
    // 1. Generate embedding for query
    const embedding = await getEmbedding(query, 'query');

    // Fetch consultation details and optional prompt_config
    const { data: consultation } = await supabaseAdmin
      .from('consultations')
      .select('metadata')
      .eq('id', consultationId)
      .single();

    const meta = consultation?.metadata || {};
    const jurisdiction = meta.jurisdiction || 'Jordan';
    const category = meta.category || 'Labor';
    
    // Determine Prompt Configuration
    const config = promptConfigOverride || meta.prompt_config || {};
    // Default to 'structured_legal' if not specified
    const behaviorMode = config.behavior_mode || 'structured_legal';
    
    
    // 2. Search similar documents (Parallelize RAG Pipeline)
    let documents: any[] = [];
    
    // Fetch conversation history (Get latest 10, then reverse to chronological)
    const { data: historyData } = await supabaseAdmin
        .from('messages')
        .select('sender_type, content')
        .eq('consultation_id', consultationId)
        .order('created_at', { ascending: false }) 
        .limit(10); 

    // Format history for LLM
    const conversationHistory = (historyData || []).reverse().map((msg: any) => ({
        role: msg.sender_type === 'user' ? 'user' : 'assistant',
        content: msg.content
    }));

    // Remove the last message if it matches the current query (to avoid duplication when we construct the final prompt)
    // The current query was just inserted, so it should be the last one.
    if (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'user') {
        conversationHistory.pop();
    }

    const [vectorResults, textBoostResults] = await Promise.all([
        // Vector Search
        (async () => {
            try {
                const { data, error } = await supabaseAdmin.rpc('match_law_articles', {
                    query_embedding: embedding,
                    match_threshold: 0.1,
                    match_count: 15,
                    filter_jurisdiction: jurisdiction,
                    filter_category: category
                });
                if (error) throw error;
                return data || [];
            } catch (err) {
                console.warn('Fallback to old match_documents RPC.', err);
                const { data } = await supabaseAdmin.rpc('match_documents', {
                    query_embedding: embedding, 
                    match_threshold: 0.1,
                    match_count: 15
                });
                return data || [];
            }
        })(),
        // Text Boost Search
        (async () => {
            const articleMatch = query.match(/(?:المادة|مادة|Article)\s*(\d+)/i);
            if (articleMatch) {
                const articleNum = articleMatch[1];
                const { data: newTextDocs } = await supabaseAdmin
                    .from('law_articles')
                    .select('id, content, article_number, title')
                    .eq('article_number', articleNum)
                    .limit(3);

                if (newTextDocs && newTextDocs.length > 0) {
                     return newTextDocs.map((d: any) => ({
                        article_id: d.id,
                        chunk_content: d.content,
                        similarity: 1.0,
                        law_name: 'Jordan Labor Law',
                        article_number: d.article_number
                    }));
                }
            }
            return [];
        })()
    ]);

    documents = [...textBoostResults, ...vectorResults];

    // Deduplicate
    const seen = new Set();
    documents = documents.filter((d: any) => {
        const id = d.article_id || d.id;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });

    // --- STRICT CHECK (Configurable) ---
    // Only apply strict check if using custom mode with strict setting
    const restrictionLevel = config.restriction_level || 'medium';
    if (behaviorMode === 'custom' && (!documents || documents.length === 0) && restrictionLevel !== 'light') {
      const refusalMessage = "لا يوجد نص قانوني صريح يدعم ذلك";
      
      if (consultationId === 'test-mode') {
          return {
              content: refusalMessage,
              citation_metadata: [],
              prompt_used: 'STRICT_REFUSAL_TRIGGERED',
              raw_response: 'No documents found.'
          };
      }

      await supabaseAdmin.from('messages').insert({
        consultation_id: consultationId,
        sender_type: 'ai',
        content: refusalMessage,
        // citation_metadata: [] // removed if column doesn't exist or add to jsonb
      });
      return; 
    }

    // 3. Construct context
    const context = documents.map((d: any) => {
        const src = d.law_name ? `${d.law_name} - Article ${d.article_number || '?'}` : (d.document_name || 'Legal Document');
        return `[Source: ${src}]\n${d.chunk_content}`;
    }).join('\n\n');

    const citationMetadata = documents.map((d: any) => ({ 
        name: d.law_name || d.document_name, 
        article: d.article_number,
        similarity: d.similarity 
    }));

    // 4. Construct System Prompt
    let systemPrompt = '';
    
    // Check if we have a direct system prompt override (from prompt_config or manual override)
    // This handles the user's issue where "Main System Template" wasn't being recognized if it was passed as a full prompt
    const explicitSystemPrompt = config.system_prompt;

    if (explicitSystemPrompt) {
         // --- EXPLICIT SYSTEM PROMPT (Template-based or Custom) ---
         // Use the custom system prompt from the template
         systemPrompt = explicitSystemPrompt;
         
         // Append context to it
         systemPrompt += `\n\nCONTEXT FROM DATABASE:\n${context}`;
         
         // Append Output Format requirement if not present (crucial for frontend parsing)
         if (!systemPrompt.includes('<answer>')) {
             systemPrompt += `
             \n\nREQUIRED OUTPUT FORMAT:
                <reasoning>
                (Perform your legal analysis here.)
                </reasoning>
                <answer>
                (Your final response to the user. Professional Arabic.)
                </answer>
                <suggestions>
                (A JSON array of 3 strings in ARABIC for follow-up questions or answers.)
                </suggestions>
             `;
         }
    } else if (behaviorMode === 'structured_legal') {
        // --- STRUCTURED MODE (DEFAULT FALLBACK) ---
        systemPrompt = generateStructuredLegalPrompt({
            jurisdiction,
            tone: config.tone || 'professional',
            roleLabel: config.role_label || 'LegalMind Assistant',
            disclaimerText: config.disclaimer_text || 'تنويه: هذه معلومات قانونية عامة وليست استشارة مهنية. يرجى استشارة محامٍ لاتخاذ إجراءات محددة.'
        }, context);
        
    } else {
        // --- LEGACY FALLBACK ---

            systemPrompt = `You are an expert legal AI assistant named "LegalMind". 
            Your goal is to provide accurate, professional, and helpful legal analysis based on the provided context.`;

        if (restrictionLevel === 'strict') {
            systemPrompt += `\nCRITICAL: You are in STRICT mode. If the answer is not explicitly in the context, REFUSE to answer. Do not use general knowledge.`;
        } else if (restrictionLevel === 'medium') {
            systemPrompt += `\nCRITICAL: Base your answer primarily on the context. If context is missing, you may provide general legal principles but state clearly that it is general advice.`;
        } else { // light
            systemPrompt += `\nCRITICAL: You are a helpful assistant. Use the context if available, otherwise answer to the best of your ability.`;
        }

        const citationRule = config.citation_rule || 'strict';
        if (citationRule === 'strict') {
            systemPrompt += `\nCITATION RULE: Every legal claim MUST be supported by a specific Article Number. Format: [Law Name, Art. X].`;
        } else if (citationRule === 'loose') {
            systemPrompt += `\nCITATION RULE: Cite articles where possible, but natural language references are acceptable.`;
        }

        const answerStyle = config.answer_style || 'professional';
        if (answerStyle === 'concise') {
            systemPrompt += `\nSTYLE: Be concise and direct. Use bullet points. Avoid lengthy explanations.`;
        } else if (answerStyle === 'detailed') {
            systemPrompt += `\nSTYLE: Provide detailed analysis, explaining the reasoning and implications.`;
        }

        systemPrompt += `
        Internal Reasoning: You must think step-by-step before answering, but do NOT show this thinking to the user.
        Output Format:
           <reasoning>
           (Perform your legal analysis here.)
           </reasoning>
           <answer>
           (Your final response to the user. Professional Arabic.)
           </answer>
        `;
    }
    
    // Debug log to confirm reload
    console.log('RAG module loaded with fix.');

    const prompt = `Context:
    ${context}
    
    Question: ${query}
    
    Answer:`;

    // Generate response (Streaming supported)
    const isStreaming = !!onToken;
    let fullResponse = "";
    
    // We are calling generateCompletion with isStreaming=true IF onToken is provided
    // BUT generateCompletion in deepseek.ts expects the 3rd arg to be boolean stream.
    // If onToken is present, we want stream.
    
    if (isStreaming && onToken) {
        try {
            const stream = await generateCompletion([
              { role: 'system', content: systemPrompt },
              ...conversationHistory,
              { role: 'user', content: prompt }
            ], 0.7, true); // true for streaming

            // Process Stream
            // DeepSeek stream is a NodeJS Readable stream of buffers
            for await (const chunk of stream) {
                const lines = chunk.toString().split('\n').filter((line: string) => line.trim() !== '');
                for (const line of lines) {
                    if (line.includes('[DONE]')) break;
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            const content = data.choices[0]?.delta?.content || '';
                            if (content) {
                                fullResponse += content;
                                onToken(content); // Callback to SSE
                            }
                        } catch (e) {
                            // ignore parse errors
                        }
                    }
                }
            }
        } catch (streamError) {
             console.error('Stream processing error:', streamError);
             // If stream fails, try blocking fallback? No, just log.
        }
    } else {
        // --- BLOCKING MODE ---
        fullResponse = await generateCompletion([
          { role: 'system', content: systemPrompt },
          ...conversationHistory,
          { role: 'user', content: prompt }
        ], 0.7, false);
    }

    // Parse Response (Strip Reasoning, Preserve Suggestions)
    let finalContent = fullResponse;
    const answerMatch = fullResponse.match(/<answer>([\s\S]*?)<\/answer>/i);
    const suggestionsMatch = fullResponse.match(/<suggestions>([\s\S]*?)<\/suggestions>/i);

    if (answerMatch) {
        finalContent = answerMatch[1].trim();
        // Append suggestions back so frontend can parse them
        if (suggestionsMatch) {
            finalContent += `\n\n<suggestions>${suggestionsMatch[1]}</suggestions>`;
        }
    } else {
        // Fallback: if model forgot tags, try to strip reasoning if present
        finalContent = fullResponse.replace(/<reasoning>[\s\S]*?<\/reasoning>/i, '').trim();
        // Try to preserve suggestions if stripping reasoning removed them (unlikely if regex is correct, but safe)
        if (!finalContent.includes('<suggestions>') && suggestionsMatch) {
             finalContent += `\n\n<suggestions>${suggestionsMatch[1]}</suggestions>`;
        }
    }
    
    // 5. Save response
    if (consultationId !== 'test-mode') {
        const { data: responseData, error: responseError } = await supabaseAdmin
          .from('messages')
          .insert({
            consultation_id: consultationId,
            sender_type: 'ai',
            content: finalContent,
            ai_context: { citation_metadata: citationMetadata }
          })
          .select()
          .single();

        if (responseError) throw responseError;

        await supabaseAdmin
          .from('consultations')
          .update({ status: 'completed', updated_at: new Date().toISOString() })
          .eq('id', consultationId);
          
        return responseData;
    } else {
        return {
            content: finalContent,
            citation_metadata: citationMetadata,
            prompt_used: systemPrompt,
            raw_response: fullResponse
        };
    }

  } catch (error) {
    console.error('RAG processing error:', error);
    if (consultationId !== 'test-mode') {
        await supabaseAdmin.from('messages').insert({
            consultation_id: consultationId,
            sender_type: 'system',
            content: 'Error generating response. Please try again.'
        });
        await supabaseAdmin.from('consultations').update({ status: 'failed' }).eq('id', consultationId);
    }
    throw error;
  }
};
