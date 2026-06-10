import { useRef, useEffect } from 'react';

/**
 * Визуализация весов нейронной сети в виде тепловых карт.
 *
 * Для каждого нейрона выходного слоя отображается матрица весов
 * входного слоя в виде изображения: синий = отрицательный вес,
 * красный = положительный, чёрный = около нуля.
 */
export default function WeightsViewer({ network, classes, imageSize }) {
  const canvasRef = useRef();

  useEffect(() => {
    if (!network || !canvasRef.current || classes.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const n = classes.length;
    const cellSize = 80; // размер ячейки для одного нейрона
    const padding = 8;
    const labelH = 18;

    canvas.width = n * (cellSize + padding) + padding;
    canvas.height = cellSize + labelH + padding * 2;

    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Берём веса ПОСЛЕДНЕГО слоя (выходного)
    const outputWeights = network.weights[network.weights.length - 1];

    outputWeights.forEach((neuronWeights, i) => {
      // Нормализуем веса нейрона в диапазон [-1, 1]
      let wMax = 0;
      for (const w of neuronWeights) {
        if (Math.abs(w) > wMax) wMax = Math.abs(w);
      }
      wMax = wMax || 1;

      // Создаём ImageData размером imageSize×imageSize
      const sz = imageSize;
      const imgData = ctx.createImageData(sz, sz);

      for (let p = 0; p < Math.min(neuronWeights.length, sz * sz); p++) {
        const norm = neuronWeights[p] / wMax; // [-1, 1]
        let r, g, b;
        if (norm > 0) {
          // Положительный: от чёрного к красному
          r = Math.floor(norm * 220);
          g = 0;
          b = 0;
        } else {
          // Отрицательный: от чёрного к синему
          r = 0;
          g = 0;
          b = Math.floor(-norm * 220);
        }
        imgData.data[p * 4] = r;
        imgData.data[p * 4 + 1] = g;
        imgData.data[p * 4 + 2] = b;
        imgData.data[p * 4 + 3] = 255;
      }

      // Рисуем через временный canvas для масштабирования
      const tmp = document.createElement('canvas');
      tmp.width = sz;
      tmp.height = sz;
      tmp.getContext('2d').putImageData(imgData, 0, 0);

      const x = padding + i * (cellSize + padding);
      const y = padding + labelH;

      // Метка класса
      ctx.fillStyle = '#9eb4cc';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(classes[i], x + cellSize / 2, padding + labelH - 4);

      // Тепловая карта
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, x, y, cellSize, cellSize);

      // Рамка
      ctx.strokeStyle = '#2a2a4a';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellSize, cellSize);
    });

    // Легенда
    const lx = canvas.width - 110;
    const ly = padding + labelH + cellSize - 20;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f66';
    ctx.fillText('■ положит.', lx, ly);
    ctx.fillStyle = '#66f';
    ctx.fillText('■ отрицат.', lx, ly + 13);
  }, [network, classes, imageSize]);

  return (
    <div>
      <div className="section-title">
        Тепловые карты весов выходного слоя
        <span className="section-hint">(красный = +, синий = −)</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <canvas
          ref={canvasRef}
          style={{
            borderRadius: '8px',
            border: '1px solid var(--border)',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
}
