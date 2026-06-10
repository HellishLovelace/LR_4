/**
 * Многослойная нейронная сеть с алгоритмом обратного распространения ошибки.
 *
 * Архитектура: входной слой → скрытые слои → выходной слой
 * Функция активации: сигмоид σ(x) = 1 / (1 + e^(-x))
 * Функция ошибки: MSE = (1/n) Σ (target - output)²
 */
export class NeuralNetwork {
  /**
   * @param {number[]} layerSizes - размеры слоёв, например [400, 64, 3]
   *   означает: 400 входов, 64 нейрона в скрытом, 3 выхода
   */
  constructor(layerSizes) {
    this.layerSizes = layerSizes;
    this.weights = [];
    this.biases = [];
    this._initWeights();
  }

  /** Инициализация весов методом Glorot (Xavier) */
  _initWeights() {
    this.weights = [];
    this.biases = [];
    for (let l = 0; l < this.layerSizes.length - 1; l++) {
      const nIn = this.layerSizes[l];
      const nOut = this.layerSizes[l + 1];
      // Масштаб Glorot: sqrt(2 / (nIn + nOut))
      const scale = Math.sqrt(2.0 / (nIn + nOut));
      this.weights.push(
        Array.from({ length: nOut }, () =>
          Array.from({ length: nIn }, () => (Math.random() * 2 - 1) * scale)
        )
      );
      // Смещения (bias) инициализируются нулями
      this.biases.push(Array.from({ length: nOut }, () => 0));
    }
  }

  /** Сигмоидальная функция активации: σ(x) = 1 / (1 + e^(-x)) */
  _sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  /**
   * Производная сигмоида, выраженная через выход: σ'(a) = a * (1 - a)
   * Используется в алгоритме обратного распространения.
   */
  _dsigmoid(a) {
    return a * (1 - a);
  }

  /**
   * Прямой проход (forward pass).
   * Вычисляет активации всех нейронов для данного входа.
   *
   * @param {number[]} input - входной вектор (пиксели изображения)
   * @returns {number[][]} activations - активации каждого слоя
   */
  forward(input) {
    const activations = [input.slice()];
    let a = input;

    for (let l = 0; l < this.weights.length; l++) {
      const W = this.weights[l];
      const b = this.biases[l];
      const nextA = new Array(W.length);

      for (let j = 0; j < W.length; j++) {
        // z_j = b_j + Σ_k (w_jk * a_k)
        let z = b[j];
        for (let k = 0; k < a.length; k++) {
          z += W[j][k] * a[k];
        }
        // a_j = σ(z_j)
        nextA[j] = this._sigmoid(z);
      }

      a = nextA;
      activations.push(a);
    }

    return activations;
  }

  /**
   * Один шаг обучения методом обратного распространения ошибки.
   *
   * Алгоритм:
   * 1. Прямой проход: вычислить активации всех слоёв
   * 2. Вычислить δ выходного слоя: δ_L = (t - a_L) * σ'(a_L)
   * 3. Обратный проход: δ_l = (W_{l+1}^T * δ_{l+1}) * σ'(a_l)
   * 4. Обновить веса: W_l += η * δ_l * a_{l-1}^T
   *
   * @param {number[]} input - входной вектор
   * @param {number[]} target - целевой (one-hot) вектор
   * @param {number} lr - скорость обучения η
   * @returns {number} MSE для данного примера
   */
  trainStep(input, target, lr) {
    const activations = this.forward(input);
    const L = this.weights.length;
    const deltas = new Array(L);

    // --- Шаг 2: дельта выходного слоя ---
    const output = activations[L];
    deltas[L - 1] = output.map((a, j) => (target[j] - a) * this._dsigmoid(a));

    // --- Шаг 3: обратный проход по скрытым слоям ---
    for (let l = L - 2; l >= 0; l--) {
      const W_next = this.weights[l + 1];
      const delta_next = deltas[l + 1];
      const a = activations[l + 1];

      deltas[l] = a.map((aj, j) => {
        let sum = 0;
        for (let k = 0; k < delta_next.length; k++) {
          sum += W_next[k][j] * delta_next[k];
        }
        return sum * this._dsigmoid(aj);
      });
    }

    // --- Шаг 4: обновление весов и смещений ---
    for (let l = 0; l < L; l++) {
      const a_prev = activations[l];
      const delta = deltas[l];
      const W = this.weights[l];
      const b = this.biases[l];

      for (let j = 0; j < W.length; j++) {
        for (let k = 0; k < W[j].length; k++) {
          W[j][k] += lr * delta[j] * a_prev[k];
        }
        b[j] += lr * delta[j];
      }
    }

    // Возвращаем MSE для данного примера
    return output.reduce((sum, a, j) => sum + (target[j] - a) ** 2, 0) / output.length;
  }

  /**
   * Предсказание класса для входного изображения.
   * @param {number[]} input - вектор пикселей
   * @returns {number[]} - выходной вектор (активации последнего слоя)
   */
  predict(input) {
    const activations = this.forward(input);
    return activations[activations.length - 1];
  }

  /** Сериализация сети в JSON для сохранения */
  toJSON() {
    return {
      layerSizes: this.layerSizes,
      weights: this.weights.map(layer => layer.map(row => [...row])),
      biases: this.biases.map(layer => [...layer]),
    };
  }

  /** Восстановление сети из JSON */
  static fromJSON(data) {
    const nn = new NeuralNetwork(data.layerSizes);
    nn.weights = data.weights.map(layer => layer.map(row => [...row]));
    nn.biases = data.biases.map(layer => [...layer]);
    return nn;
  }
}
