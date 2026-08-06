/**
 * OpenAI-compatible chat backend (Ollama, LM Studio, vLLM, etc.)
 * Default: Ollama at http://127.0.0.1:11434/v1
 */

import type { ChatBackend } from './types';
import type { BackendResponse, ChatTurn, ModelDescriptor } from '../types';

function toOpenAiMessages(
  history: ChatTurn[],
  systemInstruction: string,
  thinkingEnabled: boolean
) {
  const messages: { role: string; content: string }[] = [];
  if (systemInstruction.trim()) {
    let system = systemInstruction.trim();
    if (thinkingEnabled) {
      system +=
        '\n\nWhen helpful, reason carefully. You may put private chain-of-thought inside <think>...</think> and the final answer after.';
    }
    messages.push({ role: 'system', content: system });
  }
  for (const turn of history) {
    if (turn.role === 'system') continue;
    let content = turn.text;
    if (turn.imageUrls?.length) {
      content += `\n\n[User attached ${turn.imageUrls.length} image(s). Describe or use OCR text if provided in the message.]`;
    }
    messages.push({
      role: turn.role === 'assistant' ? 'assistant' : 'user',
      content
    });
  }
  return messages;
}

export function createOpenAiCompatBackend(opts: { baseUrl: string; apiKey?: string }): ChatBackend {
  let abort: AbortController | null = null;

  return {
    id: 'openai-compat',
    label: 'OpenAI-compatible (Ollama)',

    async initialize() {
      // no-op; connection checked on first stream
    },

    cancel() {
      abort?.abort();
      abort = null;
    },

    async streamReply({ model, history, systemInstruction, thinkingEnabled, onPartial, signal }) {
      abort = new AbortController();
      if (signal) {
        if (signal.aborted) abort.abort();
        else signal.addEventListener('abort', () => abort?.abort(), { once: true });
      }

      const modelName = model.ollamaModel || model.id;
      const base = opts.baseUrl.replace(/\/$/, '');
      const url = `${base}/chat/completions`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.apiKey || 'ollama'}`
        },
        body: JSON.stringify({
          model: modelName,
          stream: true,
          messages: toOpenAiMessages(history, systemInstruction, thinkingEnabled)
        }),
        signal: abort.signal
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new Error(
          `Inference failed (${res.status}): ${errText || res.statusText}. Is Ollama running at ${base}?`
        );
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body from inference server');

      const decoder = new TextDecoder();
      let buffer = '';
      let text = '';
      let thinking = '';

      const emit = () => {
        // Split optional <think> blocks
        const thinkMatch = text.match(/<think>([\s\S]*?)<\/think>/i);
        if (thinkMatch) {
          thinking = thinkMatch[1].trim();
          const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
          onPartial({ text: cleaned || text, thinking });
        } else {
          onPartial({ text, thinking: thinking || undefined });
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const json = JSON.parse(data) as {
              choices?: { delta?: { content?: string } }[];
            };
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              text += delta;
              emit();
            }
          } catch {
            // ignore partial JSON
          }
        }
      }

      const thinkMatch = text.match(/<think>([\s\S]*?)<\/think>/i);
      const result: BackendResponse = thinkMatch
        ? {
            text: text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim(),
            thinking: thinkMatch[1].trim()
          }
        : { text: text.trim() };

      onPartial(result);
      return result;
    }
  };
}
