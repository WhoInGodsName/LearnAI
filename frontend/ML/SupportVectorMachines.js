(() => {
  const overviewCanvas = document.querySelector('#svm-overview-chart');
  const overviewContext = overviewCanvas?.getContext('2d');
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

  const kernelCanvas = document.querySelector('#svm-kernel-chart');
  const kernelContext = kernelCanvas?.getContext('2d');
  const kernelSlider = document.querySelector('#svm-kernel-progress');
  const kernelProgressOutput = document.querySelector('#svm-kernel-progress-value');
  const kernelEquationOutput = document.querySelector('#svm-kernel-equation');
  const kernelFormulaOutput = document.querySelector('#svm-kernel-formula');
  const kernelGapOutput = document.querySelector('#svm-kernel-gap');
  const svrCanvas = document.querySelector('#svr-chart');
  const svrContext = svrCanvas?.getContext('2d');
  const svrSlider = document.querySelector('#svr-epsilon');
  const svrEpsilonOutput = document.querySelector('#svr-epsilon-value');
  const svrEquationOutput = document.querySelector('#svr-equation');
  const svrSupportCount = document.querySelector('#svr-support-count');
  const svrWithinCount = document.querySelector('#svr-within-count');

  const pointCount = 28;
  const colors = { inner: '#4285F4', outer: '#BC4639', ink: '#5C2018' };
  const points = createNestedData();
  let width = 0;
  let height = 0;
  let kernelWidth = 0;
  let kernelHeight = 0;
  let overviewWidth = 0;
  let overviewHeight = 0;
  let svrWidth = 0;
  let svrHeight = 0;

  const overviewPoints = [
    { x: -2, y: -1.73, group: 'inner', support: true },
    { x: 0, y: -0.63, group: 'inner', support: true },
    { x: -3, y: -2.8, group: 'inner' },
    { x: -2.5, y: -2.4, group: 'inner' },
    { x: -1.5, y: -2.2, group: 'inner' },
    { x: -0.8, y: -2.1, group: 'inner' },
    { x: 0.8, y: -1.8, group: 'inner' },
    { x: 1.7, y: -1.2, group: 'inner' },
    { x: 2.6, y: -0.6, group: 'inner' },
    { x: 3, y: -0.2, group: 'inner' },
    { x: -2.8, y: -1.9, group: 'inner' },
    { x: 2.9, y: -1.4, group: 'inner' },
    { x: 0, y: 0.63, group: 'outer', support: true },
    { x: 2, y: 1.73, group: 'outer', support: true },
    { x: -3, y: -0.5, group: 'outer' },
    { x: -2.6, y: 0.2, group: 'outer' },
    { x: -1.7, y: 0.7, group: 'outer' },
    { x: -0.8, y: 1.5, group: 'outer' },
    { x: 0.8, y: 1.8, group: 'outer' },
    { x: 1.6, y: 2.4, group: 'outer' },
    { x: 2.5, y: 2.4, group: 'outer' },
    { x: 3, y: 3, group: 'outer' },
    { x: -2.9, y: 1.7, group: 'outer' },
    { x: 2.8, y: 0.8, group: 'outer' }
  ];

  const svrPoints = [
    { x: -3.1, residual: -1.15 }, { x: -2.8, residual: -0.82 },
    { x: -2.4, residual: -0.48 }, { x: -2.0, residual: 0.32 },
    { x: -1.7, residual: 0.74 }, { x: -1.3, residual: -0.22 },
    { x: -1.0, residual: 0.18 }, { x: -0.6, residual: 0.92 },
    { x: -0.2, residual: -0.58 }, { x: 0.2, residual: 0.45 },
    { x: 0.5, residual: 1.36 }, { x: 0.9, residual: -0.94 },
    { x: 1.2, residual: 0.18 }, { x: 1.5, residual: 0.78 },
    { x: 1.9, residual: -0.44 }, { x: 2.2, residual: 1.58 },
    { x: 2.6, residual: -1.32 }, { x: 2.9, residual: 0.88 },
    { x: 3.2, residual: 1.3 }
  ];

  function resizeOverview() {
    if (!overviewCanvas || !overviewContext) return;
    const rect = overviewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    overviewWidth = rect.width;
    overviewHeight = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    overviewCanvas.width = Math.round(overviewWidth * dpr);
    overviewCanvas.height = Math.round(overviewHeight * dpr);
    overviewContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawOverview();
  }

  function drawOverview() {
    if (!overviewContext || !overviewWidth || !overviewHeight) return;
    const context = overviewContext;
    const min = -3.5;
    const max = 3.5;
    const padding = { left: 42, right: 14, top: 16, bottom: 30 };
    const availableWidth = overviewWidth - padding.left - padding.right;
    const availableHeight = overviewHeight - padding.top - padding.bottom;
    const plotSize = Math.min(availableWidth, availableHeight);
    const left = padding.left + (availableWidth - plotSize) / 2;
    const top = padding.top + (availableHeight - plotSize) / 2;
    const xFor = (x) => left + ((x - min) / (max - min)) * plotSize;
    const yFor = (y) => top + ((max - y) / (max - min)) * plotSize;

    context.clearRect(0, 0, overviewWidth, overviewHeight);
    context.font = '11px Ubuntu, sans-serif';
    context.textBaseline = 'middle';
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

    const drawBoundary = (offset, color, lineWidth, dashed = false) => {
      context.beginPath();
      context.moveTo(xFor(min), yFor(0.55 * min + offset));
      context.lineTo(xFor(max), yFor(0.55 * max + offset));
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.setLineDash(dashed ? [7, 5] : []);
      context.stroke();
      context.setLineDash([]);
    };

    drawBoundary(-0.63, 'rgba(92, 32, 24, 0.7)', 1.7, true);
    drawBoundary(0.63, 'rgba(92, 32, 24, 0.7)', 1.7, true);
    context.save();
    context.lineCap = 'round';
    context.shadowColor = 'rgba(92, 32, 24, 0.25)';
    context.shadowBlur = 4;
    drawBoundary(0, colors.ink, 3.2);
    context.restore();

    overviewPoints.forEach((point) => {
      const x = xFor(point.x);
      const y = yFor(point.y);
      const radius = 5.5;
      if (point.support) {
        context.beginPath();
        context.arc(x, y, radius + 4, 0, Math.PI * 2);
        context.strokeStyle = colors.ink;
        context.lineWidth = 2;
        context.stroke();
      }
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = colors[point.group];
      context.fill();
      context.strokeStyle = colors.ink;
      context.lineWidth = 1.15;
      context.stroke();
    });
  }

  function resizeSVR() {
    if (!svrCanvas || !svrContext) return;
    const rect = svrCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    svrWidth = rect.width;
    svrHeight = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    svrCanvas.width = Math.round(svrWidth * dpr);
    svrCanvas.height = Math.round(svrHeight * dpr);
    svrContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateSVR();
  }

  function updateSVR() {
    if (!svrCanvas || !svrContext || !svrSlider || !svrWidth || !svrHeight) return;
    const epsilon = Number(svrSlider.value);
    const context = svrContext;
    const min = -3.5;
    const max = 3.5;
    const padding = { left: 42, right: 14, top: 16, bottom: 30 };
    const availableWidth = svrWidth - padding.left - padding.right;
    const availableHeight = svrHeight - padding.top - padding.bottom;
    const plotSize = Math.min(availableWidth, availableHeight);
    const left = padding.left + (availableWidth - plotSize) / 2;
    const top = padding.top + (availableHeight - plotSize) / 2;
    const xFor = (x) => left + ((x - min) / (max - min)) * plotSize;
    const yFor = (y) => top + ((max - y) / (max - min)) * plotSize;
    const model = (x) => 0.62 * x + 0.1;

    context.clearRect(0, 0, svrWidth, svrHeight);
    context.fillStyle = 'rgba(66, 133, 244, 0.12)';
    context.beginPath();
    context.moveTo(xFor(min), yFor(model(min) + epsilon));
    context.lineTo(xFor(max), yFor(model(max) + epsilon));
    context.lineTo(xFor(max), yFor(model(max) - epsilon));
    context.lineTo(xFor(min), yFor(model(min) - epsilon));
    context.closePath();
    context.fill();

    context.font = '11px Ubuntu, sans-serif';
    context.textBaseline = 'middle';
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

    [-1, 1].forEach((side) => {
      context.beginPath();
      context.moveTo(xFor(min), yFor(model(min) + side * epsilon));
      context.lineTo(xFor(max), yFor(model(max) + side * epsilon));
      context.strokeStyle = 'rgba(31, 95, 201, 0.8)';
      context.lineWidth = 1.7;
      context.setLineDash([6, 5]);
      context.stroke();
      context.setLineDash([]);
    });

    context.save();
    context.beginPath();
    context.moveTo(xFor(min), yFor(model(min)));
    context.lineTo(xFor(max), yFor(model(max)));
    context.strokeStyle = colors.ink;
    context.lineWidth = 3.2;
    context.lineCap = 'round';
    context.shadowColor = 'rgba(92, 32, 24, 0.28)';
    context.shadowBlur = 4;
    context.stroke();
    context.restore();

    let supportCount = 0;
    svrPoints.forEach((point) => {
      const predicted = model(point.x);
      const y = predicted + point.residual;
      const isSupport = Math.abs(point.residual) >= epsilon;
      if (isSupport) {
        supportCount += 1;
        context.beginPath();
        context.arc(xFor(point.x), yFor(y), 9, 0, Math.PI * 2);
        context.strokeStyle = colors.ink;
        context.lineWidth = 2;
        context.stroke();
      }
      context.beginPath();
      context.arc(xFor(point.x), yFor(y), 5.3, 0, Math.PI * 2);
      context.fillStyle = colors.inner;
      context.fill();
      context.strokeStyle = colors.ink;
      context.lineWidth = 1.1;
      context.stroke();
    });

    const withinCount = svrPoints.length - supportCount;
    const epsilonText = epsilon.toFixed(1);
    if (svrEpsilonOutput) {
      svrEpsilonOutput.value = epsilonText;
      svrEpsilonOutput.textContent = epsilonText;
    }
    if (svrEquationOutput) {
      const equation = `y = 0.62x + 0.1 · ε = ${epsilonText}`;
      svrEquationOutput.value = equation;
      svrEquationOutput.textContent = equation;
    }
    if (svrSupportCount) svrSupportCount.textContent = `${supportCount} / ${svrPoints.length}`;
    if (svrWithinCount) svrWithinCount.textContent = `${withinCount} / ${svrPoints.length}`;
    svrCanvas.setAttribute('aria-label', `Support vector regression with epsilon ${epsilonText}; ${supportCount} of ${svrPoints.length} points lie on or outside the epsilon tube and are highlighted as support vectors.`);
  }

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

  function resizeKernel() {
    if (!kernelCanvas || !kernelContext) return;
    const rect = kernelCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    kernelWidth = rect.width;
    kernelHeight = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    kernelCanvas.width = Math.round(kernelWidth * dpr);
    kernelCanvas.height = Math.round(kernelHeight * dpr);
    kernelContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateKernel();
  }

  function updateKernel() {
    if (!kernelCanvas || !kernelContext || !kernelSlider) return;
    const progress = Number(kernelSlider.value) / 100;
    const view = progress * progress * (3 - 2 * progress);
    const context = kernelContext;
    const flatUnit = Math.min((kernelWidth - 64) / 7, (kernelHeight - 54) / 7);
    const spaceUnit = Math.min((kernelWidth - 64) / 9.2, (kernelHeight - 50) / 10.8);
    const centerX = kernelWidth * 0.5;
    const flatCenterY = kernelHeight * 0.5;
    const spaceBaseY = kernelHeight * 0.76;
    const zScale = spaceUnit * 0.64;
    const project = (x, y, z = 0) => {
      const flat = { x: centerX + x * flatUnit, y: flatCenterY - y * flatUnit };
      const space = {
        x: centerX + (x - y) * spaceUnit * 0.65,
        y: spaceBaseY - (x + y) * spaceUnit * 0.29 - z * zScale
      };
      return {
        x: flat.x + (space.x - flat.x) * view,
        y: flat.y + (space.y - flat.y) * view
      };
    };
    const drawLine = (a, b, color, lineWidth = 1) => {
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.stroke();
    };

    context.clearRect(0, 0, kernelWidth, kernelHeight);
    context.save();
    context.font = '11px Ubuntu, sans-serif';
    context.fillStyle = '#64504C';
    context.strokeStyle = '#E7C7C1';
    context.lineWidth = 1;

    // At zero, this is the original square 2D scatter plot. The grid tilts as the camera pulls back.
    for (let tick = -3; tick <= 3; tick += 1) {
      const verticalStart = project(tick, -3);
      const verticalEnd = project(tick, 3);
      const horizontalStart = project(-3, tick);
      const horizontalEnd = project(3, tick);
      const xTickPosition = project(tick, -3);
      const yTickPosition = horizontalStart;
      context.strokeStyle = tick === 0 ? '#B9A69C' : '#E7C7C1';
      context.lineWidth = tick === 0 ? 1.5 : 1;
      drawLine(verticalStart, verticalEnd, context.strokeStyle, context.lineWidth);
      drawLine(horizontalStart, horizontalEnd, context.strokeStyle, context.lineWidth);

      context.fillStyle = '#64504C';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(String(tick), xTickPosition.x, xTickPosition.y + (1 - view) * 15 + view * 11);
      context.textAlign = 'right';
      context.fillText(String(tick), yTickPosition.x - (1 - view) * 8 - view * 6, yTickPosition.y);
    }

    // A horizontal plane in the lifted space separates the low-radius and high-radius classes.
    const threshold = ((1.08 ** 2) + (2.12 ** 2)) / 2 * progress;
    if (progress > 0.015) {
      const planeCorners = [project(-3, -3, threshold), project(3, -3, threshold), project(3, 3, threshold), project(-3, 3, threshold)];
      context.beginPath();
      context.moveTo(planeCorners[0].x, planeCorners[0].y);
      planeCorners.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      context.closePath();
      context.fillStyle = `rgba(92, 32, 24, ${0.09 * view})`;
      context.fill();
      context.strokeStyle = `rgba(92, 32, 24, ${0.48 * view})`;
      context.setLineDash([5, 4]);
      context.stroke();
      context.setLineDash([]);
    }

    // Keep x and y axes visible, then reveal the z axis as the view becomes three-dimensional.
    const origin = project(0, 0, 0);
    drawLine(origin, project(3.35, 0, 0), '#5C2018', 1.8);
    drawLine(origin, project(0, 3.35, 0), '#5C2018', 1.8);
    context.save();
    context.globalAlpha = view;
    drawLine(origin, project(0, 0, 10), '#5C2018', 1.8);
    context.fillStyle = '#64504C';
    context.textAlign = 'left';
    context.fillText('x', project(3.35, 0).x + 5, project(3.35, 0).y);
    context.fillText('y', project(0, 3.35).x - 7, project(0, 3.35).y - 3);
    context.fillText('z', project(0, 0, 10).x + 6, project(0, 0, 10).y);
    context.restore();

    points.forEach((point) => {
      const z = progress * (point.x ** 2 + point.y ** 2);
      const projected = project(point.x, point.y, z);
      const radius = 5.4;
      context.beginPath();
      context.arc(projected.x, projected.y, radius, 0, Math.PI * 2);
      context.fillStyle = colors[point.group];
      context.fill();
      context.strokeStyle = colors.ink;
      context.lineWidth = 1.1;
      context.stroke();
    });
    context.restore();

    const percentage = Math.round(progress * 100);
    const coefficient = progress.toFixed(2);
    const formula = progress === 0 ? 'z = 0' : `z = ${coefficient}(x² + y²)`;
    const gap = ((2.12 ** 2) - (1.08 ** 2)) * progress;
    if (kernelProgressOutput) {
      kernelProgressOutput.value = `${percentage}%`;
      kernelProgressOutput.textContent = `${percentage}%`;
    }
    if (kernelEquationOutput) {
      kernelEquationOutput.value = formula;
      kernelEquationOutput.textContent = formula;
    }
    if (kernelFormulaOutput) kernelFormulaOutput.textContent = formula;
    if (kernelGapOutput) kernelGapOutput.textContent = progress === 0 ? 'Not lifted yet' : `${gap.toFixed(2)} z units`;
    kernelCanvas.setAttribute('aria-label', `The nested classes projected by z equals ${coefficient} times x squared plus y squared. Projection is ${percentage} percent.`);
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

  if (overviewCanvas && overviewContext) {
    if ('ResizeObserver' in window) new ResizeObserver(resizeOverview).observe(overviewCanvas.parentElement);
    else window.addEventListener('resize', resizeOverview);
    resizeOverview();
  }

  if (kernelCanvas && kernelContext && kernelSlider) {
    kernelSlider.addEventListener('input', updateKernel);
    if ('ResizeObserver' in window) new ResizeObserver(resizeKernel).observe(kernelCanvas.parentElement);
    else window.addEventListener('resize', resizeKernel);
    resizeKernel();
  }

  if (svrCanvas && svrContext && svrSlider) {
    svrSlider.addEventListener('input', updateSVR);
    if ('ResizeObserver' in window) new ResizeObserver(resizeSVR).observe(svrCanvas.parentElement);
    else window.addEventListener('resize', resizeSVR);
    resizeSVR();
  }
})();
