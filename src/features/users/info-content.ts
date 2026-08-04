import type { InfobarContent } from '@/components/ui/infobar';

export const usersInfoContent: InfobarContent = {
  title: 'User management',
  sections: [
    {
      title: 'Access hierarchy',
      description:
        'Access types: user < admin < superadmin. Admins can manage users and other admins; only superadmins can assign superadmin or manage superadmin accounts.',
      links: []
    },
    {
      title: 'CRUD actions',
      description:
        'Add User (table toolbar) creates accounts with username, password, and access type. Edit details, suspend/unsuspend (blocks login), or delete. You cannot delete or suspend yourself, and you cannot change your own access type or status.',
      links: []
    },
    {
      title: 'Data & infrastructure',
      description:
        'Stored in Cloudflare D1 (table users). API lives in the exportable usermgt module. List uses React Query prefetch + nuqs URL filters for search, access type, and status.',
      links: []
    }
  ]
};
