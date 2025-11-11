
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

/**
 * GET /api/execution/risk-config
 * Get risk configuration for authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let riskConfig = await prisma.riskConfig.findUnique({
      where: { userId: session.user.id },
    });

    // Create default config if doesn't exist
    if (!riskConfig) {
      riskConfig = await prisma.riskConfig.create({
        data: {
          userId: session.user.id,
          stopLossPercent: 3.0,
          takeProfitPercent: 6.0,
          maxPositionSize: 0.05,
          maxExposure: 0.30,
          riskPerTrade: 0.02,
        },
      });
    }

    return NextResponse.json({
      success: true,
      riskConfig,
    });

  } catch (error: any) {
    console.error('❌ Error fetching risk config:', error);
    return NextResponse.json({
      error: 'Failed to fetch risk configuration',
      details: error.message,
    }, { status: 500 });
  }
}

/**
 * PATCH /api/execution/risk-config
 * Update risk configuration
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { stopLossPercent, takeProfitPercent, maxPositionSize, maxExposure, riskPerTrade } = body;

    // Validate inputs
    if (stopLossPercent !== undefined && (stopLossPercent < 0 || stopLossPercent > 100)) {
      return NextResponse.json({ error: 'Invalid stop loss percentage' }, { status: 400 });
    }

    if (takeProfitPercent !== undefined && (takeProfitPercent < 0 || takeProfitPercent > 1000)) {
      return NextResponse.json({ error: 'Invalid take profit percentage' }, { status: 400 });
    }

    if (maxPositionSize !== undefined && (maxPositionSize < 0 || maxPositionSize > 1)) {
      return NextResponse.json({ error: 'Invalid max position size' }, { status: 400 });
    }

    if (maxExposure !== undefined && (maxExposure < 0 || maxExposure > 1)) {
      return NextResponse.json({ error: 'Invalid max exposure' }, { status: 400 });
    }

    if (riskPerTrade !== undefined && (riskPerTrade < 0 || riskPerTrade > 1)) {
      return NextResponse.json({ error: 'Invalid risk per trade' }, { status: 400 });
    }

    // Upsert risk config
    const riskConfig = await prisma.riskConfig.upsert({
      where: { userId: session.user.id },
      update: {
        ...(stopLossPercent !== undefined && { stopLossPercent }),
        ...(takeProfitPercent !== undefined && { takeProfitPercent }),
        ...(maxPositionSize !== undefined && { maxPositionSize }),
        ...(maxExposure !== undefined && { maxExposure }),
        ...(riskPerTrade !== undefined && { riskPerTrade }),
      },
      create: {
        userId: session.user.id,
        stopLossPercent: stopLossPercent || 3.0,
        takeProfitPercent: takeProfitPercent || 6.0,
        maxPositionSize: maxPositionSize || 0.05,
        maxExposure: maxExposure || 0.30,
        riskPerTrade: riskPerTrade || 0.02,
      },
    });

    return NextResponse.json({
      success: true,
      riskConfig,
      message: 'Risk configuration updated successfully',
    });

  } catch (error: any) {
    console.error('❌ Error updating risk config:', error);
    return NextResponse.json({
      error: 'Failed to update risk configuration',
      details: error.message,
    }, { status: 500 });
  }
}
