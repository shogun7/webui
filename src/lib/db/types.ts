export type Product = {
  id: number;
  photo_url: string;
  name: string;
  description: string;
  created_at: string;
  price: number;
  category: string;
  updated_at: string;
};

export type { ManagedUser as User, UserCreateInput, UserUpdateInput } from '@/modules/usermgt';
export type UserMutationPayload = import('@/modules/usermgt').UserCreateInput & {
  password?: string;
  status?: string;
  phone?: string;
};
export type UserRow = import('@/modules/usermgt').ManagedUser & {
  password_hash: string | null;
};

export type ProductMutationPayload = {
  name: string;
  category: string;
  price: number;
  description: string;
  photo_url?: string;
};
