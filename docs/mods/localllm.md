# Module: Local LLM (`localllm`)

Port of **Pocket LLM** (Android ONNX/LiteRT) capabilities into WebUI, retaining the existing **shadcn / WebUI** design system.

| | |
|--|--|
| **Module id** | `localllm` |
| **Version** | `1.0.0` |
| **Source inspiration** | `/Users/vher/Documents/android_dev/pocketllm` (and upstream local-llms-on-android) |
| **Code root** | `src/modules/localllm/` |
| **UI (webui host)** | `src/features/localllm/` |
| **Routes** | `/dashboard/localllm`, `/dashboard/localllm/models` |
| **Branch** | `feat/local-llm` |

---

## 1. Why not copy Android ONNX/LiteRT binary-for-binary?

Pocket LLM runs **ONNX Runtime** and **LiteRT** on device. Cloudflare Workers and the Next.js edge runtime **cannot** load multi‑GB LiteRT/ONNX sessions the same way.

| Platform | Inference approach |
|----------|-------------------|
| Android (Pocket LLM) | ONNX + LiteRT native |
| WebUI (this module) | **(A)** Browser WebGPU via optional WebLLM · **(B)** Local **Ollama / OpenAI-compatible** HTTP · **(C)** Catalog + download links for the same Hugging Face artifacts |

The **product features** (catalog, downloads, multi-chat, instructions, thinking, voice, images) are preserved; the **runtime backends** are web-appropriate.

---

## 2. Feature mapping (Pocket LLM → WebUI)

| Pocket LLM feature | WebUI adaptation |
|--------------------|------------------|
| Model registry + HF links | `catalog.ts` — same models + URLs |
| In-app download + progress | Browser download / Cache + progress UI |
| Delete downloaded models | Clear Cache API / OPFS entries + localStorage |
| Model switch | Model picker in chat + Models page |
| Multi-turn chat + history drawer | Session list + IndexedDB |
| Streaming replies | SSE / fetch stream (Ollama) or WebLLM callbacks |
| Thinking mode (Qwen3 / Gemma) | Toggle when `supportsThinking` |
| Instruction presets + custom | Same presets as Android |
| Voice input | Web Speech API |
| Image + OCR | File attach; OCR via browser `Tesseract`-optional text extract note; vision if backend supports |
| Camera | `capture` input attribute + file picker |
| Copy assistant reply | Clipboard button |
| Light/dark + font size | Existing theme system + chat font size setting |
| Offline after download | Ollama offline; WebLLM offline after cache warm |

---

## 3. Architecture

```text
┌──────────────────────────────────────────────────────────┐
│  features/localllm (shadcn UI)                            │
│  chat page · models library · settings sheet              │
└────────────────────────────┬─────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────┐
│  modules/localllm                                         │
│  catalog · presets · types · storage · download           │
│  backends: openai-compat | webllm | demo                  │
└────────────────────────────┬─────────────────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          ▼                  ▼                  ▼
   Ollama/OpenAI HTTP    WebGPU WebLLM     HF download links
   (localhost:11434)     (browser only)    (user browser/OS)
```

---

## 4. Model catalog & download links

Mirrored from Pocket LLM `ModelRegistry` (Hugging Face):

| Model | Backend (Android) | Approx size | Download |
|-------|-------------------|-------------|----------|
| Gemma 4 E4B LiteRT | LiteRT | 3.65 GB | [HF](https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm) |
| Gemma 4 E2B LiteRT | LiteRT | 2.58 GB | [HF](https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm) |
| DeepSeek R1 Distill Qwen 1.5B LiteRT | LiteRT | 1.83 GB | [HF](https://huggingface.co/litert-community/DeepSeek-R1-Distill-Qwen-1.5B) |
| Qwen3 0.6B LiteRT | LiteRT | 614 MB | [HF](https://huggingface.co/litert-community/Qwen3-0.6B) |
| Qwen3 0.6B Q4F16 ONNX | ONNX | 592 MB | [HF](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX) |
| Qwen2.5 0.5B ONNX | ONNX | ~2.0 GB | [HF](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) |

Exact file URLs live in `src/modules/localllm/catalog.ts`.

### Suggested desktop path (Ollama)

After installing [Ollama](https://ollama.com):

```bash
ollama pull qwen2.5:0.5b
ollama pull qwen3:0.6b
# Gemma / larger models as available on ollama.com/library
```

Point WebUI **Settings → Inference endpoint** to `http://127.0.0.1:11434` (or your host). CORS: Ollama must allow the webui origin, or use a same-origin proxy.

---

## 5. Implementation phases

### Phase A — Foundation (this PR / branch)

1. `src/modules/localllm/*` catalog, types, presets, storage, download helpers  
2. OpenAI-compatible + demo backends  
3. Models library UI + Local LLM chat UI (shadcn)  
4. Nav + routes + docs  
5. Client-only WebLLM optional loader (dynamic import)

### Phase B — Polish

1. Same-origin Workers proxy for Ollama (optional env)  
2. Full OPFS multi-GB download resume  
3. Tesseract OCR worker for image→text  
4. R2 optional shared model cache for org (not private offline)

---

## 6. Security notes

- Model weights are large; never commit them.  
- Browser downloads go to the **user device**, not the Worker.  
- If exposing Ollama via a Worker proxy, gate it behind session auth.  
- Demo backend must never be used for real secrets.

---

## 7. Testing checklist

- [ ] Models page lists all catalog entries with sizes and HF links  
- [ ] Download opens correct Hugging Face URL / tracks “installed” flag  
- [ ] New chat / history / delete session  
- [ ] Stream reply with Ollama when running  
- [ ] Thinking toggle only on models with `supportsThinking`  
- [ ] Instruction presets apply to next turn  
- [ ] Voice input fills composer (Chrome)  
- [ ] Copy assistant message  
- [ ] UI uses existing theme tokens (no Pocket LLM Android CSS)

---

*Designed for WebUI @ Cloudflare + browser-local inference. Feature parity with Pocket LLM product surface, not Android native runtimes.*
