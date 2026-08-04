import { isSessionResult, requireSession } from '@/lib/auth/require-session';
import { deleteProduct, getProductById, updateProduct } from '@/lib/db/products';
import { parseJsonBody, productMutationSchema } from '@/lib/security/validate';
import { NextRequest, NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

function parseId(id: string) {
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireSession(request);
  if (!isSessionResult(auth)) return auth;

  const { id } = await params;
  const productId = parseId(id);
  if (!productId) {
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

  const data = await getProductById(productId);
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireSession(request);
  if (!isSessionResult(auth)) return auth;

  const { id } = await params;
  const productId = parseId(id);
  if (!productId) {
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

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

  const data = await updateProduct(productId, {
    ...parsed.data,
    photo_url: parsed.data.photo_url || undefined
  });
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireSession(request);
  if (!isSessionResult(auth)) return auth;

  const { id } = await params;
  const productId = parseId(id);
  if (!productId) {
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

  const data = await deleteProduct(productId);
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}
