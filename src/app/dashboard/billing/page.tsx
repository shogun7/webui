import PageContainer from '@/components/layout/page-container';

export const metadata = { title: 'Dashboard: Billing' };

export default function Page() {
  return (
    <PageContainer pageTitle='Billing' pageDescription='Organization billing'>
      <p className='text-muted-foreground text-sm'>
        Billing requires Clerk Organizations. This deployment uses Cloudflare D1 session auth only.
      </p>
    </PageContainer>
  );
}
