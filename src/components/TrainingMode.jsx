import { useState, useRef } from 'react';
import { fileToDataURL, imageToPixels } from '../utils/imageUtils';
import ErrorChart from './ErrorChart';
import WeightsViewer from './WeightsViewer';

export default function TrainingMode({
  samples,
  classes,
  config,
  network,
  isTraining,
  trainingLog,
  onAddSamples,
  onRemoveSample,
  onConfigChange,
  onGenerateDemo,
  onTrain,
  onStop,
}) {
  const [newLabel, setNewLabel] = useState('');
  const fileInputRef = useRef();

  async function handleFileUpload(e) {
    const label = newLabel.trim();
    if (!label) {
      alert('Введите метку класса перед загрузкой изображений');
      return;
    }
    const files = Array.from(e.target.files);
    const newSamples = await Promise.all(
      files.map(async (file) => {
        const dataUrl = await fileToDataURL(file);
        const pixels = await imageToPixels(dataUrl, config.imageSize);
        return { id: `${Date.now()}_${Math.random()}`, dataUrl, pixels, label };
      })
    );
    onAddSamples(newSamples);
    e.target.value = '';
  }

  const lastLog = trainingLog[trainingLog.length - 1];
  const classCounts = classes.map((c) => ({
    label: c,
    count: samples.filter((s) => s.label === c).length,
  }));
  const canTrain = samples.length >= 2 && classes.length >= 2 && !isTraining;

  return (
    <div className="two-col">
      {/* ---- ЛЕВАЯ КОЛОНКА: обучающая выборка ---- */}
      <div className="panel panel-left">
        <h2>Обучающая выборка</h2>

        {/* Загрузка изображений */}
        <div className="upload-box">
          <input
            className="text-input"
            type="text"
            placeholder="Метка класса (напр.: кошка)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          />
          <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            + Добавить изображения
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>

        {/* Кнопка демо-данных */}
        <button className="btn btn-demo" onClick={onGenerateDemo} disabled={isTraining}>
          ⚡ Сгенерировать демо-данные (круг / квадрат / треугольник)
        </button>

        {/* Сводка по классам */}
        {classes.length > 0 && (
          <div className="class-chips">
            {classCounts.map((c) => (
              <div key={c.label} className="chip">
                <span className="chip-label">{c.label}</span>
                <span className="chip-count">{c.count}</span>
              </div>
            ))}
            <div className="chip chip-total">Всего: {samples.length}</div>
          </div>
        )}

        {/* Сетка изображений */}
        <div className="image-grid">
          {samples.map((s) => (
            <div key={s.id} className="img-card">
              <img src={s.dataUrl} alt={s.label} />
              <div className="img-label">{s.label}</div>
              <button
                className="img-remove"
                title="Удалить"
                onClick={() => onRemoveSample(s.id)}
              >
                ×
              </button>
            </div>
          ))}
          {samples.length === 0 && (
            <div className="empty-hint">
              Загрузите изображения или нажмите «Сгенерировать демо-данные»
            </div>
          )}
        </div>
      </div>

      {/* ---- ПРАВАЯ КОЛОНКА: настройки и обучение ---- */}
      <div className="panel panel-right">
        <h2>Настройки сети и обучение</h2>

        {/* Конфигурация */}
        <div className="config-box">
          <div className="config-grid">
            <label className="config-item">
              <span>Нейронов в скрытом слое</span>
              <input
                type="number"
                min="2"
                max="512"
                value={config.hiddenSize}
                disabled={isTraining}
                onChange={(e) =>
                  onConfigChange((p) => ({ ...p, hiddenSize: +e.target.value }))
                }
              />
            </label>
            <label className="config-item">
              <span>Скорость обучения (η)</span>
              <input
                type="number"
                step="0.01"
                min="0.001"
                max="2"
                value={config.learningRate}
                disabled={isTraining}
                onChange={(e) =>
                  onConfigChange((p) => ({ ...p, learningRate: +e.target.value }))
                }
              />
            </label>
            <label className="config-item">
              <span>Порог ошибки (MSE)</span>
              <input
                type="number"
                step="0.001"
                min="0.0001"
                max="1"
                value={config.maxError}
                disabled={isTraining}
                onChange={(e) =>
                  onConfigChange((p) => ({ ...p, maxError: +e.target.value }))
                }
              />
            </label>
            <label className="config-item">
              <span>Максимум эпох</span>
              <input
                type="number"
                min="1"
                max="50000"
                value={config.maxEpochs}
                disabled={isTraining}
                onChange={(e) =>
                  onConfigChange((p) => ({ ...p, maxEpochs: +e.target.value }))
                }
              />
            </label>
            <label className="config-item">
              <span>Размер пикселя (N×N)</span>
              <input
                type="number"
                min="5"
                max="64"
                value={config.imageSize}
                disabled={isTraining || samples.length > 0}
                onChange={(e) =>
                  onConfigChange((p) => ({ ...p, imageSize: +e.target.value }))
                }
              />
            </label>
          </div>

          <div className="arch-badge">
            Архитектура НС:&nbsp;
            <strong>
              [{config.imageSize * config.imageSize}]&nbsp;→&nbsp;[{config.hiddenSize}]&nbsp;→&nbsp;
              [{classes.length > 0 ? classes.length : '?'}]
            </strong>
            &nbsp;(входы → скрытый → выходы)
          </div>
        </div>

        {/* Управление обучением */}
        <div className="train-controls">
          {!isTraining ? (
            <button className="btn btn-primary" onClick={onTrain} disabled={!canTrain}>
              ▶ Начать обучение
            </button>
          ) : (
            <button className="btn btn-danger" onClick={onStop}>
              ⏹ Остановить
            </button>
          )}
          {!canTrain && !isTraining && (
            <span className="train-hint">
              {samples.length < 2
                ? 'Нужно минимум 2 изображения'
                : classes.length < 2
                ? 'Нужно минимум 2 разных класса'
                : ''}
            </span>
          )}
        </div>

        {/* Текущий статус */}
        {trainingLog.length > 0 && (
          <div className="status-row">
            <div className="status-chip">Эпоха: {lastLog?.epoch}</div>
            <div className="status-chip">MSE: {lastLog?.error?.toFixed(6)}</div>
            {!isTraining && <div className="status-chip done">✓ Обучение завершено</div>}
          </div>
        )}

        {/* График ошибки */}
        {trainingLog.length > 1 && <ErrorChart data={trainingLog} />}

        {/* Тепловые карты весов */}
        {network && classes.length > 0 && (
          <WeightsViewer
            network={network}
            classes={classes}
            imageSize={config.imageSize}
          />
        )}

        {/* Таблица весов (сводная) */}
        {network && classes.length > 0 && (
          <div>
            <div className="section-title">Текущие веса выходного слоя (сводка)</div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Нейрон (класс)</th>
                    <th>Смещение</th>
                    <th>Мин. вес</th>
                    <th>Макс. вес</th>
                    <th>Ср. вес</th>
                    <th>|Веса|</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((cls, i) => {
                    const L = network.weights.length - 1;
                    const w = network.weights[L][i];
                    const b = network.biases[L][i];
                    const mn = Math.min(...w);
                    const mx = Math.max(...w);
                    const avg = w.reduce((a, x) => a + x, 0) / w.length;
                    return (
                      <tr key={cls}>
                        <td className="td-label">{cls}</td>
                        <td>{b.toFixed(4)}</td>
                        <td className="td-neg">{mn.toFixed(4)}</td>
                        <td className="td-pos">{mx.toFixed(4)}</td>
                        <td>{avg.toFixed(4)}</td>
                        <td>{w.length}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Протокол обучения */}
        {trainingLog.length > 0 && (
          <div>
            <div className="section-title">Протокол обучения (последние 100 записей)</div>
            <div className="table-wrap log-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Эпоха</th>
                    <th>MSE</th>
                  </tr>
                </thead>
                <tbody>
                  {trainingLog.slice(-100).map((entry, idx) => (
                    <tr key={idx}>
                      <td className="td-dim">{trainingLog.length - 100 + idx + 1 > 0 ? trainingLog.length - 100 + idx + 1 : idx + 1}</td>
                      <td>{entry.epoch}</td>
                      <td className="td-mono">{entry.error.toFixed(6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
