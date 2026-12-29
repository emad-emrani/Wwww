import * as THREE from 'three';
import { BusLiveryConfig } from '../types/busTypes';

function adjustHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 6 ? clean : '9EA6AE', 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawSideLiveryToCanvas(
  canvas: HTMLCanvasElement,
  config: BusLiveryConfig,
  loadedLogo?: HTMLImageElement | null
): void {
  const width = 1024;
  const aspect = Math.max(0.12, config.sidePanelHeightMeters / config.busLengthMeters);
  const height = Math.round(width * aspect);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. طلاء رصاصي معدني متدرج مطابق للصورة
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, adjustHexBrightness(config.baseColorHex, 1.14));
  grad.addColorStop(0.5, config.baseColorHex);
  grad.addColorStop(1, adjustHexBrightness(config.baseColorHex, 0.82));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // خطوط ألواح الهيكل المعدنية وفتحات تهوية المحرك الخلفية
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 140; x < width - 120; x += 145) {
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x, height - 6);
    ctx.stroke();
  }

  // شبك تهوية المحرك الخلفي
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  for (let y = height * 0.32; y < height * 0.86; y += 9) {
    ctx.fillRect(width * 0.04, y, width * 0.075, 4);
  }

  // 2. رسم الأقواس الخضراء والزرقاء السماوية حول العجلات الأمامية والخلفية
  const drawWheelSwoosh = (cx: number) => {
    const r = height * 0.64;
    ctx.save();
    ctx.lineCap = 'round';

    ctx.strokeStyle = config.wheelArchPrimaryHex || '#43B047';
    ctx.lineWidth = r * 0.25;
    ctx.beginPath();
    ctx.arc(cx, height, r, Math.PI * 1.04, Math.PI * 1.56);
    ctx.stroke();

    ctx.strokeStyle = config.wheelArchSecondaryHex || '#29A9E1';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.arc(cx + r * 0.24, height, r * 0.84, Math.PI * 1.06, Math.PI * 1.53);
    ctx.stroke();
    ctx.restore();
  };

  drawWheelSwoosh(width * 0.21);
  drawWheelSwoosh(width * 0.77);

  // 3. رسم شعار الشركة بالمقاس الفيزيائي الموحد بالمتر (1.45 متر افتراضياً) دون أي تمدد
  const pxPerMeter = width / config.busLengthMeters;
  const exactLogoWidthPx = config.logoPhysicalWidthMeters * pxPerMeter;
  const centerX = width * config.logoNormalizedPositionX;
  const centerY = height * config.logoNormalizedPositionY;

  if (loadedLogo && loadedLogo.width > 0) {
    const logoAspect = loadedLogo.height / loadedLogo.width;
    const exactLogoHeightPx = exactLogoWidthPx * logoAspect;
    ctx.drawImage(
      loadedLogo,
      centerX - exactLogoWidthPx / 2,
      centerY - exactLogoHeightPx / 2,
      exactLogoWidthPx,
      exactLogoHeightPx
    );
  } else {
    const fontSize = Math.max(16, exactLogoWidthPx * 0.165);
    const iconSize = fontSize * 1.15;
    const startX = centerX - exactLogoWidthPx / 2;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = config.wheelArchPrimaryHex || '#43B047';
    ctx.lineWidth = Math.max(3, iconSize * 0.2);
    ctx.beginPath();
    ctx.arc(startX + iconSize * 0.6, centerY + iconSize * 0.3, iconSize * 0.52, Math.PI * 1.05, Math.PI * 1.65);
    ctx.stroke();

    ctx.strokeStyle = config.wheelArchSecondaryHex || '#29A9E1';
    ctx.lineWidth = Math.max(2.5, iconSize * 0.16);
    ctx.beginPath();
    ctx.arc(startX + iconSize * 0.78, centerY + iconSize * 0.3, iconSize * 0.36, Math.PI * 1.08, Math.PI * 1.62);
    ctx.stroke();

    ctx.fillStyle = config.wheelArchSecondaryHex || '#29A9E1';
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.brandText || 'METROLINE', startX + iconSize * 1.2, centerY);
    ctx.restore();
  }
}

export function createBusSideTexture(
  config: BusLiveryConfig,
  loadedLogo?: HTMLImageElement | null
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  drawSideLiveryToCanvas(canvas, config, loadedLogo);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createRouteLedTexture(routeText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 92);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '900 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(routeText, 256, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
