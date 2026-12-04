import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('--- INICIANDO SEED DE BASE DE DATOS DONDE MELY ---');

  // 1. Kitchen User
  const kitchenUsername = process.env.KITCHEN_USER?.trim();
  const kitchenPassword = process.env.KITCHEN_PASS;
  if (!kitchenUsername || !kitchenPassword?.trim()) {
    throw new Error('KITCHEN_USER and KITCHEN_PASS must be configured before seeding.');
  }
  if (kitchenUsername.length < 3 || kitchenUsername.length > 50 || kitchenPassword.length < 12 || kitchenPassword.length > 100) {
    throw new Error('Kitchen credentials do not meet the required length limits.');
  }
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(kitchenPassword, salt);

  const existingKitchenUser = await prisma.kitchenUser.findFirst({
    where: { username: { equals: kitchenUsername, mode: 'insensitive' } },
  });
  const kitchenUser = existingKitchenUser
    ? await prisma.kitchenUser.update({
      where: { id: existingKitchenUser.id },
      data: {
        passwordHash,
        name: 'Cocina & Caja Donde Mely',
        role: 'KITCHEN'
      }
    })
    : await prisma.kitchenUser.create({
      data: {
        username: kitchenUsername,
        passwordHash,
        name: 'Cocina & Caja Donde Mely',
        role: 'KITCHEN'
      }
    });
  console.log(`[OK] Usuario de cocina verificado/creado: ${kitchenUser.username}`);

  // 2. Categories in exact required order:
  // 1. Bebidas preparadas, 2. Ceviches, 3. Snacks, 4. Fresas con crema, 5. Aguas y sodas
  const categoriesData = [
    { name: 'Bebidas preparadas', slug: 'bebidas-preparadas', order: 1 },
    { name: 'Ceviches', slug: 'ceviches', order: 2 },
    { name: 'Snacks', slug: 'snacks', order: 3 },
    { name: 'Fresas con crema', slug: 'fresas-con-crema', order: 4 },
    { name: 'Aguas y sodas', slug: 'aguas-y-sodas', order: 5 },
  ];

  const categoriesMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const createdCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, order: cat.order },
      create: { name: cat.name, slug: cat.slug, order: cat.order }
    });
    categoriesMap.set(cat.slug, createdCat.id);
  }
  console.log(`[OK] Categorías configuradas (${categoriesData.length})`);

  // Helper for products upsert/create
  const fresasToppings = [
    'Almendras',
    'Botonetas',
    'Coco',
    'Chispas de chocolate',
    'Anicillo',
    'Oreo',
    'Manía garapiñada',
    'Manía'
  ];

  const fresasJarabes = [
    'Leche condensada',
    'Chocolate'
  ];

  interface ProductSeed {
    name: string;
    description: string;
    price: number;
    imageUrl: string;
    categorySlug: string;
    options?: { name: string; price: number }[];
    toppings?: string[];
    syrups?: string[];
  }

  const productsData: ProductSeed[] = [
    // Bebidas preparadas
    {
      name: 'Berry',
      description: 'Refrescante bebida de frutos rojos preparada con escarchado especial.',
      price: 25.00,
      imageUrl: '/menu/Berry.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Sin alcohol', price: 0 }, { name: 'Con alcohol', price: 0 }]
    },
    {
      name: 'Pink',
      description: 'Bebida rosada tropical con toques dulces y cítricos.',
      price: 25.00,
      imageUrl: '/menu/Pink.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Sin alcohol', price: 0 }, { name: 'Con alcohol', price: 0 }]
    },
    {
      name: 'Azulito',
      description: 'Clásico azulito escarchado con gomitas y preparación de la casa.',
      price: 25.00,
      imageUrl: '/menu/Azulito.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Sin alcohol', price: 0 }, { name: 'Con alcohol', price: 0 }]
    },
    {
      name: 'Michelada',
      description: 'Preparación clásica con limón, sal, salsas negras y escarchado de la casa.',
      price: 30.00,
      imageUrl: '/menu/Michelada.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Gallo', price: 0 }, { name: 'Tecate', price: 0 }, { name: 'Corona', price: 0 }]
    },
    {
      name: 'Miche Pincho',
      description: 'Michelada especial acompañada de delicioso pincho de mariscos y botana.',
      price: 40.00,
      imageUrl: '/menu/Miche Pincho.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Gallo', price: 0 }, { name: 'Tecate', price: 0 }, { name: 'Corona', price: 0 }]
    },
    {
      name: 'Picona',
      description: 'Bebida picante con el toque único y tradicional de Donde Mely.',
      price: 20.00,
      imageUrl: '/menu/Picona.webp',
      categorySlug: 'bebidas-preparadas',
      options: [{ name: 'Gallo', price: 0 }, { name: 'Tecate', price: 0 }, { name: 'Corona', price: 0 }]
    },

    // Ceviches
    {
      name: 'Agua chile',
      description: 'Camarones frescos marinados en jugo de limón, chiles verdes, cebolla morada y pepino.',
      price: 65.00,
      imageUrl: '/menu/Agua chile.jpeg',
      categorySlug: 'ceviches'
    },
    {
      name: 'Tostadas de cevichito',
      description: 'Crujientes tostadas coronadas con ceviche fresco, aguacate y salsas de la casa.',
      price: 65.00,
      imageUrl: '/menu/Tostadas de vevichito.webp',
      categorySlug: 'ceviches'
    },
    {
      name: 'Ceviche',
      description: 'El auténtico ceviche tradicional con cilantro, cebolla, tomate y jugo de limón fresco.',
      price: 65.00,
      imageUrl: '/menu/Ceviche.webp',
      categorySlug: 'ceviches',
      options: [
        { name: 'Mixto', price: 0 },
        { name: 'Camarón', price: 0 },
        { name: 'Cangrejo', price: 0 },
        { name: 'Concha', price: 0 }
      ]
    },
    {
      name: 'Shots de concha',
      description: 'Shots de conchas frescas recién extraídas con jugo cítrico sazonado.',
      price: 50.00,
      imageUrl: '/menu/shots de concha.webp',
      categorySlug: 'ceviches'
    },
    {
      name: 'Mariscada',
      description: 'Selección generosa de frutos del mar marinados con especias y limón.',
      price: 80.00,
      imageUrl: '/menu/Mariscada.webp',
      categorySlug: 'ceviches'
    },
    {
      name: 'Conchitas preparadas',
      description: 'Frescas conchitas preparadas al momento con sazón de la casa.',
      price: 30.00,
      imageUrl: '/menu/Conchas preparadas.webp',
      categorySlug: 'ceviches',
      options: [
        { name: 'Media docena', price: 30.00 },
        { name: 'Docena', price: 60.00 }
      ]
    },

    // Snacks
    {
      name: 'Ricito preparado',
      description: 'Snack de ricitos preparado con salsas negras, limón, sal y condimentos.',
      price: 35.00,
      imageUrl: '/menu/Ricito preparado.webp',
      categorySlug: 'snacks'
    },
    {
      name: 'Papas locas',
      description: 'Papas crujientes con preparación especial, cueritos o mariscos, salsas y limón.',
      price: 65.00,
      imageUrl: '/menu/Papas locas.webp',
      categorySlug: 'snacks'
    },
    {
      name: 'Nachos',
      description: 'Totopos con queso fundido, frijolitos, jalapeños y toque especial.',
      price: 50.00,
      imageUrl: '/menu/Nachos.webp',
      categorySlug: 'snacks'
    },
    {
      name: 'Pepinos locos',
      description: 'Rodajas de pepino fresco rellenas de botana, chamoy, tajín y salsas.',
      price: 30.00,
      imageUrl: '/menu/Pepinos locos.webp',
      categorySlug: 'snacks'
    },
    {
      name: 'Ricito preparado en bandeja',
      description: 'Porción grande de ricitos preparados con abundante salsa, limón y sazón.',
      price: 50.00,
      imageUrl: '/menu/Ricito grande.webp',
      categorySlug: 'snacks'
    },

    // Fresas con crema
    {
      name: 'Fresas con crema',
      description: 'Fresas frescas seleccionadas con crema artesanal dulce. Elige hasta 3 toppings y 1 jarabe.',
      price: 45.00,
      imageUrl: '/menu/Fresas con crema.webp',
      categorySlug: 'fresas-con-crema',
      toppings: fresasToppings,
      syrups: fresasJarabes
    },
    {
      name: 'Fresas melocotón',
      description: 'Combinación fresca de fresas y melocotón con crema dulce artesanal. Elige hasta 3 toppings y 1 jarabe.',
      price: 45.00,
      imageUrl: '/menu/Fresas melocotón.webp',
      categorySlug: 'fresas-con-crema',
      toppings: fresasToppings,
      syrups: fresasJarabes
    },
    {
      name: 'Fresas banano',
      description: 'Deliciosa mezcla de fresas y rodajas de banano fresco con crema. Elige hasta 3 toppings y 1 jarabe.',
      price: 45.00,
      imageUrl: '/menu/Fresas banano.webp',
      categorySlug: 'fresas-con-crema',
      toppings: fresasToppings,
      syrups: fresasJarabes
    },
    {
      name: 'Fresas mixtas',
      description: 'Fresas, banano y melocotón con crema especial de la casa. Elige hasta 3 toppings y 1 jarabe.',
      price: 45.00,
      imageUrl: '/menu/Fresas mixtas.webp',
      categorySlug: 'fresas-con-crema',
      toppings: fresasToppings,
      syrups: fresasJarabes
    },

    // Aguas y sodas
    // Q7.00
    {
      name: 'Coca de vidrio',
      description: 'Coca Cola en botella de vidrio retornable bien fría.',
      price: 7.00,
      imageUrl: '/menu/coca-vidrio.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Shangrila de vidrio',
      description: 'Shangrila en botella de vidrio tradicional.',
      price: 7.00,
      imageUrl: '/menu/shangrila-vidrio.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Fanta de vidrio',
      description: 'Fanta naranja en botella de vidrio bien fría.',
      price: 7.00,
      imageUrl: '/menu/fanta-vidrio.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Sprite de vidrio',
      description: 'Sprite lima-limón en botella de vidrio.',
      price: 7.00,
      imageUrl: '/menu/sprite-vidrio.svg',
      categorySlug: 'aguas-y-sodas'
    },

    // Q10.00
    {
      name: 'Jugo de naranja desechable',
      description: 'Jugo de naranja en presentación desechable para llevar.',
      price: 10.00,
      imageUrl: '/menu/jugo-naranja.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Coca desechable',
      description: 'Coca Cola presentación botella plástica desechable.',
      price: 10.00,
      imageUrl: '/menu/coca-desechable.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Powerade desechable',
      description: 'Bebida isotónica hidratante botella desechable.',
      price: 10.00,
      imageUrl: '/menu/powerade-desechable.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Coca en lata',
      description: 'Coca Cola fría en lata.',
      price: 10.00,
      imageUrl: '/menu/coca-lata.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Shangrila en lata',
      description: 'Shangrila en presentación de lata.',
      price: 10.00,
      imageUrl: '/menu/shangrila-lata.svg',
      categorySlug: 'aguas-y-sodas'
    },

    // Q5.00
    {
      name: 'Fanta desechable pequeña',
      description: 'Fanta presentación pequeña desechable.',
      price: 5.00,
      imageUrl: '/menu/fanta-pequena.svg',
      categorySlug: 'aguas-y-sodas'
    },
    {
      name: 'Coca cero desechable pequeña',
      description: 'Coca Cola Cero sin azúcar presentación pequeña.',
      price: 5.00,
      imageUrl: '/menu/coca-cero-pequena.svg',
      categorySlug: 'aguas-y-sodas'
    }
  ];

  for (const item of productsData) {
    const categoryId = categoriesMap.get(item.categorySlug);
    if (!categoryId) continue;

    // Check if product exists by name and category
    const previousName = item.name === 'Ricito preparado en bandeja'
      ? 'Ricito preparado grande'
      : item.name;
    const existing = await prisma.product.findFirst({
      where: { name: { in: [item.name, previousName] }, categoryId }
    });

    let product;
    if (existing) {
      product = await prisma.product.update({
        where: { id: existing.id },
        data: {
          name: item.name,
          description: item.description,
          price: item.price,
          imageUrl: item.imageUrl,
          isAvailable: true
        }
      });
      // Delete existing options, toppings, syrups for clean idempotency
      await prisma.productOption.deleteMany({ where: { productId: product.id } });
      await prisma.productTopping.deleteMany({ where: { productId: product.id } });
      await prisma.productSyrup.deleteMany({ where: { productId: product.id } });
    } else {
      product = await prisma.product.create({
        data: {
          name: item.name,
          description: item.description,
          price: item.price,
          imageUrl: item.imageUrl,
          categoryId,
          isAvailable: true
        }
      });
    }

    if (item.options && item.options.length > 0) {
      await prisma.productOption.createMany({
        data: item.options.map(opt => ({
          name: opt.name,
          price: opt.price,
          productId: product.id
        }))
      });
    }

    if (item.toppings && item.toppings.length > 0) {
      await prisma.productTopping.createMany({
        data: item.toppings.map(top => ({
          name: top,
          price: 0,
          productId: product.id
        }))
      });
    }

    if (item.syrups && item.syrups.length > 0) {
      await prisma.productSyrup.createMany({
        data: item.syrups.map(syr => ({
          name: syr,
          price: 0,
          productId: product.id
        }))
      });
    }

    console.log(`[OK] Producto registrado: "${product.name}" (Q${product.price.toFixed(2)})`);
  }

  console.log('--- SEED COMPLETADO SATISFACTORIAMENTE ---');
}

main()
  .catch((e) => {
    console.error('Error durante el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
