import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getKitchenSession } from '@/lib/auth';
import { DateParamSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getKitchenSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    let hasUnexpectedQueryParam = false;
    searchParams.forEach((_value, key) => {
      if (key !== 'date') hasUnexpectedQueryParam = true;
    });
    if (hasUnexpectedQueryParam || searchParams.getAll('date').length > 1) {
      return NextResponse.json(
        { success: false, error: 'Parámetros de consulta inválidos.' },
        { status: 400 }
      );
    }
    const rawDate = searchParams.get('date');

    const parseResult = DateParamSchema.safeParse(rawDate ?? undefined);
    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Formato de fecha inválido. Use YYYY-MM-DD.' },
        { status: 400 }
      );
    }

    const dateParam = parseResult.data;

    let startOfDay: Date;
    let endOfDay: Date;

    if (dateParam) {
      const [year, month, day] = dateParam.split('-').map(Number);
      startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
      endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
    } else {
      const now = new Date();
      startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    }

    // Get all orders for the specified date via Prisma parameterized queries
    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    let totalRevenue = 0;
    const totalOrders = orders.length;

    let pickupCount = 0;
    let pickupRevenue = 0;

    let deliveryCount = 0;
    let deliveryRevenue = 0;

    let dineInCount = 0;
    let dineInRevenue = 0;

    let notPickedUpCount = 0;

    for (const order of orders) {
      // STRICT REQUIREMENT: Exclude "NOT_PICKED_UP" from revenue calculation
      const isExcludedFromRevenue = order.status === 'NOT_PICKED_UP';

      if (order.status === 'NOT_PICKED_UP') {
        notPickedUpCount++;
      }

      if (!isExcludedFromRevenue) {
        totalRevenue += order.total;
      }

      if (order.orderType === 'PICKUP') {
        pickupCount++;
        if (!isExcludedFromRevenue) pickupRevenue += order.total;
      } else if (order.orderType === 'DELIVERY') {
        deliveryCount++;
        if (!isExcludedFromRevenue) deliveryRevenue += order.total;
      } else if (order.orderType === 'DINE_IN') {
        dineInCount++;
        if (!isExcludedFromRevenue) dineInRevenue += order.total;
      }
    }

    return NextResponse.json({
      success: true,
      stats: {
        date: dateParam || startOfDay.toISOString().split('T')[0],
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders,
        notPickedUpCount,
        breakdown: {
          pickup: {
            count: pickupCount,
            revenue: Math.round(pickupRevenue * 100) / 100,
          },
          delivery: {
            count: deliveryCount,
            revenue: Math.round(deliveryRevenue * 100) / 100,
          },
          dineIn: {
            count: dineInCount,
            revenue: Math.round(dineInRevenue * 100) / 100,
          },
        },
      },
    });
  } catch (error) {
    console.error('Error fetching kitchen stats:', error);
    return NextResponse.json(
      { success: false, error: 'Error al calcular ingresos' },
      { status: 500 }
    );
  }
}
