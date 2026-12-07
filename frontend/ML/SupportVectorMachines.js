(() => {
  const canvas = document.querySelector('#svm-nested-chart');
  const context = canvas?.getContext('2d');
  const slopeSlider = document.querySelector('#svm-slope');
  const interceptSlider = document.querySelector('#svm-intercept');
  const slopeOutput = document.querySelector('#svm-slope-value');
  const interceptOutput = document.querySelector('#svm-intercept-value');
  const equationOutput = document.querySelector('#svm-equation');
  const errorsOutput = document.querySelector('#svm-errors');
  const errorRateOutput = document.querySelector('#svm-error-rate');
  const resetButton = document.querySelector('#svm-reset');
  if (!canvas || !context || !slopeSlider || !interceptSlider || !resetButton) return;

  const pointCount = 28;
  const colors = { inner: '#4285F4', outer: '#BC4639', ink: '#5C2018' };
  const points = createNestedData();
  let width = 0;
  let height = 0;

  function createNestedData() {
    let seed = 24817;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const createRing = (group, radiusMin, radiusMax) => Array.from({ length: pointCount }, (_, index) => {
      const angle = (index / pointCount) * Math.PI * 2 + (random() - 0.5) * 0.16;
      const radius = radiusMin + random() * (radiusMax - radiusMin);
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, group };
    });
    return [
      ...createRing('inner', 0.38, 1.08),
      ...createRing('outer', 2.12, 2.85)
    ];
  }

  function getBoundaryEnds(slope, intercept, min, max) {
    const candidates = [];
    const add = (x, y) => {
      if (x < min - 1e-6 || x > max + 1e-6 || y < min - 1e-6 || y > max + 1e-6) return;
      if (!candidates.some((point) => Math.abs(point.x - x) < 1e-5 && Math.abs(point.y - y) < 1e-5)) candidates.push({ x, y });
    };
    if (Math.abs(slope) < 1e-8) {
      if (intercept >= min && intercept <= max) return [{ x: min, y: intercept }, { x: max, y: intercept }];
      return [];
    }
    add(min, slope * min + intercept);
    add(max, slope * max + intercept);
    add((min - intercept) / slope, min);
    add((max - intercept) / slope, max);
    return candidates.slice(0, 2);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    update();
  }

  function draw(slope, intercept) {
    const min = -3.5;
    const max = 3.5;
    const padding = { left: 42, right: 14, top: 16, bottom: 30 };
    const availableWidth = width - padding.left - padding.right;
    const availableHeight = height - padding.top - padding.bottom;
    const plotSize = Math.min(availableWidth, availableHeight);
    const left = padding.left + (availableWidth - plotSize) / 2;
    const top = padding.top + (availableHeight - plotSize) / 2;
    const xFor = (x) => left + ((x - min) / (max - min)) * plotSize;
    const yFor = (y) => top + ((max - y) / (max - min)) * plotSize;

    context.clearRect(0, 0, width, height);
    context.font = '11px Ubuntu, sans-serif';
    context.textBaseline = 'middle';
    context.lineWidth = 1;
    for (let tick = -3; tick <= 3; tick += 1) {
      const x = xFor(tick);
      const y = yFor(tick);
      context.strokeStyle = tick === 0 ? '#B9A69C' : '#E7C7C1';
      context.lineWidth = tick === 0 ? 1.5 : 1;
      context.beginPath(); context.moveTo(x, top); context.lineTo(x, top + plotSize); context.stroke();
      context.beginPath(); context.moveTo(left, y); context.lineTo(left + plotSize, y); context.stroke();
      context.fillStyle = '#64504C';
      context.textAlign = 'center'; context.fillText(String(tick), x, top + plotSize + 15);
      context.textAlign = 'right'; context.fillText(String(tick), left - 8, y);
    }

    const boundary = getBoundaryEnds(slope, intercept, min, max);
    if (boundary.length === 2) {
      context.save();
      context.beginPath();
      context.moveTo(xFor(boundary[0].x), yFor(boundary[0].y));
      context.lineTo(xFor(boundary[1].x), yFor(boundary[1].y));
      context.strokeStyle = colors.ink;
      context.lineWidth = 3.2;
      context.lineCap = 'round';
      context.shadowColor = 'rgba(92, 32, 24, 0.32)';
      context.shadowBlur = 4;
      context.stroke();
      context.restore();
    }

    let errors = 0;
    points.forEach((point) => {
      const predictedGroup = point.y > slope * point.x + intercept ? 'inner' : 'outer';
      const misclassified = predictedGroup !== point.group;
      if (misclassified) errors += 1;
      const x = xFor(point.x);
      const y = yFor(point.y);
      const radius = 5.4;

      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = colors[point.group];
      context.fill();
      context.strokeStyle = colors.ink;
      context.lineWidth = 1.15;
      context.stroke();

      if (misclassified) {
        context.beginPath();
        context.arc(x, y, radius + 3.8, 0, Math.PI * 2);
        context.setLineDash([2.5, 2.5]);
        context.strokeStyle = colors.ink;
        context.lineWidth = 1.5;
        context.stroke();
        context.setLineDash([]);
      }
    });
    return errors;
  }

  function update() {
    const slope = Number(slopeSlider.value);
    const intercept = Number(interceptSlider.value);
    const errors = draw(slope, intercept);
    const slopeText = slope.toFixed(1);
    const interceptText = intercept.toFixed(1);
    const total = points.length;

    slopeOutput.value = slopeText;
    slopeOutput.textContent = slopeText;
    interceptOutput.value = interceptText;
    interceptOutput.textContent = interceptText;
    equationOutput.value = `y = ${slopeText}x ${intercept < 0 ? '−' : '+'} ${Math.abs(intercept).toFixed(1)}`;
    equationOutput.textContent = equationOutput.value;
    errorsOutput.textContent = `${errors} / ${total}`;
    errorRateOutput.textContent = `${Math.round((errors / total) * 100)}%`;
    canvas.setAttribute('aria-label', `Nested classes with a linear boundary of slope ${slopeText} and y-intercept ${interceptText}; ${errors} of ${total} points are misclassified.`);
  }

  slopeSlider.addEventListener('input', update);
  interceptSlider.addEventListener('input', update);
  resetButton.addEventListener('click', () => {
    slopeSlider.value = '0';
    interceptSlider.value = '0';
    update();
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas.parentElement);
  else window.addEventListener('resize', resize);
  resize();
})();
