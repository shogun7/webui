/**
 * Optional WebGPU backend via dynamic import of @mlc-ai/web-llm.
 * Not bundled into the Worker unless the client package is installed and imported.
 *
 * Install (optional): bun add @mlc-ai/web-llm
 */

import type { ChatBackend } from './types';
import type { BackendResponse, ModelDescriptor } from '../types';

type WebLlmModule = {
  CreateMLCEngine: (
    modelId: string,
    config?: { initProgressCallback?: (p: { text: string; progress: number }) => void }
  ) => Promise<{
    chat: {
      completions: {
        create: (args: {
          messages: { role: string; content: string }[];
          stream?: boolean;
        }) => Promise<AsyncIterable<{ choices: { delta?: { content?: string } }[] }>>;
      };
    };
    unload?: () => Promise<void>;
  }>;
};

export function createWebLlmBackend(): ChatBackend {
  let engine: Awaited<ReturnType<WebLlmModule['CreateMLCEngine']>> | null = null;
  let loadedModelId: string | null = null;

  return {
    id: 'webllm',
    label: 'WebLLM (WebGPU)',

    async initialize(model: ModelDescriptor) {
      const modelId = model.webllmModelId;
      if (!modelId) {
        throw new Error(
          `${model.displayName} has no WebLLM mapping. Use Ollama (openai-compat) or download HF weights for desktop.`
        );
      }
      if (engine && loadedModelId === modelId) return;

      let mod: WebLlmModule;
      try {
        // Dynamic import — only in browser; optional dependency
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const imported = await (Function('return import("@mlc-ai/web-llm")')() as Promise<any>);
        mod = imported as WebLlmModule;
      } catch {
        throw new Error(
          'WebLLM package not installed. Run: bun add @mlc-ai/web-llm — or use Ollama provider.'
        );
      }

      if (engine?.unload) await engine.unload();
      engine = await mod.CreateMLCEngine(modelId);
      loadedModelId = modelId;
    },

    async streamReply({ history, systemInstruction, onPartial, signal }) {
      if (!engine) throw new Error('WebLLM engine not initialized');

      const messages: { role: string; content: string }[] = [];
      if (systemInstruction.trim()) {
        messages.push({ role: 'system', content: systemInstruction.trim() });
      }
      for (const t of history) {
        if (t.role === 'system') continue;
        messages.push({
          role: t.role === 'assistant' ? 'assistant' : 'user',
          content: t.text
        });
      }

      const stream = await engine.chat.completions.create({
        messages,
        stream: true
      });

      let text = '';
      for await (const chunk of stream) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          text += delta;
          onPartial({ text });
        }
      }
      const result: BackendResponse = { text: text.trim() };
      onPartial(result);
      return result;
    },

    async dispose() {
      if (engine?.unload) await engine.unload();
      engine = null;
      loadedModelId = null;
    }
  };
}
