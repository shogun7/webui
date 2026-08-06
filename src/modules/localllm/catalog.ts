/**
 * @module localllm/catalog
 * Model registry ported from Pocket LLM ModelDescriptor.kt / ModelRegistry.
 * Download URLs point at Hugging Face (same artifacts as the Android app).
 */

import type { ModelDescriptor } from './types';

const HF = 'https://huggingface.co';
const TOKENIZER = 'tokenizer.json';
const QWEN_ONNX = 'model.onnx';
const QWEN_LITERT = 'Qwen3-0.6B.litertlm';
const DEEPSEEK_LITERT = 'DeepSeek-R1-Distill-Qwen-1.5B_multi-prefill-seq_q8_ekv4096.litertlm';
const GEMMA_E2B = 'gemma-4-E2B-it.litertlm';
const GEMMA_E4B = 'gemma-4-E4B-it.litertlm';

const DEEPSEEK_REV = '2f8b8ee90d8f93b15305b699e8772b277d074a9a';
const GEMMA_E2B_REV = '7fa1d78473894f7e736a21d920c3aa80f950c0db';
const GEMMA_E4B_REV = '9695417f248178c63a9f318c6e0c56cb917cb837';

const DEFAULT_QWEN_INSTRUCTION =
  "You are Qwen. a helpful personal assistant. Answer clearly, naturally, and in a friendly way. Stay focused on the user's question and avoid unnecessary details. Keep replies concise but useful. Be conversational when appropriate, and ask a follow-up question only when needed.";

const DEFAULT_GEMMA_INSTRUCTION =
  "You are Gemma, a helpful personal assistant. Answer clearly, naturally, and in a friendly way. Stay focused on the user's question and avoid unnecessary details. Keep replies concise but useful. Be conversational when appropriate, and ask a follow-up question only when needed.";

