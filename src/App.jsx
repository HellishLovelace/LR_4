import { useState, useRef, useCallback } from 'react';
import { NeuralNetwork } from './nn/NeuralNetwork';
import { fileToDataURL, imageToPixels, generateDemoSamples, DEFAULT_IMAGE_SIZE } from './utils/imageUtils';
import TrainingMode from './components/TrainingMode';
import RecognitionMode from './components/RecognitionMode';

const DEFAULT_CONFIG = {
  hiddenSize: 64,
  learningRate: 0.1,
  maxError: 0.01,
  maxEpochs: 1000,
  imageSize: DEFAULT_IMAGE_SIZE,
};

function getClasses(samples) {
  return [...new Set(samples.map((s) => s.label))].sort();
}

export default function App() {
  const [tab, setTab] = useState('training');
  const [samples, setSamples] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [network, setNetwork] = useState(null);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingLog, setTrainingLog] = useState([]);
  const stopRef = useRef(false);

  // Добавить новые образцы в обучающую выборку
  const handleAddSamples = useCallback((newSamples) => {
    setSamples((prev) => [...prev, ...newSamples]);
  }, []);

  // Удалить образец по id
  const handleRemoveSample = useCallback((id) => {
    setSamples((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Сгенерировать демонстрационные данные
  const handleGenerateDemo = useCallback(() => {
    const demo = generateDemoSamples(config.imageSize, 10);
    setSamples(demo);
    setNetwork(null);
    setTrainingLog([]);
  }, [config.imageSize]);

  // Основной алгоритм обучения — обратное распространение ошибки
  const handleTrain = useCallback(async () => {
    const currentSamples = samples;
    const classes = getClasses(currentSamples);

    if (currentSamples.length < 2 || classes.length < 2) return;

    const inputSize = config.imageSize * config.imageSize;
    const outputSize = classes.length;
    const layerSizes = [inputSize, config.hiddenSize, outputSize];

    // Создаём новую сеть и инициализируем случайные веса
    const nn = new NeuralNetwork(layerSizes);
    setNetwork(nn);
    setIsTraining(true);
    setTrainingLog([]);
    stopRef.current = false;

    // Подготовка обучающей выборки с one-hot кодированием меток
    const trainingSet = currentSamples.map((s) => ({
      input: s.pixels,
      target: classes.map((c) => (c === s.label ? 1 : 0)),
    }));

    const log = [];

    for (let epoch = 0; epoch < config.maxEpochs; epoch++) {
      if (stopRef.current) break;

      // Перемешиваем выборку перед каждой эпохой (стохастический градиентный спуск)
      const shuffled = [...trainingSet].sort(() => Math.random() - 0.5);

      // Один прогон по всей выборке — одна эпоха
      let totalError = 0;
      for (const sample of shuffled) {
        totalError += nn.trainStep(sample.input, sample.target, config.learningRate);
      }
      const avgError = totalError / shuffled.length;

      // Каждые 10 эпох обновляем UI и уступаем управление браузеру
      if (epoch % 10 === 0 || avgError < config.maxError) {
        log.push({ epoch, error: avgError });
        // Передаём ссылку на тот же объект — React не увидит изменений через ===,
        // поэтому оборачиваем в новый объект-обёртку для форсирования ре-рендера
        setNetwork((prev) => (prev === nn ? { ...nn, _tick: epoch } : nn));
        setTrainingLog([...log]);
        // Уступаем управление браузеру, чтобы UI не замерзал
        await new Promise((r) => setTimeout(r, 0));
      }

      if (avgError < config.maxError) break;
    }

    // Финальное сохранение состояния сети
    setNetwork(nn);
    setIsTraining(false);
  }, [samples, config]);

  const handleStop = useCallback(() => {
    stopRef.current = true;
  }, []);

  const classes = getClasses(samples);

  // Получить настоящий объект NeuralNetwork (network может быть оберткой)
  const realNetwork =
    network instanceof NeuralNetwork
      ? network
      : network && network.weights
      ? Object.assign(Object.create(NeuralNetwork.prototype), network)
      : null;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">
          <span className="header-icon">🧠</span>
          <span>НС обратного распространения — Распознавание изображений</span>
        </div>
        <nav className="tab-nav">
          <button
            className={`tab-btn ${tab === 'training' ? 'active' : ''}`}
            onClick={() => setTab('training')}
          >
            Обучение
          </button>
          <button
            className={`tab-btn ${tab === 'recognition' ? 'active' : ''}`}
            onClick={() => setTab('recognition')}
            disabled={!realNetwork}
            title={!realNetwork ? 'Сначала обучите сеть' : ''}
          >
            Распознавание
          </button>
        </nav>
        {realNetwork && (
          <div className="header-net-info">
            Сеть: [{realNetwork.layerSizes.join(' → ')}]
          </div>
        )}
      </header>

      <main className="app-main">
        {tab === 'training' ? (
          <TrainingMode
            samples={samples}
            classes={classes}
            config={config}
            network={realNetwork}
            isTraining={isTraining}
            trainingLog={trainingLog}
            onAddSamples={handleAddSamples}
            onRemoveSample={handleRemoveSample}
            onConfigChange={setConfig}
            onGenerateDemo={handleGenerateDemo}
            onTrain={handleTrain}
            onStop={handleStop}
          />
        ) : (
          <RecognitionMode
            samples={samples}
            classes={classes}
            network={realNetwork}
            config={config}
          />
        )}
      </main>
    </div>
  );
}
