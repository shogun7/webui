import { usermgt } from '@/modules/usermgt';
import { NextRequest } from 'next/server';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return usermgt.get(request, id);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return usermgt.update(request, id);
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return usermgt.remove(request, id);
}
