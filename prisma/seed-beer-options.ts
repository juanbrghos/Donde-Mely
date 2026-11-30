import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const productNames = ['Picona', 'Michelada', 'Miche Pincho'];
const beerOptions = ['Gallo', 'Tecate', 'Corona'];

async function main() {
  await prisma.$transaction(async (transaction) => {
    const products = await transaction.product.findMany({
      where: {
        name: { in: productNames },
        category: { slug: 'bebidas-preparadas' },
      },
      select: { id: true, name: true },
    });

    const productsByName = new Map(products.map((product) => [product.name, product]));
    const duplicatedProducts = productNames.filter(
      (name) => products.filter((product) => product.name === name).length > 1
    );
    if (duplicatedProducts.length > 0) {
      throw new Error(`Hay productos duplicados que requieren revisión: ${duplicatedProducts.join(', ')}`);
    }
    const missingProducts = productNames.filter((name) => !productsByName.has(name));
    if (missingProducts.length > 0) {
      throw new Error(`No se encontraron productos para configurar: ${missingProducts.join(', ')}`);
    }

    for (const name of productNames) {
      const product = productsByName.get(name);
      if (!product) {
        throw new Error(`No se encontró el producto "${name}".`);
      }

      await transaction.productOption.deleteMany({ where: { productId: product.id } });
      await transaction.productOption.createMany({
        data: beerOptions.map((optionName) => ({
          name: optionName,
          price: 0,
          productId: product.id,
        })),
      });
    }
  });

  console.log('Opciones de cerveza configuradas para Picona, Michelada y Miche Pincho.');
}

main()
  .catch((error) => {
    console.error('Error al configurar opciones de cerveza:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
