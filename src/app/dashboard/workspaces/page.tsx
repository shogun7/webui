import PageContainer from '@/components/layout/page-container';

export const metadata = { title: 'Dashboard: Workspaces' };

export default function Page() {
  return (
    <PageContainer pageTitle='Workspaces' pageDescription='Organization workspaces'>
      <p className='text-muted-foreground text-sm'>
        Workspaces require Clerk Organizations. This deployment uses Cloudflare D1 session auth
        only.
      </p>
    </PageContainer>
  );
}
