export type {
  ManagedUser as User,
  UserCreateInput,
  UserUpdateInput,
  AccessTypesMeta as AccessTypesResponse
} from '@/modules/usermgt';

/** Form/API payload used by create & update mutations */
export type UserMutationPayload = {
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  password?: string;
};

export type UserFilters = {
  page?: number;
  limit?: number;
  roles?: string;
  status?: string;
  search?: string;
  sort?: string;
};

export type UsersResponse = {
  success: boolean;
  time: string;
  message: string;
  total_users: number;
  offset: number;
  limit: number;
  users: import('@/modules/usermgt').ManagedUser[];
};
