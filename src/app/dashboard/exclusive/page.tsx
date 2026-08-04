import PageContainer from '@/components/layout/page-container';

export const metadata = { title: 'Dashboard: Exclusive' };

export default function Page() {
  return (
    <PageContainer pageTitle='Exclusive' pageDescription='Plan-gated content'>
      <p className='text-muted-foreground text-sm'>
        Plan gating requires Clerk Billing. This deployment uses Cloudflare D1 session auth only.
      </p>
    </PageContainer>
  );
}
