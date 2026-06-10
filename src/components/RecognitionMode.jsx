import { useState, useRef } from 'react';
import { fileToDataURL, imageToPixels } from '../utils/imageUtils';

export default function RecognitionMode({ samples, classes, network, config }) {
  const [selected, setSelected] = useState(null); // { dataUrl, pixels, trueLabel? }
  const [result, setResult] = useState(null);     // { outputs, predicted, confidence }
  const [filterClass, setFilterClass] = useState('');
  const fileInputRef = useRef();

  function runRecognition(dataUrl, pixels, trueLabel = null) {
    if (!network) return;
    const outputs = network.predict(pixels);
    const maxIdx = outputs.indexOf(Math.max(...outputs));
    setSelected({ dataUrl, pixels, trueLabel });
    setResult({
      outputs,
      predicted: classes[maxIdx],
      confidence: outputs[maxIdx],
      maxIdx,
      correct: trueLabel !== null ? classes[maxIdx] === trueLabel : null,
    });
  }

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const dataUrl = await fileToDataURL(file);
    const pixels = await imageToPixels(dataUrl, config.imageSize);
    runRecognition(dataUrl, pixels, null);
    e.target.value = '';
  }

  function testAll() {
    // Запуск распознавания по всей выборке — показать точность
    if (!network || samples.length === 0) return;
    let correct = 0;
    for (const s of samples) {
      const out = network.predict(s.pixels);
      const idx = out.indexOf(Math.max(...out));
      if (classes[idx] === s.label) correct++;
    }
    alert(
      `Точность на обучающей выборке:\n${correct} / ${samples.length} = ${((correct / samples.length) * 100).toFixed(1)}%`
    );
  }

  if (!network) {
    return (
      <div className="no-network">
        <div className="no-network-icon">🧠</div>
        <div>Сначала обучите сеть в режиме «Обучение»</div>
      </div>
    );
  }

  const filteredSamples = filterClass
    ? samples.filter((s) => s.label === filterClass)
    : samples;

  return (
    <div className="two-col">
      {/* ---- ЛЕВАЯ КОЛОНКА: выбор изображения ---- */}
      <div className="panel panel-left">
        <h2>Выбор изображения</h2>

        <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
          + Загрузить новое изображение
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          style={{ display: 'none' }}
        />

        <button className="btn btn-demo" onClick={testAll} style={{ marginTop: 6 }}>
          📊 Проверить точность на всей выборке
        </button>

        {/* Фильтр по классу */}
        {classes.length > 0 && (
          <div className="filter-row">
            <span>Фильтр:</span>
            <button
              className={`filter-btn ${filterClass === '' ? 'active' : ''}`}
              onClick={() => setFilterClass('')}
            >
              Все
            </button>
            {classes.map((c) => (
              <button
                key={c}
                className={`filter-btn ${filterClass === c ? 'active' : ''}`}
                onClick={() => setFilterClass(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        <div className="section-title" style={{ marginTop: 4 }}>
          Из обучающей выборки ({filteredSamples.length} изобр.)
        </div>

        <div className="image-grid">
          {filteredSamples.map((s) => (
            <div
              key={s.id}
              className={`img-card selectable ${selected?.dataUrl === s.dataUrl ? 'selected' : ''}`}
              onClick={() => runRecognition(s.dataUrl, s.pixels, s.label)}
              title={s.label}
            >
              <img src={s.dataUrl} alt={s.label} />
              <div className="img-label">{s.label}</div>
            </div>
          ))}
          {filteredSamples.length === 0 && (
            <div className="empty-hint">Нет изображений</div>
          )}
        </div>
      </div>

      {/* ---- ПРАВАЯ КОЛОНКА: результат ---- */}
      <div className="panel panel-right">
        <h2>Результат распознавания</h2>

        {selected ? (
          <>
            {/* Предпросмотр выбранного изображения */}
            <div className="preview-box">
              <img
                src={selected.dataUrl}
                alt="Выбранное"
                className="preview-img"
              />
              {selected.trueLabel && (
                <div className="preview-true-label">
                  Истинный класс: <strong>{selected.trueLabel}</strong>
                </div>
              )}
            </div>

            {result && (
              <>
                {/* Результат */}
                <div className={`result-card ${result.correct === true ? 'correct' : result.correct === false ? 'wrong' : ''}`}>
                  <div className="result-main">
                    Распознан как:{' '}
                    <strong className="result-class">{result.predicted}</strong>
                  </div>
                  <div className="result-conf">
                    Уверенность: <strong>{(result.confidence * 100).toFixed(1)}%</strong>
                  </div>
                  {result.correct !== null && (
                    <div className={`result-verdict ${result.correct ? 'correct' : 'wrong'}`}>
                      {result.correct ? '✓ Верно' : '✗ Неверно'}
                    </div>
                  )}
                </div>

                {/* Выходы всех нейронов последнего слоя */}
                <div>
                  <div className="section-title">
                    Значения выходов нейронов последнего слоя ({classes.length} нейрона)
                  </div>
                  <div className="output-bars">
                    {classes.map((cls, i) => {
                      const val = result.outputs[i];
                      const isMax = i === result.maxIdx;
                      return (
                        <div key={cls} className={`bar-row ${isMax ? 'bar-max' : ''}`}>
                          <div className="bar-label">{cls}</div>
                          <div className="bar-track">
                            <div
                              className="bar-fill"
                              style={{ width: `${val * 100}%` }}
                            />
                          </div>
                          <div className="bar-value">{val.toFixed(5)}</div>
                          {isMax && <div className="bar-arrow">◀</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Веса выходного слоя */}
                <div>
                  <div className="section-title">Веса выходного слоя</div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Нейрон</th>
                          <th>Выход</th>
                          <th>Смещение</th>
                          <th>Мин. вес</th>
                          <th>Макс. вес</th>
                          <th>Ср. вес</th>
                        </tr>
                      </thead>
                      <tbody>
                        {classes.map((cls, i) => {
                          const L = network.weights.length - 1;
                          const w = network.weights[L][i];
                          const b = network.biases[L][i];
                          const mn = Math.min(...w).toFixed(4);
                          const mx = Math.max(...w).toFixed(4);
                          const avg = (w.reduce((a, x) => a + x, 0) / w.length).toFixed(4);
                          return (
                            <tr key={cls} className={i === result.maxIdx ? 'tr-highlight' : ''}>
                              <td className="td-label">{cls}</td>
                              <td className="td-mono">{result.outputs[i].toFixed(5)}</td>
                              <td>{b.toFixed(4)}</td>
                              <td className="td-neg">{mn}</td>
                              <td className="td-pos">{mx}</td>
                              <td>{avg}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Веса скрытого слоя (промежуточные) */}
                {network.weights.length >= 2 && (
                  <div>
                    <div className="section-title">
                      Промежуточные активации скрытого слоя (первые 20)
                    </div>
                    <div className="hidden-outputs">
                      {network.forward(selected.pixels)[1].slice(0, 20).map((v, i) => (
                        <div key={i} className="hidden-neuron">
                          <div className="hn-label">H{i + 1}</div>
                          <div className="hn-bar-bg">
                            <div className="hn-bar-fill" style={{ width: `${v * 100}%` }} />
                          </div>
                          <div className="hn-val">{v.toFixed(3)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <div className="select-hint">
            👈 Выберите изображение слева или загрузите новое для распознавания
          </div>
        )}
      </div>
    </div>
  );
}
