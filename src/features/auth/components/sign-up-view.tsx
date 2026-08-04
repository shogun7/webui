import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Metadata } from 'next';
import Link from 'next/link';
import { InteractiveGridPattern } from './interactive-grid';

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Account registration'
};

export default function SignUpViewPage() {
  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      <Link
        href='/auth/sign-in'
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          'absolute top-4 right-4 md:top-8 md:right-8'
        )}
      >
        Sign in
      </Link>
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r'>
        <div className='absolute inset-0 bg-sidebar' />
        <InteractiveGridPattern
          className={cn(
            'mask-[radial-gradient(400px_circle_at_center,white,transparent)]',
            'inset-x-0 inset-y-[0%] h-full skew-y-12'
          )}
        />
      </div>
      <div className='mx-auto flex w-full max-w-md flex-col space-y-4 p-8 text-center'>
        <h1 className='text-2xl font-semibold'>Registration closed</h1>
        <p className='text-muted-foreground text-sm'>
          New accounts are provisioned by an administrator. Contact your admin or sign in with an
          existing system account.
        </p>
        <Link href='/auth/sign-in' className={cn(buttonVariants(), 'w-full')}>
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
