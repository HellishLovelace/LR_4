import { useRef, useEffect } from 'react';

/**
 * График изменения ошибки (MSE) в процессе обучения.
 * Рисуется на HTML Canvas без внешних библиотек.
 */
export default function ErrorChart({ data }) {
  const canvasRef = useRef();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length < 2) return;

    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 24, right: 16, bottom: 32, left: 64 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    ctx.clearRect(0, 0, W, H);

    // Фон
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, W, H);

    const errors = data.map(d => d.error);
    const epochs = data.map(d => d.epoch);
    const maxErr = Math.max(...errors);
    const minErr = Math.min(...errors);
    const errRange = maxErr - minErr || 1e-9;
    const maxEpoch = Math.max(...epochs) || 1;

    // Горизонтальные линии сетки
    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
      const y = pad.top + (plotH * i) / gridLines;
      const val = maxErr - (errRange * i) / gridLines;

      ctx.strokeStyle = '#1e1e3a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#666688';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(4), pad.left - 6, y + 4);
    }

    // Вертикальные метки оси X
    const xSteps = 4;
    for (let i = 0; i <= xSteps; i++) {
      const x = pad.left + (plotW * i) / xSteps;
      const epoch = Math.round((maxEpoch * i) / xSteps);
      ctx.fillStyle = '#666688';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(epoch, x, H - 6);
    }

    // Подпись осей
    ctx.fillStyle = '#888aaa';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Эпоха', W / 2, H - 0);

    ctx.save();
    ctx.translate(12, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('MSE', 0, 0);
    ctx.restore();

    // Линия графика
    ctx.strokeStyle = '#4fc3f7';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    data.forEach((d, i) => {
      const x = pad.left + (d.epoch / maxEpoch) * plotW;
      const y = pad.top + (1 - (d.error - minErr) / errRange) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Последняя точка — выделить
    const last = data[data.length - 1];
    const lx = pad.left + (last.epoch / maxEpoch) * plotW;
    const ly = pad.top + (1 - (last.error - minErr) / errRange) * plotH;
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fill();

    // Подпись последнего значения
    ctx.fillStyle = '#4fc3f7';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(last.error.toFixed(5), lx + 6, ly - 4);
  }, [data]);

  return (
    <div>
      <div className="section-title">График ошибки обучения</div>
      <canvas
        ref={canvasRef}
        width={520}
        height={200}
        style={{
          width: '100%',
          height: '200px',
          borderRadius: '8px',
          border: '1px solid var(--border)',
        }}
      />
    </div>
  );
}
