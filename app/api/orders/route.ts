import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  getOrderItemSelectionError,
  OrderCreateSchema,
} from '@/lib/validations';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Cuerpo de la petición inválido.' },
        { status: 400 }
      );
    }

    // Strict validation with Zod
    const parseResult = OrderCreateSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMessage =
        parseResult.error.issues[0]?.message || 'Datos del pedido inválidos.';
      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: 400 }
      );
    }

    const {
      orderType,
      customerName,
      pickupTime,
      deliveryAddress,
      googleMapsUrl,
      latitude,
      longitude,
      tableNumber,
      notes,
      items,
    } = parseResult.data;

    let parsedPickupDate: Date | null = null;
    let parsedMarginEndDate: Date | null = null;

    if (orderType === 'PICKUP' && pickupTime) {
      parsedPickupDate = new Date(pickupTime);
      // 40 minutes margin window
      parsedMarginEndDate = new Date(parsedPickupDate.getTime() + 40 * 60 * 1000);
    }

    // SERVER-SIDE TOTALS CALCULATION (Parametrized Prisma Queries - Anti-SQLi)
    const productIds = items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isAvailable: true,
      },
      include: {
        options: true,
        toppings: true,
        syrups: true,
      },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let calculatedTotal = 0;
    const itemsToCreate = [];

    for (const item of items) {
      const dbProduct = productMap.get(item.productId);
      if (!dbProduct) {
        return NextResponse.json(
          {
            success: false,
            error: 'Uno o más productos seleccionados ya no se encuentran disponibles.',
          },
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

      let unitPrice = dbProduct.price;

      if (item.selectedOption) {
        const option = dbProduct.options.find((o) => o.name === item.selectedOption)!;
        if (option && option.price > 0) {
          unitPrice = option.price;
        }
      }

      const qty = item.quantity;
      const subtotal = Math.round(unitPrice * qty * 100) / 100;
      calculatedTotal += subtotal;

      itemsToCreate.push({
        productId: dbProduct.id,
        productName: dbProduct.name,
        unitPrice,
        quantity: qty,
        subtotal,
        selectedOption: item.selectedOption || null,
        selectedToppings: item.selectedToppings
          ? JSON.stringify(item.selectedToppings)
          : null,
        selectedSyrup: item.selectedSyrup || null,
      });
    }

    calculatedTotal = Math.round(calculatedTotal * 100) / 100;

    // Create the order in the database with Prisma ORM
    const createdOrder = await prisma.order.create({
      data: {
        orderType,
        customerName,
        total: calculatedTotal,
        pickupTime: parsedPickupDate,
        pickupMarginEnd: parsedMarginEndDate,
        deliveryAddress: deliveryAddress || null,
        googleMapsUrl: googleMapsUrl || null,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        tableNumber: tableNumber || null,
        notes: notes || null,
        isManual: false,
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
      order: createdOrder,
      message: '¡Tu orden ha sido recibida con éxito!',
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Hubo un error al procesar tu pedido. Por favor intenta nuevamente.',
      },
      { status: 500 }
    );
  }
}
