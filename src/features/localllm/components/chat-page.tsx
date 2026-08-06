'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { MODEL_CATALOG, INSTRUCTION_PRESETS, findModelById } from '@/modules/localllm';
import { useLocalllmStore } from '../store';

function useSpeechToText(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const toggle = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        start: () => void;
        stop: () => void;
        onresult:
          | ((ev: {
              resultIndex: number;
              results: { length: number; [i: number]: { 0: { transcript: string } } };
            }) => void)
          | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        start: () => void;
        stop: () => void;
        onresult:
          | ((ev: {
              resultIndex: number;
              results: { length: number; [i: number]: { 0: { transcript: string } } };
            }) => void)
          | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SR) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }

    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';
    rec.onresult = (ev) => {
      let text = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        text += ev.results[i]?.[0]?.transcript ?? '';
      }
      if (text) onResult(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  return { listening, toggle };
}

function MessageBubble({
  role,
  text,
  thinking,
  fontSize
}: {
  role: string;
  text: string;
  thinking?: string;
  fontSize: number;
}) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex w-full', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[min(100%,42rem)] rounded-2xl px-3 py-2 shadow-xs',
          isUser ? 'bg-primary text-primary-foreground' : 'bg-muted'
        )}
        style={{ fontSize }}
      >
        {thinking ? (
          <details className='mb-2 opacity-80'>
            <summary className='cursor-pointer text-xs font-medium'>Thinking</summary>
            <pre className='mt-1 whitespace-pre-wrap text-xs'>{thinking}</pre>
          </details>
        ) : null}
        <div className='whitespace-pre-wrap break-words'>{text || '…'}</div>
        {!isUser && text ? (
          <div className='mt-2 flex justify-end'>
            <Button
              type='button'
              size='sm'
              variant='ghost'
              className='h-7 px-2'
              onClick={async () => {
                await navigator.clipboard.writeText(text);
                toast.success('Copied');
              }}
            >
              <Icons.copy className='h-3.5 w-3.5' />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SettingsSheet() {
  const settings = useLocalllmStore((s) => s.settings);
  const setSettings = useLocalllmStore((s) => s.setSettings);

  return (
    <Sheet>
      <SheetTrigger
        render={<Button type='button' variant='outline' size='sm' aria-label='Settings' />}
      >
        <Icons.settings className='h-4 w-4' />
      </SheetTrigger>
      <SheetContent className='overflow-y-auto sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>Local LLM settings</SheetTitle>
          <SheetDescription>
            Pocket LLM–style controls. Inference defaults to Ollama (OpenAI-compatible). LiteRT/ONNX
            files download from Hugging Face.
          </SheetDescription>
        </SheetHeader>
        <div className='mt-4 space-y-4 p-1'>
          <div className='space-y-2'>
            <Label>Provider</Label>
            <Select
              value={settings.provider}
              onValueChange={(v) =>
                setSettings({
                  provider: (v as typeof settings.provider) || 'openai-compat'
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='openai-compat'>OpenAI-compatible (Ollama)</SelectItem>
                <SelectItem value='webllm'>WebLLM (WebGPU, optional pkg)</SelectItem>
                <SelectItem value='demo'>Demo (no model)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.provider === 'openai-compat' ? (
            <>
              <div className='space-y-2'>
                <Label htmlFor='baseUrl'>Base URL</Label>
                <Input
                  id='baseUrl'
                  value={settings.openaiBaseUrl}
                  onChange={(e) => setSettings({ openaiBaseUrl: e.target.value })}
                  placeholder='http://127.0.0.1:11434/v1'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='apiKey'>API key</Label>
                <Input
                  id='apiKey'
                  value={settings.openaiApiKey}
                  onChange={(e) => setSettings({ openaiApiKey: e.target.value })}
                  placeholder='ollama'
                />
              </div>
            </>
          ) : null}

          <div className='space-y-2'>
            <Label>Instruction preset</Label>
            <Select
              value={settings.instructionPresetId}
              onValueChange={(v) => setSettings({ instructionPresetId: v || 'assistant' })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INSTRUCTION_PRESETS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {settings.instructionPresetId === 'custom' ? (
            <div className='space-y-2'>
              <Label htmlFor='customInst'>Custom instruction</Label>
              <Textarea
                id='customInst'
                value={settings.customInstruction}
                onChange={(e) => setSettings({ customInstruction: e.target.value })}
                rows={4}
              />
            </div>
          ) : null}

          <div className='space-y-2'>
            <Label htmlFor='fontSize'>Chat font size ({settings.chatFontSizePx}px)</Label>
            <Input
              id='fontSize'
              type='range'
              min={12}
              max={20}
              value={settings.chatFontSizePx}
              onChange={(e) => setSettings({ chatFontSizePx: Number(e.target.value) })}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function LocalllmChatPage() {
  const hydrate = useLocalllmStore((s) => s.hydrate);
  const hydrated = useLocalllmStore((s) => s.hydrated);
  const sessions = useLocalllmStore((s) => s.sessions);
  const activeSessionId = useLocalllmStore((s) => s.activeSessionId);
  const selectSession = useLocalllmStore((s) => s.selectSession);
  const newChat = useLocalllmStore((s) => s.newChat);
  const deleteSession = useLocalllmStore((s) => s.deleteSession);
  const draft = useLocalllmStore((s) => s.draft);
  const setDraft = useLocalllmStore((s) => s.setDraft);
  const sendMessage = useLocalllmStore((s) => s.sendMessage);
  const stopGeneration = useLocalllmStore((s) => s.stopGeneration);
  const isGenerating = useLocalllmStore((s) => s.isGenerating);
  const statusMessage = useLocalllmStore((s) => s.statusMessage);
  const error = useLocalllmStore((s) => s.error);
  const settings = useLocalllmStore((s) => s.settings);
  const setSettings = useLocalllmStore((s) => s.setSettings);
  const attachedImages = useLocalllmStore((s) => s.attachedImages);
  const setAttachedImages = useLocalllmStore((s) => s.setAttachedImages);
  const getActiveSession = useLocalllmStore((s) => s.getActiveSession);

  const session = getActiveSession();
  const model = findModelById(settings.selectedModelId);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { listening, toggle: toggleMic } = useSpeechToText((text) => {
    setDraft(draft ? `${draft} ${text}` : text);
  });

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrate, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.turns, isGenerating]);

  const onPickImages = (files: FileList | null) => {
    if (!files?.length) return;
    const readers = Array.from(files)
      .slice(0, 4)
      .map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result));
            r.onerror = () => reject(r.error);
            r.readAsDataURL(file);
          })
      );
    void Promise.all(readers).then((urls) => setAttachedImages([...attachedImages, ...urls]));
  };

  return (
    <div className='flex min-h-0 flex-1 gap-3'>
      {/* Session drawer */}
      <aside className='bg-card hidden w-56 shrink-0 flex-col rounded-xl border md:flex'>
        <div className='flex items-center justify-between border-b p-2'>
          <span className='text-sm font-medium'>Chats</span>
          <Button type='button' size='sm' variant='ghost' onClick={newChat}>
            <Icons.add className='h-4 w-4' />
          </Button>
        </div>
        <ScrollArea className='flex-1 p-2'>
          <div className='flex flex-col gap-1'>
            {sessions.map((s) => (
              <div
                key={s.id}
                className={cn(
                  'group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm',
                  s.id === activeSessionId ? 'bg-muted' : 'hover:bg-muted/60'
                )}
              >
                <button
                  type='button'
                  className='min-w-0 flex-1 truncate text-left'
                  onClick={() => selectSession(s.id)}
                >
                  {s.title}
                </button>
                <button
                  type='button'
                  className='text-muted-foreground opacity-0 group-hover:opacity-100'
                  onClick={() => deleteSession(s.id)}
                  aria-label='Delete chat'
                >
                  <Icons.trash className='h-3.5 w-3.5' />
                </button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Main chat */}
      <div className='bg-card flex min-h-0 min-w-0 flex-1 flex-col rounded-xl border'>
        <header className='flex flex-wrap items-center gap-2 border-b p-2 md:p-3'>
          <div className='flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3'>
            <Select
              value={settings.selectedModelId ?? undefined}
              onValueChange={(v) => setSettings({ selectedModelId: v })}
            >
              <SelectTrigger className='w-full sm:max-w-xs'>
                <SelectValue placeholder='Select model' />
              </SelectTrigger>
              <SelectContent>
                {MODEL_CATALOG.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-xs'>
              <Badge variant='outline'>{settings.provider}</Badge>
              <span>{statusMessage}</span>
            </div>
          </div>
          {model?.supportsThinking ? (
            <div className='flex items-center gap-2'>
              <Switch
                checked={settings.thinkingEnabled}
                onCheckedChange={(v) => setSettings({ thinkingEnabled: Boolean(v) })}
                id='thinking'
              />
              <Label htmlFor='thinking' className='text-xs'>
                Thinking
              </Label>
            </div>
          ) : null}
          <Button
            type='button'
            variant='outline'
            size='sm'
            nativeButton={false}
            render={<Link href='/dashboard/localllm/models' />}
          >
            Models
          </Button>
          <SettingsSheet />
        </header>

        <ScrollArea className='min-h-0 flex-1 p-3 md:p-4'>
          <div className='mx-auto flex max-w-3xl flex-col gap-3'>
            {!session?.turns.length ? (
              <div className='text-muted-foreground flex flex-col items-center gap-2 py-16 text-center text-sm'>
                <Icons.sparkles className='h-8 w-8 opacity-50' />
                <p>Private local chat — same model catalog as Pocket LLM.</p>
                <p className='text-xs'>
                  Download models on the Models page, or run Ollama with{' '}
                  <code>{model?.ollamaModel || 'qwen3:0.6b'}</code>.
                </p>
              </div>
            ) : (
              session.turns.map((t) => (
                <MessageBubble
                  key={t.id}
                  role={t.role}
                  text={t.text}
                  thinking={t.thinking}
                  fontSize={settings.chatFontSizePx}
                />
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {error ? <div className='text-destructive border-t px-3 py-2 text-xs'>{error}</div> : null}

        {attachedImages.length ? (
          <div className='flex flex-wrap gap-2 border-t px-3 py-2'>
            {attachedImages.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt='' className='h-14 w-14 rounded-md border object-cover' />
            ))}
            <Button type='button' size='sm' variant='ghost' onClick={() => setAttachedImages([])}>
              Clear images
            </Button>
          </div>
        ) : null}

        <footer className='border-t p-2 md:p-3'>
          <div className='mx-auto flex max-w-3xl gap-2'>
            <input
              ref={fileRef}
              type='file'
              accept='image/*'
              capture='environment'
              multiple
              className='hidden'
              onChange={(e) => onPickImages(e.target.files)}
            />
            <Button
              type='button'
              size='icon'
              variant='outline'
              onClick={() => fileRef.current?.click()}
              aria-label='Attach image'
            >
              <Icons.media className='h-4 w-4' />
            </Button>
            <Button
              type='button'
              size='icon'
              variant={listening ? 'default' : 'outline'}
              onClick={toggleMic}
              aria-label='Voice input'
            >
              <Icons.mic className='h-4 w-4' />
            </Button>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder='Message…'
              className='min-h-[44px] max-h-40 flex-1 resize-y'
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
            />
            {isGenerating ? (
              <Button type='button' variant='destructive' onClick={stopGeneration}>
                <Icons.stop className='mr-1 h-4 w-4' />
                Stop
              </Button>
            ) : (
              <Button type='button' onClick={() => void sendMessage()}>
                <Icons.send className='mr-1 h-4 w-4' />
                Send
              </Button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
