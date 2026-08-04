import { dbGet, localDbPath } from '@/lib/db/client';
import { NextResponse } from 'next/server';

/** Lightweight health check — no secrets, no row dumps. */
export async function GET() {
  try {
    await dbGet('SELECT 1 as ok');
    const users = await dbGet<{ n: number }>('SELECT COUNT(*) as n FROM users');
    const products = await dbGet<{ n: number }>('SELECT COUNT(*) as n FROM products');
    return NextResponse.json({
      ok: true,
      service: 'webui',
      counts: {
        users: Number(users?.n ?? 0),
        products: Number(products?.n ?? 0)
      },
      // local path only when not on Workers
      localPath:
        process.env.NEXTJS_ENV === 'development' || process.env.NODE_ENV === 'development'
          ? localDbPath()
          : undefined
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'db_unavailable'
      },
      { status: 500 }
    );
  }
}
