/**
 * @module localllm/download
 * Browser helpers to open HF model links and track "installed" state.
 *
 * Multi-GB LiteRT/ONNX files are opened via the browser download manager
 * (same URLs as Pocket LLM). We mark a model installed after the user
 * confirms or when Cache API stores a small sentinel.
 */

import type { ModelDescriptor, ModelDownloadState } from './types';

const CACHE_NAME = 'webui-localllm-models-v1';

export type DownloadProgressCallback = (state: ModelDownloadState) => void;

/** Open Hugging Face file downloads in the browser (user's download folder). */
export function openModelDownloads(model: ModelDescriptor) {
  for (const file of model.downloadFiles) {
    const a = document.createElement('a');
    a.href = file.downloadUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = file.localFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

/** Open the model repo page on Hugging Face. */
export function openModelRepo(model: ModelDescriptor) {
  const url = model.hfRepoUrl ?? model.downloadFiles[0]?.downloadUrl;
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Best-effort progressive download into Cache API for smaller artifacts
 * (tokenizers). Large weights still use `openModelDownloads`.
 */
export async function downloadToCache(
  model: ModelDescriptor,
  onProgress?: DownloadProgressCallback
): Promise<void> {
  if (typeof caches === 'undefined') {
    openModelDownloads(model);
    onProgress?.({
      status: 'completed',
      modelId: model.id,
      modelName: model.displayName
    });
    return;
  }

  const cache = await caches.open(CACHE_NAME);
  const total = model.approxDownloadBytes;

  try {
    for (const file of model.downloadFiles) {
      // For multi-GB weights, prefer native browser download (more reliable)
      if ((file.expectedBytes ?? model.approxDownloadBytes) > 80 * 1024 * 1024) {
        openModelDownloads(model);
        onProgress?.({
          status: 'completed',
          modelId: model.id,
          modelName: model.displayName
        });
        // Sentinel so we can mark "installed"
        await cache.put(
          new Request(`https://localllm.local/models/${model.id}/installed`),
          new Response(JSON.stringify({ modelId: model.id, at: new Date().toISOString() }), {
            headers: { 'Content-Type': 'application/json' }
          })
        );
        return;
      }

      onProgress?.({
        status: 'running',
        modelId: model.id,
        modelName: model.displayName,
        fileName: file.localFileName,
        bytesDownloaded: 0,
        totalBytes: file.expectedBytes ?? total
      });

      const res = await fetch(file.downloadUrl, { mode: 'cors' });
      if (!res.ok) throw new Error(`Download failed: ${res.status} ${file.localFileName}`);

      const blob = await res.blob();
      await cache.put(
        new Request(`https://localllm.local/models/${model.id}/${file.localFileName}`),
        new Response(blob)
      );

      onProgress?.({
        status: 'running',
        modelId: model.id,
        modelName: model.displayName,
        fileName: file.localFileName,
        bytesDownloaded: blob.size,
        totalBytes: file.expectedBytes ?? blob.size
      });
    }

    await cache.put(
      new Request(`https://localllm.local/models/${model.id}/installed`),
      new Response(JSON.stringify({ modelId: model.id, at: new Date().toISOString() }), {
        headers: { 'Content-Type': 'application/json' }
      })
    );

    onProgress?.({
      status: 'completed',
      modelId: model.id,
      modelName: model.displayName
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Fallback: open HF links so user can still obtain weights
    openModelDownloads(model);
    onProgress?.({
      status: 'failed',
      modelId: model.id,
      modelName: model.displayName,
      message:
        message.includes('Failed to fetch') || message.includes('CORS')
          ? 'Browser blocked direct cache download (CORS). Opened Hugging Face download links instead — mark as installed after download.'
          : message
    });
  }
}

export async function isModelCached(modelId: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(
      new Request(`https://localllm.local/models/${modelId}/installed`)
    );
    return Boolean(hit);
  } catch {
    return false;
  }
}

export async function clearModelCache(modelId: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await caches.open(CACHE_NAME);
  const keys = await cache.keys();
  await Promise.all(
    keys.filter((req) => req.url.includes(`/models/${modelId}/`)).map((req) => cache.delete(req))
  );
}
