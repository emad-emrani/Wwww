import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const resDir = path.resolve('resources');
fs.mkdirSync(resDir, { recursive: true });

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" rx="220" fill="#111827"/>
  <rect x="72" y="72" width="880" height="880" rx="180" fill="#FACC15"/>
  <rect x="190" y="250" width="644" height="450" rx="76" fill="#111827"/>
  <rect x="215" y="275" width="594" height="190" rx="42" fill="#FFFFFF"/>
  <rect x="235" y="495" width="554" height="165" rx="32" fill="#FACC15"/>
  <circle cx="305" cy="600" r="34" fill="#FEF08A"/>
  <circle cx="719" cy="600" r="34" fill="#FEF08A"/>
  <rect x="245" y="700" width="110" height="72" rx="22" fill="#111827"/>
  <rect x="669" y="700" width="110" height="72" rx="22" fill="#111827"/>
  <text x="512" y="410" font-family="Arial, sans-serif" font-size="115" font-weight="900" text-anchor="middle" fill="#111827">RAHAT</text>
</svg>`;

const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="#111827"/>
  <circle cx="1366" cy="1260" r="430" fill="#FACC15"/>
  <rect x="1066" y="1060" width="600" height="390" rx="64" fill="#111827"/>
  <rect x="1096" y="1090" width="540" height="165" rx="34" fill="#FFFFFF"/>
  <text x="1366" y="1860" font-family="Arial, sans-serif" font-size="140" font-weight="900" text-anchor="middle" fill="#FACC15">RAHATBUS 3D</text>
</svg>`;

fs.writeFileSync(path.join(resDir, 'icon.svg'), iconSvg);
fs.writeFileSync(path.join(resDir, 'splash.svg'), splashSvg);

try {
  execSync('convert -background none resources/icon.svg -resize 1024x1024 resources/icon.png', { stdio: 'inherit' });
  execSync('convert -background none resources/splash.svg -resize 2732x2732 resources/splash.png', { stdio: 'inherit' });
  console.log('Generated resources/icon.png and resources/splash.png');
} catch (e) {
  console.warn('ImageMagick convert not available, skipping rasterization:', e.message);
}
