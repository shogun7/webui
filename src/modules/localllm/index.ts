/**
 * @module localllm
 * Exportable local LLM module for WebUI (Pocket LLM feature parity on web).
 *
 * See docs/mods/localllm.md
 */

export * from './types';
export * from './catalog';
export * from './presets';
export * from './storage';
export {
  openModelDownloads,
  openModelRepo,
  downloadToCache,
  isModelCached,
  clearModelCache
} from './download';
export type { DownloadProgressCallback } from './download';
export type { ChatBackend } from './backends/types';
export { createOpenAiCompatBackend } from './backends/openai-compat';
export { createDemoBackend } from './backends/demo';
export { createWebLlmBackend } from './backends/webllm';

export const LOCALLLM_MODULE = {
  id: 'localllm',
  version: '1.0.0',
  title: 'Local LLM',
  source: 'pocketllm / local-llms-on-android',
  dashboardPath: '/dashboard/localllm',
  modelsPath: '/dashboard/localllm/models',
  note: 'Android ONNX/LiteRT runtimes are not used; web uses Ollama/WebLLM + same HF download catalog.'
} as const;
