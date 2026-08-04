// Product service — D1 on server, /api routes in the browser

import { apiClient } from '@/lib/api-client';
import type {
  ProductFilters,
  ProductsResponse,
  ProductByIdResponse,
  ProductMutationPayload
} from './types';

function toQuery(filters: ProductFilters): string {
  const params = new URLSearchParams();
  if (filters.page != null) params.set('page', String(filters.page));
  if (filters.limit != null) params.set('limit', String(filters.limit));
  if (filters.categories) params.set('categories', filters.categories);
  if (filters.search) params.set('search', filters.search);
  if (filters.sort) params.set('sort', filters.sort);
  const q = params.toString();
  return q ? `?${q}` : '';
}

export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  if (typeof window === 'undefined') {
    const { listProducts } = await import('@/lib/db/products');
    return listProducts(filters);
  }
  return apiClient<ProductsResponse>(`/products${toQuery(filters)}`);
}

export async function getProductById(id: number): Promise<ProductByIdResponse> {
  if (typeof window === 'undefined') {
    const { getProductById: getById } = await import('@/lib/db/products');
    const data = await getById(id);
    if (!data.success) {
      throw new Error(data.message);
    }
    return data as ProductByIdResponse;
  }
  return apiClient<ProductByIdResponse>(`/products/${id}`);
}

export async function createProduct(data: ProductMutationPayload) {
  if (typeof window === 'undefined') {
    const { createProduct: create } = await import('@/lib/db/products');
    return create(data);
  }
  return apiClient('/products', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function updateProduct(id: number, data: ProductMutationPayload) {
  if (typeof window === 'undefined') {
    const { updateProduct: update } = await import('@/lib/db/products');
    return update(id, data);
  }
  return apiClient(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

export async function deleteProduct(id: number) {
  if (typeof window === 'undefined') {
    const { deleteProduct: remove } = await import('@/lib/db/products');
    return remove(id);
  }
  return apiClient(`/products/${id}`, {
    method: 'DELETE'
  });
}
