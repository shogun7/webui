import { usermgt } from '@/modules/usermgt';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  return usermgt.accessTypes(request);
}
