import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { order: 'asc' },
      include: {
        products: {
          where: { isAvailable: true },
          include: {
            options: true,
            toppings: true,
            syrups: true,
          },
          orderBy: { name: 'asc' },
        },
      },
    });

    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: 'Error al obtener el catálogo de productos' },
      { status: 500 }
    );
  }
}
