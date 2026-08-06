'use client';

import { create } from 'zustand';
import {
  MODEL_CATALOG,
  clearModelCache,
  createDemoBackend,
  createOpenAiCompatBackend,
  createWebLlmBackend,
  downloadToCache,
  findModelById,
  getPreset,
  loadSessions,
  loadSettings,
  newSessionId,
  newTurnId,
  saveSessions,
  saveSettings,
  type ChatSession,
  type ChatTurn,
  type LocalllmSettings,
  type ModelDownloadState,
  type ModelDescriptor
} from '@/modules/localllm';
import type { ChatBackend } from '@/modules/localllm';

type LocalllmState = {
  hydrated: boolean;
  settings: LocalllmSettings;
  sessions: ChatSession[];
  activeSessionId: string | null;
  draft: string;
  statusMessage: string;
  isReady: boolean;
  isGenerating: boolean;
  downloadState: ModelDownloadState;
  error: string | null;
  attachedImages: string[];

  hydrate: () => void;
  setSettings: (patch: Partial<LocalllmSettings>) => void;
  selectSession: (id: string) => void;
  newChat: () => void;
  deleteSession: (id: string) => void;
  setDraft: (v: string) => void;
  setAttachedImages: (urls: string[]) => void;
  markInstalled: (modelId: string, installed: boolean) => Promise<void>;
  downloadModel: (model: ModelDescriptor) => Promise<void>;
  sendMessage: () => Promise<void>;
  stopGeneration: () => void;
  getActiveSession: () => ChatSession | undefined;
  getSelectedModel: () => ModelDescriptor | null;
  resolveInstruction: () => string;
};

let backend: ChatBackend | null = null;
let abortCtrl: AbortController | null = null;

function ensureBackend(settings: LocalllmSettings): ChatBackend {
  if (settings.provider === 'webllm') {
    backend = createWebLlmBackend();
  } else if (settings.provider === 'demo') {
    backend = createDemoBackend();
  } else {
    backend = createOpenAiCompatBackend({
      baseUrl: settings.openaiBaseUrl,
      apiKey: settings.openaiApiKey
    });
  }
  return backend;
}

function titleFromText(text: string) {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > 42 ? `${t.slice(0, 42)}…` : t || 'New chat';
}

