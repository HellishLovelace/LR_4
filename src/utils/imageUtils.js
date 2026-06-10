/**
 * Утилиты для работы с изображениями.
 * Все изображения приводятся к фиксированному размеру IMAGE_SIZE×IMAGE_SIZE,
 * конвертируются в оттенки серого и нормализуются в диапазон [0, 1].
 */

/** Размер изображения по умолчанию (пикселей по каждой стороне) */
export const DEFAULT_IMAGE_SIZE = 20;

/**
 * Извлечь пиксели из canvas-элемента в виде массива [0..1].
 * Canvas уже должен быть нужного размера.
 */
export function canvasToPixels(canvas) {
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    // Формула Rec.601 для яркости: Y = 0.299R + 0.587G + 0.114B
    const gray = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    pixels.push(gray);
  }
  return pixels;
}

/**
 * Загрузить изображение из Data URL, масштабировать до targetSize×targetSize
 * и вернуть вектор серых пикселей [0..1].
 */
export function imageToPixels(dataUrl, targetSize) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      canvas.getContext('2d').drawImage(img, 0, 0, targetSize, targetSize);
      resolve(canvasToPixels(canvas));
    };
    img.src = dataUrl;
  });
}

/**
 * Прочитать файл и вернуть Data URL.
 */
export function fileToDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

/**
 * Сгенерировать демонстрационные обучающие образцы.
 * Создаёт три класса: Круг, Квадрат, Треугольник.
 * Каждый класс — numPerClass изображений с небольшим случайным шумом.
 *
 * @param {number} targetSize - размер изображения в пикселях
 * @param {number} numPerClass - количество примеров на класс
 * @returns {{ id, dataUrl, pixels, label }[]}
 */
export function generateDemoSamples(targetSize = DEFAULT_IMAGE_SIZE, numPerClass = 10) {
  const samples = [];

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = targetSize;
    c.height = targetSize;
    return c;
  }

  function addNoise(ctx, amount = 35) {
    const d = ctx.getImageData(0, 0, targetSize, targetSize);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (Math.random() - 0.5) * amount;
      d.data[i] = Math.max(0, Math.min(255, d.data[i] + n));
      d.data[i + 1] = Math.max(0, Math.min(255, d.data[i + 1] + n));
      d.data[i + 2] = Math.max(0, Math.min(255, d.data[i + 2] + n));
    }
    ctx.putImageData(d, 0, 0);
  }

  const s = targetSize;
  const shapes = [
    {
      label: 'Круг',
      draw(ctx, jx, jy) {
        ctx.beginPath();
        ctx.arc(s / 2 + jx, s / 2 + jy, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      label: 'Квадрат',
      draw(ctx, jx, jy) {
        const w = s * 0.55;
        ctx.fillRect(s / 2 - w / 2 + jx, s / 2 - w / 2 + jy, w, w);
      },
    },
    {
      label: 'Треугольник',
      draw(ctx, jx, jy) {
        ctx.beginPath();
        ctx.moveTo(s / 2 + jx, s * 0.08 + jy);
        ctx.lineTo(s * 0.08 + jx, s * 0.92 + jy);
        ctx.lineTo(s * 0.92 + jx, s * 0.92 + jy);
        ctx.closePath();
        ctx.fill();
      },
    },
  ];

  for (const { label, draw } of shapes) {
    for (let i = 0; i < numPerClass; i++) {
      const canvas = makeCanvas();
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#fff';
      const jx = (Math.random() - 0.5) * s * 0.1;
      const jy = (Math.random() - 0.5) * s * 0.1;
      draw(ctx, jx, jy);
      addNoise(ctx);
      const dataUrl = canvas.toDataURL();
      const pixels = canvasToPixels(canvas);
      samples.push({ id: `${label}_${i}_${Date.now() + Math.random()}`, dataUrl, pixels, label });
    }
  }

  return samples;
}
