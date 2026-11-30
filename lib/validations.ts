import { z } from 'zod';
import { BEER_OPTIONS, requiresBeerSelection } from '@/lib/types';

export const KitchenLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'El nombre de usuario es obligatorio')
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(50, 'El usuario no puede exceder 50 caracteres'),
  password: z
    .string()
    .min(1, 'La contraseña es obligatoria')
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .max(100, 'La contraseña no puede exceder 100 caracteres'),
}).strict();

export const OrderItemSchema = z.object({
  productId: z
    .string()
    .uuid('Identificador de producto inválido'),
  quantity: z
    .number()
    .int('La cantidad debe ser un número entero')
    .min(1, 'La cantidad mínima es 1')
    .max(100, 'La cantidad máxima por producto es 100'),
  selectedOption: z.string().trim().min(1).max(80).optional(),
  selectedToppings: z
    .array(z.string().trim().min(1).max(60))
    .max(3, 'Solo se permiten hasta 3 toppings por producto')
    .refine((toppings) => new Set(toppings).size === toppings.length, 'No se permiten toppings repetidos')
    .optional(),
  selectedSyrup: z.string().trim().min(1).max(60).optional(),
}).strict();

export const OrderCreateSchema = z
  .object({
    orderType: z.enum(['PICKUP', 'DELIVERY', 'DINE_IN']),
    customerName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(100, 'El nombre no puede exceder 100 caracteres'),
    pickupTime: z.string().datetime({ offset: true }).optional(),
    deliveryAddress: z.string().trim().min(1).max(350).optional(),
    googleMapsUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) => !val || isSafeGoogleMapsUrl(val),
        'Ingresa un enlace válido de Google Maps.'
      )
      .optional(),
    latitude: z.number().min(-90).max(90).optional().nullable(),
    longitude: z.number().min(-180).max(180).optional().nullable(),
    tableNumber: z.string().trim().max(50).optional(),
    notes: z.string().trim().max(300).optional(),
    items: z
      .array(OrderItemSchema)
      .min(1, 'El pedido debe contener al menos un producto')
      .max(50, 'No se pueden ordenar más de 50 ítems distintos por pedido'),
  }).strict()
  .superRefine((data, ctx) => {
    if ((data.latitude == null) !== (data.longitude == null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Las coordenadas deben incluir latitud y longitud.',
        path: ['latitude'],
      });
    }

    // PICKUP validations
    if (data.orderType === 'PICKUP') {
      if (!data.pickupTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Debe especificar la hora para pasar a recoger su pedido.',
          path: ['pickupTime'],
        });
        return;
      }

      const parsedDate = new Date(data.pickupTime);
      const now = Date.now();
      const minAllowed = now + 30 * 60 * 1000;
      if (parsedDate.getTime() < minAllowed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'La hora de recogida debe ser como mínimo 30 minutos a partir de la hora actual.',
          path: ['pickupTime'],
        });
      }

      // Max 7 days in the future to prevent erroneous scheduling
      const maxAllowed = now + 7 * 24 * 60 * 60 * 1000;
      if (parsedDate.getTime() > maxAllowed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'La fecha de recogida no puede exceder 7 días en el futuro.',
          path: ['pickupTime'],
        });
      }
    }

    // DELIVERY validations
    if (data.orderType === 'DELIVERY') {
      if (!data.deliveryAddress || data.deliveryAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Debe ingresar una dirección específica con referencias para la entrega a domicilio.',
          path: ['deliveryAddress'],
        });
      }
    }

    // DINE_IN validations
    if (data.orderType === 'DINE_IN') {
      if (!data.tableNumber || data.tableNumber.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Debe ingresar el número de mesa en el restaurante.',
          path: ['tableNumber'],
        });
      }
    }
  });

export const OrderStatusUpdateSchema = z.object({
  status: z.enum(['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'NOT_PICKED_UP']),
}).strict();

export const DateParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'El formato de fecha debe ser YYYY-MM-DD')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'La fecha no es válida.')
  .optional();

export function isSafeGoogleMapsUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password ||
      parsed.port
    ) {
      return false;
    }

    if (parsed.hostname === 'maps.app.goo.gl' || parsed.hostname === 'goo.gl') {
      return parsed.hostname !== 'goo.gl' || parsed.pathname.startsWith('/maps');
    }

    return (
      ['google.com', 'www.google.com', 'maps.google.com'].includes(parsed.hostname) &&
      (parsed.hostname === 'maps.google.com' || parsed.pathname.startsWith('/maps'))
    );
  } catch {
    return false;
  }
}

export function getOrderItemSelectionError(
  item: z.infer<typeof OrderItemSchema>,
  product: {
    name: string;
    options: { name: string }[];
    toppings: { name: string }[];
    syrups: { name: string }[];
  }
): string | null {
  if (requiresBeerSelection(product.name)) {
    if (!item.selectedOption) {
      return 'Debes seleccionar el tipo de cerveza para este producto.';
    }
    if (!BEER_OPTIONS.some((option) => option === item.selectedOption)) {
      return 'El tipo de cerveza seleccionado no está disponible.';
    }
  }
  if (item.selectedOption && !product.options.some((option) => option.name === item.selectedOption)) {
    return 'La opción seleccionada no está disponible para este producto.';
  }
  if (
    item.selectedToppings?.some(
      (selected) => !product.toppings.some((topping) => topping.name === selected)
    )
  ) {
    return 'Uno o más toppings no están disponibles para este producto.';
  }
  if (item.selectedSyrup && !product.syrups.some((syrup) => syrup.name === item.selectedSyrup)) {
    return 'El jarabe seleccionado no está disponible para este producto.';
  }
  return null;
}
