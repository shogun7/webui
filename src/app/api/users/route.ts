import { usermgt } from '@/modules/usermgt';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  return usermgt.list(request);
}

export async function POST(request: NextRequest) {
  return usermgt.create(request);
}
