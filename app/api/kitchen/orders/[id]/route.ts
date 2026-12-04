import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getKitchenSession } from '@/lib/auth';
import { OrderStatusUpdateSchema } from '@/lib/validations';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getKitchenSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado' }, { status: 401 });
    }

    const idResult = z.string().uuid().safeParse(params.id);
    if (!idResult.success) {
      return NextResponse.json({ success: false, error: 'Identificador de pedido inválido' }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Cuerpo de petición inválido' }, { status: 400 });
    }

    const parseResult = OrderStatusUpdateSchema.safeParse(body);
    if (!parseResult.success) {
      const message = parseResult.error.issues[0]?.message || 'Estado de pedido no válido';
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    const { status } = parseResult.data;

    // Parameterized update with Prisma
    const updatedOrder = await prisma.order.update({
      where: { id: idResult.data },
      data: { status },
      include: { items: true },
    });

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: `Estado actualizado a ${status}`,
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'Pedido no encontrado.' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Error al actualizar pedido' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getKitchenSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado' }, { status: 401 });
    }

    const idResult = z.string().uuid().safeParse(params.id);
    if (!idResult.success) {
      return NextResponse.json({ success: false, error: 'Identificador de pedido inválido' }, { status: 400 });
    }

    await prisma.order.delete({ where: { id: idResult.data } });
    return NextResponse.json({ success: true, message: 'Pedido eliminado correctamente.' });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'Pedido no encontrado.' },
        { status: 404 }
      );
    }
    console.error('Error deleting kitchen order:', error);
    return NextResponse.json(
      { success: false, error: 'Error al eliminar pedido' },
      { status: 500 }
    );
  }
}
