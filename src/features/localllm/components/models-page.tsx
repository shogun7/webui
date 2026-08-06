'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  MODEL_CATALOG,
  formatBytes,
  openModelDownloads,
  openModelRepo,
  type ModelDescriptor
} from '@/modules/localllm';
import { useLocalllmStore } from '../store';
import { cn } from '@/lib/utils';

function DownloadBar() {
  const downloadState = useLocalllmStore((s) => s.downloadState);
  if (downloadState.status !== 'running') return null;
  const total = downloadState.totalBytes || 1;
  const pct = Math.min(100, Math.round((downloadState.bytesDownloaded / total) * 100));
  return (
    <div className='bg-muted/50 mb-4 rounded-lg border p-3'>
      <div className='mb-2 flex items-center justify-between text-sm'>
        <span>
          Downloading <strong>{downloadState.modelName}</strong>
          {downloadState.fileName ? ` · ${downloadState.fileName}` : ''}
        </span>
        <span className='text-muted-foreground tabular-nums'>{pct}%</span>
      </div>
      <Progress value={pct} />
    </div>
  );
}

function ModelCard({ model }: { model: ModelDescriptor }) {
  const settings = useLocalllmStore((s) => s.settings);
  const setSettings = useLocalllmStore((s) => s.setSettings);
  const downloadModel = useLocalllmStore((s) => s.downloadModel);
  const markInstalled = useLocalllmStore((s) => s.markInstalled);
  const downloadState = useLocalllmStore((s) => s.downloadState);
  const installed = settings.installedModelIds.includes(model.id);
  const selected = settings.selectedModelId === model.id;
  const busy = downloadState.status === 'running' && downloadState.modelId === model.id;

  return (
    <Card className={cn('flex flex-col', selected && 'ring-primary ring-2')}>
      <CardHeader className='pb-2'>
        <div className='flex items-start justify-between gap-2'>
          <CardTitle className='text-base leading-snug'>{model.displayName}</CardTitle>
          <Badge variant='secondary'>{model.backendLabel}</Badge>
        </div>
        <CardDescription className='text-xs'>{model.deviceRecommendation}</CardDescription>
      </CardHeader>
      <CardContent className='text-muted-foreground flex flex-1 flex-col gap-2 text-sm'>
        <div className='flex flex-wrap gap-2'>
          <Badge variant='outline'>{model.sizeLabel}</Badge>
          {model.supportsThinking ? <Badge variant='outline'>Thinking</Badge> : null}
          {model.supportsDirectImageInput ? <Badge variant='outline'>Image</Badge> : null}
          {installed ? <Badge>Installed</Badge> : null}
          {selected ? <Badge variant='default'>Active</Badge> : null}
        </div>
        <p className='text-xs'>
          Ollama: <code className='text-foreground'>{model.ollamaModel || '—'}</code>
        </p>
        <ul className='space-y-1 text-xs'>
          {model.downloadFiles.map((f) => (
            <li key={f.localFileName} className='truncate'>
              <a
                href={f.downloadUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='text-primary hover:underline'
              >
                {f.localFileName}
              </a>
              {f.expectedBytes ? (
                <span className='text-muted-foreground'> · {formatBytes(f.expectedBytes)}</span>
              ) : null}
            </li>
          ))}
        </ul>
        {model.licenseNote ? (
          <p className='text-muted-foreground text-[11px]'>{model.licenseNote}</p>
        ) : null}
      </CardContent>
      <CardFooter className='flex flex-wrap gap-2'>
        <Button size='sm' disabled={busy} onClick={() => void downloadModel(model)}>
          <Icons.download className='mr-1 h-4 w-4' />
          {busy ? 'Working…' : 'Download'}
        </Button>
        <Button size='sm' variant='outline' onClick={() => openModelDownloads(model)}>
          HF files
        </Button>
        <Button size='sm' variant='outline' onClick={() => openModelRepo(model)}>
          Repo
        </Button>
        <Button
          size='sm'
          variant={selected ? 'secondary' : 'default'}
          onClick={() => setSettings({ selectedModelId: model.id })}
        >
          {selected ? 'Selected' : 'Use'}
        </Button>
        {installed ? (
          <Button
            size='sm'
            variant='ghost'
            className='text-destructive'
            onClick={() => void markInstalled(model.id, false)}
          >
            Remove
          </Button>
        ) : (
          <Button size='sm' variant='ghost' onClick={() => void markInstalled(model.id, true)}>
            Mark installed
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

export function LocalllmModelsPage() {
  const hydrate = useLocalllmStore((s) => s.hydrate);
  const hydrated = useLocalllmStore((s) => s.hydrated);
  const downloadState = useLocalllmStore((s) => s.downloadState);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrate, hydrated]);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <p className='text-muted-foreground text-sm'>
            Same Hugging Face model catalog as Pocket LLM. Large weights download in the browser (or
            use Ollama). Inference uses Ollama / OpenAI-compatible APIs by default.
          </p>
        </div>
        <Button
          variant='outline'
          size='sm'
          nativeButton={false}
          render={<Link href='/dashboard/localllm' />}
        >
          <Icons.chat className='mr-1 h-4 w-4' />
          Open chat
        </Button>
      </div>

      <DownloadBar />

      {downloadState.status === 'failed' ? (
        <div className='border-destructive/40 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm'>
          {downloadState.message}
        </div>
      ) : null}

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
        {MODEL_CATALOG.map((m) => (
          <ModelCard key={m.id} model={m} />
        ))}
      </div>
    </div>
  );
}
