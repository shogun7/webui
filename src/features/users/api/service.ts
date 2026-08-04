// User service — D1 on server, /api routes in the browser

import { apiClient } from '@/lib/api-client';
import type { AccessTypesResponse, UserFilters, UserMutationPayload, UsersResponse } from './types';

function toQuery(filters: UserFilters): string {
  const params = new URLSearchParams();
  if (filters.page != null) params.set('page', String(filters.page));
  if (filters.limit != null) params.set('limit', String(filters.limit));
  if (filters.roles) params.set('roles', filters.roles);
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  if (filters.sort) params.set('sort', filters.sort);
  const q = params.toString();
  return q ? `?${q}` : '';
}

export async function getUsers(filters: UserFilters): Promise<UsersResponse> {
  if (typeof window === 'undefined') {
    const { listUsers } = await import('@/lib/db/users');
    return listUsers(filters);
  }
  return apiClient<UsersResponse>(`/users${toQuery(filters)}`);
}

export async function createUser(data: UserMutationPayload) {
  return apiClient('/users', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function updateUser(id: number, data: UserMutationPayload) {
  return apiClient(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

export async function deleteUser(id: number) {
  return apiClient(`/users/${id}`, {
    method: 'DELETE'
  });
}

export async function suspendUser(id: number, suspended: boolean) {
  return apiClient(`/users/${id}/suspend`, {
    method: 'PATCH',
    body: JSON.stringify({ suspended })
  });
}

export async function getAccessTypes(): Promise<AccessTypesResponse> {
  return apiClient<AccessTypesResponse>('/users/meta/access-types');
}
