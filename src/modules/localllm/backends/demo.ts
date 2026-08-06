/**
 * Offline demo backend — streams a canned reply so the UI works without Ollama/WebGPU.
 */

import type { ChatBackend } from './types';
import type { BackendResponse } from '../types';

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const t = setTimeout(() => resolve(), ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

export function createDemoBackend(): ChatBackend {
  let cancelled = false;

  return {
    id: 'demo',
    label: 'Demo (no local model)',

    async initialize() {},

    cancel() {
      cancelled = true;
    },

    async streamReply({ model, history, systemInstruction, thinkingEnabled, onPartial, signal }) {
      cancelled = false;
      const lastUser = [...history].reverse().find((t) => t.role === 'user');
      const prompt = lastUser?.text?.slice(0, 200) || '(empty)';

      const thinking = thinkingEnabled
        ? `User asked: "${prompt}". I will answer using the demo backend for model ${model.displayName}.`
        : undefined;

      if (thinking) {
        onPartial({ text: '', thinking });
        await sleep(200, signal);
      }

      const reply = [
        `**Demo mode** — no local weights loaded.`,
        ``,
        `Selected model: **${model.displayName}** (${model.backendLabel}).`,
        `To run real inference:`,
        `1. Install [Ollama](https://ollama.com) and pull \`${model.ollamaModel || model.id}\``,
        `2. Set provider to **OpenAI-compatible** with base URL \`http://127.0.0.1:11434/v1\``,
        `3. Or download artifacts from Hugging Face on the Models page (same links as Pocket LLM).`,
        ``,
        systemInstruction ? `_Instruction preset active (${systemInstruction.slice(0, 80)}…)_` : '',
        ``,
        `Your message: “${prompt}”`
      ]
        .filter(Boolean)
        .join('\n');

      let text = '';
      for (const word of reply.split(/(\s+)/)) {
        if (cancelled || signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        text += word;
        onPartial({ text, thinking });
        await sleep(12, signal);
      }

      const result: BackendResponse = { text, thinking };
      return result;
    }
  };
}
