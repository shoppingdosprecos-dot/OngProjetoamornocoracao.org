import { FIELD_LIMITS } from '../types/aid';

export interface CompressedPhotoResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

const TARGET_MAX_CHARS = FIELD_LIMITS.PHOTO_MAX_CHARS - 20000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao carregar a imagem selecionada.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Formato de imagem não suportado. Use foto JPG, PNG ou WebP.'));
    img.src = src;
  });
}

export async function compressDocumentPhoto(file: File): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor, selecione um arquivo de imagem (JPG, PNG ou WebP).');
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error('A foto selecionada ultrapassa 20 MB. Tente uma imagem menor.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não suporta processamento de imagem.');
  }

  let maxDimension = 1280;
  let quality = 0.82;
  let outputDataUrl = '';
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  for (let attempt = 0; attempt < 6; attempt++) {
    const ratio = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    targetWidth = Math.max(1, Math.round(img.naturalWidth * ratio));
    targetHeight = Math.max(1, Math.round(img.naturalHeight * ratio));

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    outputDataUrl = canvas.toDataURL('image/jpeg', quality);
    if (outputDataUrl.length <= TARGET_MAX_CHARS) {
      break;
    }

    maxDimension = Math.round(maxDimension * 0.82);
    quality = Math.max(0.5, quality - 0.08);
  }

  if (!outputDataUrl || outputDataUrl.length > FIELD_LIMITS.PHOTO_MAX_CHARS) {
    throw new Error('Não foi possível compactar a foto suficientemente. Tire uma foto mais próxima.');
  }

  const approxBytes = Math.round((outputDataUrl.length * 3) / 4);
  return {
    dataUrl: outputDataUrl,
    sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
    width: targetWidth,
    height: targetHeight,
  };
}
