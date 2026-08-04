'use client';

import * as Sentry from '@sentry/browser';
import { useState } from 'react';

/**
 * Manual Sentry verification page.
 * Triggers the classic client error: myUndefinedFunction()
 */
export default function SentryTestPage() {
  const [last, setLast] = useState<string>('');

  const fireUndefined = () => {
    try {
      // Classic Sentry docs test — ReferenceError
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, no-undef
      (globalThis as any).myUndefinedFunction();
    } catch (err) {
      Sentry.captureException(err);
      void Sentry.flush(2000);
      setLast(err instanceof Error ? err.message : String(err));
      throw err; // also surfaces in console / error overlay in dev
    }
  };

  const fireCaptured = () => {
    const err = new Error('Sentry captured test error (myUndefinedFunction equivalent)');
    Sentry.captureException(err);
    void Sentry.flush(2000);
    setLast(err.message);
  };

  return (
    <div className='mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-8'>
      <h1 className='text-2xl font-semibold'>Sentry test</h1>
      <p className='text-muted-foreground text-sm'>
        Project <code>va1io / javascript-nextjs</code>. Use these buttons or the browser console:
      </p>
      <pre className='bg-muted rounded-md p-3 text-sm'>myUndefinedFunction();</pre>
      <button
        type='button'
        className='bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium'
        onClick={fireCaptured}
      >
        Capture test exception
      </button>
      <button
        type='button'
        className='border-input rounded-md border px-4 py-2 text-sm font-medium'
        onClick={fireUndefined}
      >
        Call myUndefinedFunction()
      </button>
      {last ? (
        <p className='text-sm'>
          Last: <code>{last}</code> — check{' '}
          <a
            className='underline'
            href='https://va1io.sentry.io/issues/?project=javascript-nextjs'
            target='_blank'
            rel='noreferrer'
          >
            Sentry Issues
          </a>
        </p>
      ) : null}
    </div>
  );
}
