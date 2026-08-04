import { isSessionResult, requireSession } from '@/lib/auth/require-session';
import { createProduct, listProducts } from '@/lib/db/products';
import { parseJsonBody, productMutationSchema } from '@/lib/security/validate';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const auth = await requireSession(request);
  if (!isSessionResult(auth)) return auth;

  const { searchParams } = request.nextUrl;
  const data = await listProducts({
    page: Number(searchParams.get('page') ?? 1),
    limit: Number(searchParams.get('limit') ?? 10),
    categories: searchParams.get('categories') ?? undefined,
    search: searchParams.get('search') ?? undefined,
    sort: searchParams.get('sort') ?? undefined
  });

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const auth = await requireSession(request);
  if (!isSessionResult(auth)) return auth;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = parseJsonBody(productMutationSchema, raw);
  if (!parsed.ok) {
    return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
  }

  const payload = {
    ...parsed.data,
    photo_url: parsed.data.photo_url || undefined
  };
  const data = await createProduct(payload);
  return NextResponse.json(data, { status: 201 });
}
