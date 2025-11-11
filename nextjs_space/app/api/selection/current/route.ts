
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * GET /api/selection/current
 * Get the current/latest active asset selection
 */
export async function GET(request: NextRequest) {
  try {
    // Find the most recent active selection
    const selection = await prisma.assetSelection.findFirst({
      where: {
        status: 'ACTIVE',
      },
      include: {
        clusterMembers: {
          orderBy: [
            { clusterId: 'asc' },
            { rank: 'asc' },
          ],
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
    });

    if (!selection) {
      return NextResponse.json({
        success: true,
        selection: null,
        message: 'No active selection found',
      });
    }

    // Group by clusters
    const clusterMap = new Map<number, any[]>();
    selection.clusterMembers.forEach((member: any) => {
      if (!clusterMap.has(member.clusterId)) {
        clusterMap.set(member.clusterId, []);
      }
      clusterMap.get(member.clusterId)?.push(member);
    });

    const clusters = Array.from(clusterMap.entries()).map(([id, members]) => ({
      id,
      members,
    }));

    return NextResponse.json({
      success: true,
      selection: {
        ...selection,
        clusters,
      },
    });

  } catch (error: any) {
    console.error('❌ Error fetching current selection:', error);
    return NextResponse.json({
      error: 'Failed to fetch current selection',
      details: error.message,
    }, { status: 500 });
  }
}
