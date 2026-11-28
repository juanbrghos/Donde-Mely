import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getKitchenSession } from '@/lib/auth';
import { OrderType, OrderStatus, Prisma } from '@prisma/client';
import {
  getOrderItemSelectionError,
  OrderCreateSchema,
  DateParamSchema,
} from '@/lib/validations';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const QueryFilterSchema = z.object({
  type: z.enum(['ALL', 'PICKUP', 'DELIVERY', 'DINE_IN']).optional(),
  status: z.enum(['ALL', 'PENDING', 'PREPARING', 'READY', 'DELIVERED', 'NOT_PICKED_UP']).optional(),
  date: DateParamSchema,
}).strict();

const QUERY_PARAMS = new Set(['type', 'status', 'date']);

function hasUnexpectedQueryParams(searchParams: URLSearchParams): boolean {
  const seen = new Set<string>();
  let hasUnexpected = false;
  searchParams.forEach((_value, key) => {
    if (!QUERY_PARAMS.has(key) || seen.has(key)) {
      hasUnexpected = true;
      return;
    }
    seen.add(key);
  });
  return hasUnexpected;
}

export async function GET(request: Request) {
  try {
    const session = await getKitchenSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    if (hasUnexpectedQueryParams(searchParams)) {
      return NextResponse.json(
        { success: false, error: 'Parámetros de consulta inválidos' },
        { status: 400 }
      );
    }

    const parseResult = QueryFilterSchema.safeParse({
      type: searchParams.get('type') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      date: searchParams.get('date') ?? undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Parámetros de consulta inválidos' },
        { status: 400 }
      );
    }

    const { type, status, date } = parseResult.data;
    const where: Prisma.OrderWhereInput = {};

    if (type && type !== 'ALL') {
      where.orderType = type as OrderType;
    }

    if (status && status !== 'ALL') {
      where.status = status as OrderStatus;
    }

    if (date) {
      const [year, month, day] = date.split('-').map(Number);
      if (year && month && day) {
        const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
        const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);
        where.createdAt = {
          gte: startOfDay,
          lte: endOfDay,
        };
      }
    }

    // Cronológico estricto por hora de solicitud (Prisma parameterized query)
    const orders = await prisma.order.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { orderNumber: 'asc' }],
      include: {
        items: true,
      },
    });

    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error('Error fetching kitchen orders:', error);
    return NextResponse.json(
      { success: false, error: 'Error al consultar pedidos' },
      { status: 500 }
    );
  }
}

// POST: Toma de orden manual desde la cocina/caja
export async function POST(request: Request) {
  try {
    const session = await getKitchenSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Cuerpo de la petición inválido' }, { status: 400 });
    }

    // Validate with strict Zod schema
    const parseResult = OrderCreateSchema.safeParse(body);
    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0]?.message || 'Datos de comanda inválidos.';
      return NextResponse.json({ success: false, error: firstIssue }, { status: 400 });
    }

    const {
      orderType,
      customerName,
      pickupTime,
      deliveryAddress,
      googleMapsUrl,
      tableNumber,
      notes,
      items,
    } = parseResult.data;

    let parsedPickupDate: Date | null = null;
    let parsedMarginEndDate: Date | null = null;

    if (orderType === 'PICKUP' && pickupTime) {
      parsedPickupDate = new Date(pickupTime);
      if (!isNaN(parsedPickupDate.getTime())) {
        parsedMarginEndDate = new Date(parsedPickupDate.getTime() + 40 * 60 * 1000);
      }
    }

    // Server-side calculation with Prisma parameterized queries
    const productIds = items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isAvailable: true,
      },
      include: { options: true, toppings: true, syrups: true },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let total = 0;
    const itemsToCreate = [];

    for (const item of items) {
      const dbProduct = productMap.get(item.productId);
      if (!dbProduct) {
        return NextResponse.json(
          { success: false, error: 'Uno de los productos ya no está disponible.' },
          { status: 400 }
        );
      }

      const selectionError = getOrderItemSelectionError(item, dbProduct);
      if (selectionError) {
        return NextResponse.json(
          { success: false, error: selectionError },
          { status: 400 }
        );
      }

      const qty = item.quantity;
      let unitPrice = dbProduct.price;

      if (item.selectedOption) {
        const option = dbProduct.options.find((o) => o.name === item.selectedOption)!;
        if (option && option.price > 0) {
          unitPrice = option.price;
        }
      }

      const subtotal = Math.round(unitPrice * qty * 100) / 100;
      total += subtotal;

      itemsToCreate.push({
        productId: dbProduct.id,
        productName: dbProduct.name,
        unitPrice,
        quantity: qty,
        subtotal,
        selectedOption: item.selectedOption || null,
        selectedToppings: item.selectedToppings ? JSON.stringify(item.selectedToppings) : null,
        selectedSyrup: item.selectedSyrup || null,
      });
    }

    total = Math.round(total * 100) / 100;

    const manualOrder = await prisma.order.create({
      data: {
        orderType,
        customerName,
        total,
        pickupTime: parsedPickupDate,
        pickupMarginEnd: parsedMarginEndDate,
        deliveryAddress: deliveryAddress || null,
        googleMapsUrl: googleMapsUrl || null,
        tableNumber: tableNumber || null,
        notes: notes || null,
        isManual: true,
        status: 'PENDING',
        items: {
          create: itemsToCreate,
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json({
      success: true,
      order: manualOrder,
      message: 'Comanda manual registrada exitosamente.',
    });
  } catch (error) {
    console.error('Error creating manual kitchen order:', error);
    return NextResponse.json(
      { success: false, error: 'Error al registrar orden manual.' },
      { status: 500 }
    );
  }
}
