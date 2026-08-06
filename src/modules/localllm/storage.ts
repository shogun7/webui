/**
 * @module localllm/storage
 * localStorage + IndexedDB helpers for sessions and settings.
 */

import type { ChatSession, LocalllmSettings } from './types';
import { DEFAULT_PRESET_ID } from './presets';

const SETTINGS_KEY = 'webui.localllm.settings.v1';
const SESSIONS_KEY = 'webui.localllm.sessions.v1';

export const DEFAULT_SETTINGS: LocalllmSettings = {
  provider: 'openai-compat',
  openaiBaseUrl: 'http://127.0.0.1:11434/v1',
  openaiApiKey: 'ollama',
  selectedModelId: 'qwen3',
  thinkingEnabled: false,
  instructionPresetId: DEFAULT_PRESET_ID,
  customInstruction: '',
  chatFontSizePx: 14,
  installedModelIds: []
};

function canUseStorage() {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

export function loadSettings(): LocalllmSettings {
  if (!canUseStorage()) return { ...DEFAULT_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<LocalllmSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: LocalllmSettings) {
  if (!canUseStorage()) return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadSessions(): ChatSession[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]) {
  if (!canUseStorage()) return;
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function newSessionId() {
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newTurnId() {
  return `turn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
