import PageContainer from '@/components/layout/page-container';

export const metadata = { title: 'Dashboard: Team' };

export default function Page() {
  return (
    <PageContainer pageTitle='Team' pageDescription='Team management'>
      <p className='text-muted-foreground text-sm'>
        Team management requires Clerk Organizations. This deployment uses Cloudflare D1 session
        auth only.
      </p>
    </PageContainer>
  );
}
