import PageContainer from '@/components/layout/page-container';
import UserListingPage from '@/features/users/components/user-listing';
import { searchParamsCache } from '@/lib/searchparams';
import type { SearchParams } from 'nuqs/server';
import { usersInfoContent } from '@/features/users/info-content';

export const metadata = {
  title: 'Dashboard: User Management'
};

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function UsersPage(props: PageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='User Management'
      pageDescription='Create, edit, suspend, and delete system accounts. Access types: user, admin, superadmin.'
      infoContent={usersInfoContent}
    >
      <UserListingPage />
    </PageContainer>
  );
}