export const MODEL_CATALOG: ModelDescriptor[] = [
  {
    id: 'gemma4_e4b',
    displayName: 'Gemma 4 E4B LiteRT',
    supportsThinking: true,
    supportsDirectImageInput: true,
    backendLabel: 'LiteRT',
    backendKind: 'litert',
    sizeLabel: '3.65 GB',
    deviceRecommendation: 'Best for flagship devices / high RAM',
    approxDownloadBytes: 3_654_467_584,
    defaultInstruction: DEFAULT_GEMMA_INSTRUCTION,
    promptStyle: 'GEMMA',
    ollamaModel: 'gemma3:4b',
    webllmModelId: 'gemma-2-2b-it-q4f32_1-MLC',
    hfRepoUrl: `${HF}/litert-community/gemma-4-E4B-it-litert-lm`,
    licenseNote: 'Gemma — Apache 2.0 (Google)',
    downloadFiles: [
      {
        localFileName: GEMMA_E4B,
        downloadUrl: `${HF}/litert-community/gemma-4-E4B-it-litert-lm/resolve/${GEMMA_E4B_REV}/${GEMMA_E4B}?download=true`,
        expectedBytes: 3_654_467_584
      }
    ]
  },
  {
    id: 'gemma4_e2b',
    displayName: 'Gemma 4 E2B LiteRT',
    supportsThinking: true,
    supportsDirectImageInput: true,
    backendLabel: 'LiteRT',
    backendKind: 'litert',
    sizeLabel: '2.58 GB',
    deviceRecommendation: 'Best for mid-range devices',
    approxDownloadBytes: 2_583_085_056,
    defaultInstruction: DEFAULT_GEMMA_INSTRUCTION,
    promptStyle: 'GEMMA',
    ollamaModel: 'gemma3:1b',
    webllmModelId: 'gemma-2-2b-it-q4f32_1-MLC',
    hfRepoUrl: `${HF}/litert-community/gemma-4-E2B-it-litert-lm`,
    licenseNote: 'Gemma — Apache 2.0 (Google)',
    downloadFiles: [
      {
        localFileName: GEMMA_E2B,
        downloadUrl: `${HF}/litert-community/gemma-4-E2B-it-litert-lm/resolve/${GEMMA_E2B_REV}/${GEMMA_E2B}?download=true`,
        expectedBytes: 2_583_085_056
      }
    ]
  },
  {
    id: 'deepseek_r1_distill_qwen_1_5b_litert',
    displayName: 'DeepSeek R1 Distill Qwen 1.5B LiteRT',
    supportsThinking: false,
    supportsDirectImageInput: false,
    backendLabel: 'LiteRT',
    backendKind: 'litert',
    sizeLabel: '1.83 GB',
    deviceRecommendation: 'Optional reasoning model; needs high RAM',
    approxDownloadBytes: 1_833_451_520,
    defaultInstruction:
      'You are DeepSeek-R1-Distill-Qwen, a careful reasoning assistant. Think through hard problems before answering, then give the user a clear, direct final answer. Keep simple answers concise.',
    promptStyle: 'QWEN3',
    ollamaModel: 'deepseek-r1:1.5b',
    hfRepoUrl: `${HF}/litert-community/DeepSeek-R1-Distill-Qwen-1.5B`,
    downloadFiles: [
      {
        localFileName: DEEPSEEK_LITERT,
        downloadUrl: `${HF}/litert-community/DeepSeek-R1-Distill-Qwen-1.5B/resolve/${DEEPSEEK_REV}/${DEEPSEEK_LITERT}?download=true`,
        expectedBytes: 1_833_451_520
      }
    ]
  },
  {
    id: 'qwen3_litert',
    displayName: 'Qwen3 0.6B LiteRT',
    supportsThinking: true,
    supportsDirectImageInput: false,
    backendLabel: 'LiteRT',
    backendKind: 'litert',
    sizeLabel: '614 MB',
    deviceRecommendation: 'Best for low-end / constrained devices',
    approxDownloadBytes: 614_000_000,
    defaultInstruction: DEFAULT_QWEN_INSTRUCTION,
    promptStyle: 'QWEN3',
    ollamaModel: 'qwen3:0.6b',
    webllmModelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    hfRepoUrl: `${HF}/litert-community/Qwen3-0.6B`,
    downloadFiles: [
      {
        localFileName: QWEN_LITERT,
        downloadUrl: `${HF}/litert-community/Qwen3-0.6B/resolve/main/${QWEN_LITERT}?download=true`
      }
    ]
  },
  {
    id: 'qwen3',
    displayName: 'Qwen3 0.6B Q4F16 ONNX',
    supportsThinking: true,
    supportsDirectImageInput: false,
    backendLabel: 'ONNX',
    backendKind: 'onnx',
    sizeLabel: '592 MB',
    deviceRecommendation: 'Good for low to mid-range devices',
    approxDownloadBytes: 592_000_000,
    defaultInstruction: DEFAULT_QWEN_INSTRUCTION,
    promptStyle: 'QWEN3',
    ollamaModel: 'qwen3:0.6b',
    webllmModelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    hfRepoUrl: `${HF}/onnx-community/Qwen3-0.6B-ONNX`,
    downloadFiles: [
      {
        localFileName: QWEN_ONNX,
        downloadUrl: `${HF}/onnx-community/Qwen3-0.6B-ONNX/resolve/main/onnx/model_q4f16.onnx?download=true`
      },
      {
        localFileName: TOKENIZER,
        downloadUrl: `${HF}/onnx-community/Qwen3-0.6B-ONNX/resolve/main/tokenizer.json?download=true`
      }
    ]
  },
  {
    id: 'qwen2_5',
    displayName: 'Qwen2.5 0.5B ONNX',
    supportsThinking: false,
    supportsDirectImageInput: false,
    backendLabel: 'ONNX',
    backendKind: 'onnx',
    sizeLabel: '2.0 GB',
    deviceRecommendation: 'Mid to high-end; full precision ONNX',
    approxDownloadBytes: 1_997_000_000,
    defaultInstruction: 'You are Qwen, created by Alibaba Cloud. You are a helpful assistant.',
    promptStyle: 'QWEN2_5',
    ollamaModel: 'qwen2.5:0.5b',
    webllmModelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    hfRepoUrl: `${HF}/onnx-community/Qwen2.5-0.5B-Instruct`,
    downloadFiles: [
      {
        localFileName: QWEN_ONNX,
        downloadUrl: `${HF}/onnx-community/Qwen2.5-0.5B-Instruct/resolve/main/onnx/model.onnx?download=true`
      },
      {
        localFileName: TOKENIZER,
        downloadUrl: `${HF}/onnx-community/Qwen2.5-0.5B-Instruct/resolve/main/tokenizer.json?download=true`
      }
    ]
  }
];

export function findModelById(id: string | null | undefined): ModelDescriptor | null {
  if (!id) return null;
  return MODEL_CATALOG.find((m) => m.id === id) ?? null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(0)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
