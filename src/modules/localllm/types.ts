/**
 * @module localllm/types
 * Portable chat + model types (Pocket LLM–aligned).
 */

export type ChatRole = 'system' | 'user' | 'assistant';

export type ChatTurn = {
  id: string;
  role: ChatRole;
  text: string;
  /** Optional image data URLs or blob URLs attached to this turn */
  imageUrls?: string[];
  thinking?: string;
  createdAt: string;
};

export type ChatSession = {
  id: string;
  title: string;
  modelId: string | null;
  turns: ChatTurn[];
  updatedAt: string;
  createdAt: string;
};

export type PromptStyle = 'QWEN2_5' | 'QWEN3' | 'GEMMA' | 'GENERIC';

export type ModelBackendKind = 'onnx' | 'litert' | 'webllm' | 'openai-compat';

export type ModelDownloadFile = {
  localFileName: string;
  downloadUrl: string;
  expectedBytes?: number | null;
};

export type ModelDescriptor = {
  id: string;
  displayName: string;
  supportsThinking: boolean;
  supportsDirectImageInput: boolean;
  backendLabel: string;
  backendKind: ModelBackendKind;
  sizeLabel: string;
  deviceRecommendation: string;
  approxDownloadBytes: number;
  downloadFiles: ModelDownloadFile[];
  defaultInstruction: string;
  promptStyle: PromptStyle;
  /** Optional Ollama / OpenAI model id when using openai-compat backend */
  ollamaModel?: string;
  /** Optional WebLLM model id when using WebGPU path */
  webllmModelId?: string;
  hfRepoUrl?: string;
  licenseNote?: string;
};

export type ModelDownloadState =
  | { status: 'idle' }
  | {
      status: 'running';
      modelId: string;
      modelName: string;
      fileName?: string | null;
      bytesDownloaded: number;
      totalBytes?: number | null;
    }
  | { status: 'completed'; modelId: string; modelName: string }
  | { status: 'failed'; modelId: string; modelName: string; message: string };

export type InferenceProvider = 'openai-compat' | 'webllm' | 'demo';

export type LocalllmSettings = {
  provider: InferenceProvider;
  /** e.g. http://127.0.0.1:11434/v1 */
  openaiBaseUrl: string;
  openaiApiKey: string;
  selectedModelId: string | null;
  thinkingEnabled: boolean;
  instructionPresetId: string;
  customInstruction: string;
  chatFontSizePx: number;
  /** Model ids the user has marked downloaded/installed */
  installedModelIds: string[];
};

export type BackendResponse = {
  text: string;
  thinking?: string;
};

export type StreamHandlers = {
  onPartial: (partial: BackendResponse) => void;
  signal?: AbortSignal;
};
