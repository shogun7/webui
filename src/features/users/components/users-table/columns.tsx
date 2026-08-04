'use client';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { Icons } from '@/components/icons';
import type { User } from '../../api/types';
import { Column, ColumnDef } from '@tanstack/react-table';
import { CellAction } from './cell-action';
import { ROLE_OPTIONS, STATUS_OPTIONS } from './options';
import { normalizeAccessType } from '@/lib/access-types';

function accessBadgeVariant(role: string): 'default' | 'secondary' | 'outline' {
  const a = normalizeAccessType(role);
  if (a === 'superadmin') return 'default';
  if (a === 'admin') return 'secondary';
  return 'outline';
}

function accessLabel(role: string): string {
  const a = normalizeAccessType(role);
  if (a === 'superadmin') return 'Superadmin';
  if (a === 'admin') return 'Admin';
  return 'User';
}

export const columns: ColumnDef<User>[] = [
  {
    id: 'name',
    accessorFn: (row) => `${row.username} ${row.first_name} ${row.last_name} ${row.email}`,
    size: 360,
    minSize: 280,
    maxSize: 560,
    header: ({ column }: { column: Column<User, unknown> }) => (
      <DataTableColumnHeader column={column} title='User' />
    ),
    cell: ({ row }) => (
      <div className='flex w-full min-w-0 flex-col gap-0.5 py-0.5 pr-4'>
        <span className='truncate font-medium'>{row.original.username || '—'}</span>
        <span className='text-muted-foreground truncate text-xs'>
          {[row.original.first_name, row.original.last_name].filter(Boolean).join(' ') || '—'}
        </span>
        <span className='text-muted-foreground truncate text-xs'>{row.original.email}</span>
      </div>
    ),
    meta: {
      label: 'User',
      placeholder: 'Search users...',
      variant: 'text' as const,
      icon: Icons.text
    },
    enableColumnFilter: true
  },
  {
    id: 'role',
    accessorKey: 'role',
    size: 130,
    minSize: 110,
    maxSize: 160,
    enableSorting: true,
    header: ({ column }: { column: Column<User, unknown> }) => (
      <DataTableColumnHeader column={column} title='Access type' />
    ),
    cell: ({ cell }) => {
      const role = cell.getValue<string>();
      return (
        <div className='flex items-center'>
          <Badge variant={accessBadgeVariant(role)} className='font-medium capitalize'>
            {accessLabel(role)}
          </Badge>
        </div>
      );
    },
    enableColumnFilter: true,
    meta: {
      label: 'Access type',
      variant: 'multiSelect' as const,
      options: ROLE_OPTIONS
    }
  },
  {
    id: 'status',
    accessorKey: 'status',
    size: 120,
    minSize: 100,
    maxSize: 140,
    header: ({ column }: { column: Column<User, unknown> }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
    cell: ({ cell }) => {
      const status = cell.getValue<string>();
      const variant =
        status === 'Active' ? 'default' : status === 'Suspended' ? 'destructive' : 'outline';
      return (
        <div className='flex items-center'>
          <Badge variant={variant} className='font-medium'>
            {status === 'Active' ? (
              <span className='mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400' />
            ) : status === 'Suspended' ? (
              <span className='mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-400' />
            ) : null}
            {status}
          </Badge>
        </div>
      );
    },
    enableColumnFilter: true,
    meta: {
      label: 'Status',
      variant: 'multiSelect' as const,
      options: STATUS_OPTIONS
    }
  },
  {
    id: 'last_login_at',
    accessorKey: 'last_login_at',
    size: 130,
    minSize: 110,
    maxSize: 160,
    header: ({ column }: { column: Column<User, unknown> }) => (
      <DataTableColumnHeader column={column} title='Last login' />
    ),
    cell: ({ cell }) => {
      const v = cell.getValue<string | null>();
      if (!v) {
        return <span className='text-muted-foreground text-sm whitespace-nowrap'>Never</span>;
      }
      try {
        const d = new Date(v);
        return (
          <time
            dateTime={d.toISOString()}
            className='text-muted-foreground text-sm whitespace-nowrap tabular-nums'
            title={d.toLocaleString()}
          >
            {d.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </time>
        );
      } catch {
        return <span className='text-muted-foreground text-sm'>{v}</span>;
      }
    }
  },
  {
    id: 'actions',
    size: 48,
    minSize: 48,
    maxSize: 56,
    enableHiding: false,
    enableSorting: false,
    enableResizing: false,
    header: () => <span className='sr-only'>Actions</span>,
    cell: ({ row }) => (
      <div className='flex w-full items-center justify-end'>
        <CellAction data={row.original} />
      </div>
    )
  }
];
