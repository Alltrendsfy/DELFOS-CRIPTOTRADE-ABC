
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

/**
 * GET /api/execution/orders
 * Get all orders for authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');

    const orders = await prisma.order.findMany({
      where: {
        userId: session.user.id,
        ...(status && status !== 'all' ? { status } : {}),
      },
      include: {
        position: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });

    return NextResponse.json({
      success: true,
      orders,
    });

  } catch (error: any) {
    console.error('❌ Error fetching orders:', error);
    return NextResponse.json({
      error: 'Failed to fetch orders',
      details: error.message,
    }, { status: 500 });
  }
}
