import { dbAll, dbGet, dbRun } from './client';
import type { Product, ProductMutationPayload } from './types';

const PRODUCT_COLUMNS = 'id, name, description, price, category, photo_url, created_at, updated_at';

const SORTABLE = new Set([
  'id',
  'name',
  'description',
  'price',
  'category',
  'created_at',
  'updated_at'
]);

function nowIso() {
  return new Date().toISOString();
}

function parseList(value?: string | string[]): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return String(value)
    .split(/[.,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseSort(sort?: string): { column: string; dir: 'ASC' | 'DESC' } | null {
  if (!sort) return null;
  try {
    const items = JSON.parse(sort) as { id: string; desc: boolean }[];
    if (!items?.length) return null;
    const { id, desc } = items[0];
    if (!SORTABLE.has(id)) return null;
    return { column: id, dir: desc ? 'DESC' : 'ASC' };
  } catch {
    return null;
  }
}

function mapProduct(row: Product): Product {
  return {
    ...row,
    price: Number(row.price)
  };
}

export async function listProducts(opts: {
  page?: number;
  limit?: number;
  categories?: string | string[];
  search?: string;
  sort?: string;
}) {
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.max(1, Math.min(100, opts.limit ?? 10));
  const offset = (page - 1) * limit;
  const categories = parseList(opts.categories);
  const search = opts.search?.trim();

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (categories.length) {
    where.push(`category IN (${categories.map(() => '?').join(', ')})`);
    params.push(...categories);
  }

  if (search) {
    where.push(`(name LIKE ? OR description LIKE ? OR category LIKE ?)`);
    const q = `%${search}%`;
    params.push(q, q, q);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sort = parseSort(opts.sort);
  const orderSql = sort ? `ORDER BY ${sort.column} ${sort.dir}` : 'ORDER BY id DESC';

  const countRow = await dbGet<{ n: number }>(
    `SELECT COUNT(*) as n FROM products ${whereSql}`,
    params
  );
  const total = Number(countRow?.n ?? 0);

  const rows = await dbAll<Product>(
    `SELECT ${PRODUCT_COLUMNS} FROM products ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    success: true as const,
    time: nowIso(),
    message: 'Products fetched from Cloudflare D1',
    total_products: total,
    offset,
    limit,
    products: rows.map(mapProduct)
  };
}

export async function getProductById(id: number) {
  const product = await dbGet<Product>(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [
    id
  ]);

  if (!product) {
    return { success: false as const, message: `Product with ID ${id} not found` };
  }

  return {
    success: true as const,
    time: nowIso(),
    message: `Product with ID ${id} found`,
    product: mapProduct(product)
  };
}

export async function createProduct(data: ProductMutationPayload) {
  const ts = nowIso();
  const photo =
    data.photo_url ||
    `https://api.slingacademy.com/public/sample-products/${Date.now() % 1000}.png`;

  const result = await dbRun(
    `INSERT INTO products (name, description, price, category, photo_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.name, data.description, data.price, data.category, photo, ts, ts]
  );

  const product = await dbGet<Product>(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [
    result.lastInsertRowid
  ]);

  return {
    success: true as const,
    message: 'Product created successfully',
    product: product ? mapProduct(product) : null
  };
}

export async function updateProduct(id: number, data: ProductMutationPayload) {
  const existing = await dbGet<{ id: number }>(`SELECT id FROM products WHERE id = ?`, [id]);
  if (!existing) {
    return { success: false as const, message: `Product with ID ${id} not found` };
  }

  const ts = nowIso();
  await dbRun(
    `UPDATE products
     SET name = ?, description = ?, price = ?, category = ?, updated_at = ?
     WHERE id = ?`,
    [data.name, data.description, data.price, data.category, ts, id]
  );

  if (data.photo_url) {
    await dbRun(`UPDATE products SET photo_url = ? WHERE id = ?`, [data.photo_url, id]);
  }

  const product = await dbGet<Product>(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [
    id
  ]);

  return {
    success: true as const,
    message: 'Product updated successfully',
    product: product ? mapProduct(product) : null
  };
}

export async function deleteProduct(id: number) {
  const result = await dbRun(`DELETE FROM products WHERE id = ?`, [id]);
  if (!result.changes) {
    return { success: false as const, message: `Product with ID ${id} not found` };
  }
  return { success: true as const, message: 'Product deleted successfully' };
}
