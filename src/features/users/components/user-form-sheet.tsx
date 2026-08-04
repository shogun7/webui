'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { useAppAuth } from '@/hooks/use-app-auth';
import {
  assignableAccessTypes,
  canManageUsers,
  normalizeAccessType,
  type AccessType
} from '@/lib/access-types';
import { getQueryClient } from '@/lib/query-client';
import { cn } from '@/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import * as z from 'zod';
import { createUser, updateUser } from '../api/service';
import { userKeys } from '../api/queries';
import { getAccessTypes } from '../api/service';
import type { User, UserMutationPayload } from '../api/types';
import { userSchema, type UserFormValues } from '../schemas/user';
import { ROLE_OPTIONS, STATUS_OPTIONS } from './users-table/options';

interface UserFormSheetProps {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormSheet({ user, open, onOpenChange }: UserFormSheetProps) {
  const isEdit = !!user;
  const { user: currentUser } = useAppAuth();

  const accessQuery = useQuery({
    queryKey: [...userKeys.all, 'access-types'] as const,
    queryFn: getAccessTypes,
    enabled: open,
    staleTime: 60_000
  });

  const assignable = useMemo(() => {
    if (accessQuery.data?.assignable?.length) {
      return accessQuery.data.assignable.map((value) => ({
        value,
        label:
          value === 'superadmin' ? 'Superadmin' : value.charAt(0).toUpperCase() + value.slice(1)
      }));
    }
    if (currentUser) {
      return assignableAccessTypes(currentUser.role).map((value) => ({
        value,
        label:
          value === 'superadmin' ? 'Superadmin' : value.charAt(0).toUpperCase() + value.slice(1)
      }));
    }
    return ROLE_OPTIONS;
  }, [accessQuery.data, currentUser]);

  const form = useAppForm({
    defaultValues: {
      username: user?.username ?? '',
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role:
        (user
          ? normalizeAccessType(user.role)
          : (assignable[0]?.value as AccessType | undefined)) || ('user' as AccessType),
      status: ((user?.status === 'Inactive' ? 'Suspended' : user?.status) ||
        'Active') as UserFormValues['status'],
      password: ''
    } satisfies UserFormValues,
    validators: {
      onSubmit: userSchema as never
    },
    onSubmit: async ({ value }) => {
      const payload: UserMutationPayload = {
        username: value.username.trim().toLowerCase(),
        first_name: value.first_name.trim(),
        last_name: value.last_name.trim(),
        email: value.email.trim().toLowerCase(),
        phone: value.phone || '',
        role: normalizeAccessType(value.role),
        status: value.status,
        password: value.password?.trim() || undefined
      };

      if (!isEdit && !payload.password) {
        toast.error('Password is required for new users');
        return;
      }

      if (isEdit) {
        await updateMutation.mutateAsync({ id: user.id, values: payload });
      } else {
        await createMutation.mutateAsync({
          ...payload,
          password: payload.password as string
        });
      }
    }
  });

  const createMutation = useMutation({
    mutationFn: (data: UserMutationPayload) => createUser(data),
    onSuccess: () => {
      getQueryClient().invalidateQueries({ queryKey: userKeys.all });
      toast.success('User created successfully');
      onOpenChange(false);
      form.reset();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create user')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: UserMutationPayload }) =>
      updateUser(id, values),
    onSuccess: () => {
      getQueryClient().invalidateQueries({ queryKey: userKeys.all });
      toast.success('User updated successfully');
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to update user')
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      username: user?.username ?? '',
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role:
        (user
          ? normalizeAccessType(user.role)
          : (assignable.find((o) => o.value === 'user')?.value as AccessType | undefined) ||
            (assignable[0]?.value as AccessType | undefined)) || ('user' as AccessType),
      status: ((user?.status === 'Inactive' ? 'Suspended' : user?.status) ||
        'Active') as UserFormValues['status'],
      password: ''
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id, assignable.map((a) => a.value).join(',')]);

  const { FormTextField, FormSelectField } = useFormFields<UserFormValues>();
  const isPending = createMutation.isPending || updateMutation.isPending;
  const isSelf = currentUser?.id === user?.id;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{isEdit ? 'Edit user' : 'Add user'}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? 'Update account details. Leave password blank to keep the current one.'
              : 'Create a system account with access type (user / admin / superadmin) and credentials.'}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form.AppForm>
            <form.Form id='user-form-sheet' className='space-y-4 p-4'>
              <FormTextField
                name='username'
                label='Username'
                required
                placeholder='jdoe'
                validators={{
                  onBlur: z
                    .string()
                    .min(2)
                    .regex(/^[a-zA-Z0-9._-]+$/)
                }}
              />

              <div className='grid grid-cols-2 gap-4'>
                <FormTextField name='first_name' label='First name' required placeholder='John' />
                <FormTextField name='last_name' label='Last name' required placeholder='Doe' />
              </div>

              <FormTextField
                name='email'
                label='Email'
                required
                type='email'
                placeholder='john@example.com'
              />

              <FormTextField name='phone' label='Phone' type='tel' placeholder='Optional' />

              <FormTextField
                name='password'
                label={isEdit ? 'New password' : 'Password'}
                type='password'
                required={!isEdit}
                placeholder={isEdit ? 'Leave blank to keep' : 'Min 8 chars, mixed case + number'}
              />

              <FormSelectField
                name='role'
                label={isSelf ? 'Access type (locked for self)' : 'Access type'}
                required
                options={assignable}
                placeholder='Select access type'
                disabled={isSelf}
                description='Controls what this account can manage in the system.'
              />

              <FormSelectField
                name='status'
                label={isSelf ? 'Status (locked for self)' : 'Status'}
                required
                options={STATUS_OPTIONS}
                placeholder='Select status'
                disabled={isSelf}
              />

              {isSelf ? (
                <p className='text-muted-foreground text-xs'>
                  You can update your own profile and password, but not your access type or status.
                </p>
              ) : null}
            </form.Form>
          </form.AppForm>
        </div>

        <SheetFooter className='gap-2 sm:flex-row sm:justify-end'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type='submit' form='user-form-sheet' disabled={isPending}>
            {isPending ? (
              <Spinner data-icon='inline-start' />
            ) : (
              <Icons.check data-icon='inline-start' />
            )}
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type TriggerProps = {
  className?: string;
  size?: React.ComponentProps<typeof Button>['size'];
  variant?: React.ComponentProps<typeof Button>['variant'];
  label?: string;
};

/** Primary “Add User” control — always visible for staff; never hidden while auth loads. */
export function UserFormSheetTrigger({
  className,
  size = 'default',
  variant = 'default',
  label = 'Add User'
}: TriggerProps) {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAppAuth();

  // Hide only after we know the session is a pure end-user (not staff)
  const isKnownNonStaff = !loading && user != null && !canManageUsers(user.role);
  if (isKnownNonStaff) return null;

  return (
    <>
      <Button
        type='button'
        size={size}
        variant={variant}
        className={cn(className)}
        onClick={() => setOpen(true)}
        disabled={loading && !user}
        aria-label={label}
      >
        <Icons.add className='mr-2 h-4 w-4' />
        {label}
      </Button>
      <UserFormSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
