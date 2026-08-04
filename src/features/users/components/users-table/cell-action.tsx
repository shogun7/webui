'use client';

import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/icons';
import { useAppAuth } from '@/hooks/use-app-auth';
import { canDeleteUser, canManageTargetUser } from '@/lib/access-types';
import { getQueryClient } from '@/lib/query-client';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { userKeys } from '../../api/queries';
import { deleteUser, suspendUser } from '../../api/service';
import type { User } from '../../api/types';
import { UserFormSheet } from '../user-form-sheet';

interface CellActionProps {
  data: User;
}

export function CellAction({ data }: CellActionProps) {
  const { user: currentUser } = useAppAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const actor = currentUser ? { id: currentUser.id, role: currentUser.role } : null;

  const canManage = actor ? canManageTargetUser(actor, data) : false;
  const canDelete = actor ? canDeleteUser(actor, data) : false;
  const isSelf = actor?.id === data.id;
  const isActive = data.status === 'Active';

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => {
      getQueryClient().invalidateQueries({ queryKey: userKeys.all });
      toast.success('User deleted');
      setDeleteOpen(false);
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to delete user')
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, suspended }: { id: number; suspended: boolean }) =>
      suspendUser(id, suspended),
    onSuccess: (_data, vars) => {
      getQueryClient().invalidateQueries({ queryKey: userKeys.all });
      toast.success(vars.suspended ? 'User suspended' : 'Suspension removed');
    },
    onError: (err: Error) => toast.error(err.message || 'Action failed')
  });

  return (
    <>
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(data.id)}
        loading={deleteMutation.isPending}
      />
      <UserFormSheet user={data} open={editOpen} onOpenChange={setEditOpen} />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='ghost' className='h-8 w-8 p-0' />}>
          <span className='sr-only'>Open menu</span>
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setEditOpen(true)} disabled={!canManage && !isSelf}>
            <Icons.edit className='mr-2 h-4 w-4' /> Edit
          </DropdownMenuItem>
          {canManage ? (
            <>
              <DropdownMenuSeparator />
              {isActive ? (
                <DropdownMenuItem
                  onClick={() => suspendMutation.mutate({ id: data.id, suspended: true })}
                  disabled={suspendMutation.isPending}
                >
                  <Icons.lock className='mr-2 h-4 w-4' /> Suspend
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() => suspendMutation.mutate({ id: data.id, suspended: false })}
                  disabled={suspendMutation.isPending}
                >
                  <Icons.check className='mr-2 h-4 w-4' /> Unsuspend
                </DropdownMenuItem>
              )}
            </>
          ) : null}
          {canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className='text-destructive focus:text-destructive'
                onClick={() => setDeleteOpen(true)}
              >
                <Icons.trash className='mr-2 h-4 w-4' /> Delete permanently
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