export const useLocalllmStore = create<LocalllmState>((set, get) => ({
  hydrated: false,
  settings: loadSettings(),
  sessions: [],
  activeSessionId: null,
  draft: '',
  statusMessage: 'Configure a model and provider to start.',
  isReady: true,
  isGenerating: false,
  downloadState: { status: 'idle' },
  error: null,
  attachedImages: [],

  hydrate: () => {
    const settings = loadSettings();
    let sessions = loadSessions();
    if (!sessions.length) {
      const id = newSessionId();
      const now = new Date().toISOString();
      sessions = [
        {
          id,
          title: 'New chat',
          modelId: settings.selectedModelId,
          turns: [],
          createdAt: now,
          updatedAt: now
        }
      ];
      saveSessions(sessions);
    }
    set({
      hydrated: true,
      settings,
      sessions,
      activeSessionId: sessions[0]?.id ?? null,
      statusMessage: 'Ready'
    });
  },

  setSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    saveSettings(settings);
    backend = null;
    set({ settings });
  },

  selectSession: (id) => set({ activeSessionId: id, error: null }),

  newChat: () => {
    const id = newSessionId();
    const now = new Date().toISOString();
    const session: ChatSession = {
      id,
      title: 'New chat',
      modelId: get().settings.selectedModelId,
      turns: [],
      createdAt: now,
      updatedAt: now
    };
    const sessions = [session, ...get().sessions];
    saveSessions(sessions);
    set({ sessions, activeSessionId: id, draft: '', attachedImages: [], error: null });
  },

  deleteSession: (id) => {
    let sessions = get().sessions.filter((s) => s.id !== id);
    if (!sessions.length) {
      const nid = newSessionId();
      const now = new Date().toISOString();
      sessions = [
        {
          id: nid,
          title: 'New chat',
          modelId: get().settings.selectedModelId,
          turns: [],
          createdAt: now,
          updatedAt: now
        }
      ];
    }
    saveSessions(sessions);
    set({
      sessions,
      activeSessionId: get().activeSessionId === id ? sessions[0].id : get().activeSessionId
    });
  },

  setDraft: (v) => set({ draft: v }),
  setAttachedImages: (urls) => set({ attachedImages: urls }),

  markInstalled: async (modelId, installed) => {
    const installedModelIds = installed
      ? Array.from(new Set([...get().settings.installedModelIds, modelId]))
      : get().settings.installedModelIds.filter((id) => id !== modelId);
    if (!installed) await clearModelCache(modelId);
    get().setSettings({ installedModelIds });
  },

  downloadModel: async (model) => {
    set({
      downloadState: {
        status: 'running',
        modelId: model.id,
        modelName: model.displayName,
        bytesDownloaded: 0,
        totalBytes: model.approxDownloadBytes
      }
    });
    await downloadToCache(model, (state) => set({ downloadState: state }));
    const st = get().downloadState;
    if (st.status === 'completed') {
      await get().markInstalled(model.id, true);
    }
  },

  stopGeneration: () => {
    abortCtrl?.abort();
    backend?.cancel?.();
    set({ isGenerating: false, statusMessage: 'Stopped' });
  },

  getActiveSession: () => get().sessions.find((s) => s.id === get().activeSessionId),

  getSelectedModel: () => findModelById(get().settings.selectedModelId),

  resolveInstruction: () => {
    const s = get().settings;
    if (s.instructionPresetId === 'custom' && s.customInstruction.trim()) {
      return s.customInstruction.trim();
    }
    const preset = getPreset(s.instructionPresetId);
    if (s.instructionPresetId === 'custom') return preset.instruction;
    return preset.instruction;
  },

  sendMessage: async () => {
    const state = get();
    const text = state.draft.trim();
    if (!text && !state.attachedImages.length) return;
    if (state.isGenerating) return;

    const model = state.getSelectedModel();
    if (!model) {
      set({ error: 'Select a model first (Models page or picker).' });
      return;
    }

    const session = state.getActiveSession();
    if (!session) return;

    const now = new Date().toISOString();
    const userTurn: ChatTurn = {
      id: newTurnId(),
      role: 'user',
      text: text || '(image)',
      imageUrls: state.attachedImages.length ? [...state.attachedImages] : undefined,
      createdAt: now
    };

    const assistantId = newTurnId();
    const assistantTurn: ChatTurn = {
      id: assistantId,
      role: 'assistant',
      text: '',
      createdAt: now
    };

    const turns = [...session.turns, userTurn, assistantTurn];
    const updated: ChatSession = {
      ...session,
      title: session.turns.length === 0 ? titleFromText(text) : session.title,
      modelId: model.id,
      turns,
      updatedAt: now
    };
    const sessions = state.sessions.map((s) => (s.id === session.id ? updated : s));
    saveSessions(sessions);

    set({
      sessions,
      draft: '',
      attachedImages: [],
      isGenerating: true,
      statusMessage: 'Generating…',
      error: null
    });

    abortCtrl = new AbortController();
    const b = ensureBackend(state.settings);

    try {
      set({ statusMessage: 'Loading model…' });
      await b.initialize(model);
      set({ statusMessage: 'Model is ready · streaming…', isReady: true });

      const history = turns.filter((t) => t.id !== assistantId);
      await b.streamReply({
        model,
        history,
        systemInstruction: state.resolveInstruction(),
        thinkingEnabled: state.settings.thinkingEnabled && model.supportsThinking,
        signal: abortCtrl.signal,
        onPartial: (partial) => {
          set((st) => {
            const sessions2 = st.sessions.map((s) => {
              if (s.id !== session.id) return s;
              return {
                ...s,
                turns: s.turns.map((t) =>
                  t.id === assistantId
                    ? {
                        ...t,
                        text: partial.text,
                        thinking: partial.thinking
                      }
                    : t
                ),
                updatedAt: new Date().toISOString()
              };
            });
            saveSessions(sessions2);
            return { sessions: sessions2 };
          });
        }
      });

      set({ isGenerating: false, statusMessage: 'Ready' });
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Generation stopped'
          : err instanceof Error
            ? err.message
            : String(err);
      set((st) => {
        const sessions2 = st.sessions.map((s) => {
          if (s.id !== session.id) return s;
          return {
            ...s,
            turns: s.turns.map((t) =>
              t.id === assistantId && !t.text ? { ...t, text: `⚠️ ${message}` } : t
            )
          };
        });
        saveSessions(sessions2);
        return {
          sessions: sessions2,
          isGenerating: false,
          statusMessage: 'Error',
          error: message
        };
      });
    }
  }
}));

export { MODEL_CATALOG };
