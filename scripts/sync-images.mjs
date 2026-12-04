import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOURCE_DIR = path.resolve(__dirname, '..');
const TARGET_DIR = path.resolve(__dirname, '../public/menu');

if (!fs.existsSync(TARGET_DIR)) {
  fs.mkdirSync(TARGET_DIR, { recursive: true });
}

// Expected product photos and the official logo supplied at the project root.
const EXPECTED_IMAGES = [
  'Logo.jpeg',
  'Agua chile.jpeg',
  'Azulito.webp',
  'Berry.webp',
  'Ceviche.webp',
  'Conchas preparadas.webp',
  'Fresas banano.webp',
  'Fresas con crema.webp',
  'Fresas melocotón.webp',
  'Fresas mixtas.webp',
  'Mariscada.webp',
  'Miche Pincho.webp',
  'Michelada.webp',
  'Nachos.webp',
  'Papas locas.webp',
  'Pepinos locos.webp',
  'Picona.webp',
  'Pink.webp',
  'Ricito grande.webp',
  'Ricito preparado.webp',
  'shots de concha.webp',
  'Tostadas de vevichito.webp'
];

console.log('--- INICIANDO SINCRONIZACIÓN DE IMÁGENES ---');
console.log(`Directorio origen: ${SOURCE_DIR}`);
console.log(`Directorio destino: ${TARGET_DIR}\n`);

let copiedCount = 0;
let missingCount = 0;

for (const imgName of EXPECTED_IMAGES) {
  const srcPath = path.join(SOURCE_DIR, imgName);
  const destPath = path.join(TARGET_DIR, imgName);

  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, destPath);
    console.log(`[OK] Copiado: "${imgName}" -> public/menu/${imgName}`);
    copiedCount++;
  } else {
    console.error(`[FALTA] No encontrado en disco: "${imgName}"`);
    missingCount++;
  }
}

// Generate light + gold SVG placeholders for drinks without separate photos.
const SODA_ITEMS = [
  { file: 'coca-vidrio.svg', title: 'Coca Cola Vidrio', label: 'Vidrio Q7' },
  { file: 'shangrila-vidrio.svg', title: 'Shangrila Vidrio', label: 'Vidrio Q7' },
  { file: 'fanta-vidrio.svg', title: 'Fanta Vidrio', label: 'Vidrio Q7' },
  { file: 'sprite-vidrio.svg', title: 'Sprite Vidrio', label: 'Vidrio Q7' },
  { file: 'jugo-naranja.svg', title: 'Jugo de Naranja', label: 'Desechable Q10' },
  { file: 'coca-desechable.svg', title: 'Coca Cola', label: 'Desechable Q10' },
  { file: 'powerade-desechable.svg', title: 'Powerade', label: 'Desechable Q10' },
  { file: 'coca-lata.svg', title: 'Coca Cola Lata', label: 'Lata Q10' },
  { file: 'shangrila-lata.svg', title: 'Shangrila Lata', label: 'Lata Q10' },
  { file: 'fanta-pequena.svg', title: 'Fanta Pequeña', label: 'Desechable Q5' },
  { file: 'coca-cero-pequena.svg', title: 'Coca Cero', label: 'Desechable Q5' },
  { file: 'default-placeholder.svg', title: 'Donde Mely', label: 'Cevichería' }
];

function generateBeverageSvg(title, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="lightBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#FFFDF7" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#EAB308" />
    </linearGradient>
    <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#FACC15" flood-opacity="0.25"/>
    </filter>
  </defs>
  <rect width="400" height="400" fill="url(#lightBg)" rx="24"/>
  <rect x="1.5" y="1.5" width="397" height="397" fill="none" stroke="#FDE68A" stroke-width="2" rx="23"/>
  <circle cx="200" cy="175" r="105" fill="#FACC15" opacity="0.12" />
  
  <!-- Sleek Beverage Icon -->
  <g transform="translate(150, 100)" filter="url(#goldGlow)">
    <path d="M25 0 L75 0 L85 105 Q85 135 50 135 Q15 135 15 105 Z" fill="#FFFFFF" stroke="#D4A017" stroke-width="3" opacity="0.95"/>
    <path d="M30 15 L70 15 L78 95 Q78 120 50 120 Q22 120 22 95 Z" fill="url(#goldGrad)" opacity="0.45"/>
    <line x1="50" y1="-20" x2="65" y2="75" stroke="#FACC15" stroke-width="5" stroke-linecap="round"/>
    <circle cx="45" cy="85" r="4" fill="#FDE047" opacity="0.8"/>
    <circle cx="58" cy="65" r="3" fill="#FDE047" opacity="0.8"/>
    <circle cx="48" cy="45" r="3.5" fill="#FDE047" opacity="0.8"/>
  </g>

  <!-- Product Labels in gold & light gray -->
  <text x="200" y="285" text-anchor="middle" fill="#242424" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="21" letter-spacing="0.5">${title}</text>
  <rect x="125" y="310" width="150" height="32" rx="16" fill="#FACC15"/>
  <text x="200" y="331" text-anchor="middle" fill="#0B0B0D" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="13" letter-spacing="0.5">${label}</text>
</svg>`;
}

for (const soda of SODA_ITEMS) {
  const destPath = path.join(TARGET_DIR, soda.file);
  const svgContent = generateBeverageSvg(soda.title, soda.label);
  fs.writeFileSync(destPath, svgContent, 'utf-8');
  console.log(`[GENERADO] Placeholder SVG: public/menu/${soda.file}`);
}

console.log('\n--- RESUMEN DE SINCRONIZACIÓN ---');
console.log(`Total copiadas con éxito: ${copiedCount}`);
console.log(`Total faltantes: ${missingCount}`);
console.log(`Placeholders generados: ${SODA_ITEMS.length}`);
console.log('Logo.jpeg y formatos de imagen actualizados en public/menu/.\n');

if (missingCount > 0) {
  process.exitCode = 1;
}
