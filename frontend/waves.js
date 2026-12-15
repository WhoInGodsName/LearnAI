(() => {
  const canvas = document.querySelector('.wave-field');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: -1000, y: -1000, active: false };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let canvasInView = true;
  const cycleDuration = 11000;
  const pointCount = 15;
  const shapeModes = ['linear', 'logistic', 'parabola', 'clusters'];
  let animationStart = performance.now();
  let cloudCycle = 0;
  let modeStart = Math.floor(Math.random() * shapeModes.length);
  let currentCloud = makeDataCloud(shapeModes[modeStart]);
  let nextCloud = makeDataCloud(shapeModes[(modeStart + 1) % shapeModes.length]);

  function makeDataCloud(shape) {
    const random = Math.random;
    const gaussian = () => {
      const a = Math.max(random(), 1e-8);
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * random());
    };
    const params = {
      intercept: (random() - 0.5) * 150,
      slope: (random() - 0.5) * 3.2,
      midpoint: 0.36 + random() * 0.28,
      steepness: 8 + random() * 7,
      amplitude: (random() < 0.5 ? -1 : 1) * (250 + random() * 80),
      vertex: 0.32 + random() * 0.36,
      curvature: (random() < 0.5 ? -1 : 1) * (540 + random() * 180),
      anchors: []
    };

    if (shape === 'clusters') {
      // Keep cluster centres apart so their connecting shape has room to turn smoothly.
      params.anchors = [0.2, 0.5, 0.8].map((u) => ({
        u: u + (random() - 0.5) * 0.08,
        offset: (random() - 0.5) * 380
      }));
    }

    const points = Array.from({ length: pointCount }, (_, index) => {
      if (shape === 'clusters') {
        const anchor = params.anchors[index % params.anchors.length];
        return {
          u: Math.max(0.06, Math.min(0.94, anchor.u + gaussian() * 0.04)),
          offset: anchor.offset + gaussian() * 28
        };
      }

      const u = 0.08 + random() * 0.84;
      return { u, offset: shapeOffset(shape, u, params) + gaussian() * 24 };
    });
    return { shape, params, points };
  }

  function shapeOffset(shape, u, params) {
    if (shape === 'linear') return params.intercept + params.slope * (u - 0.5) * 240;
    if (shape === 'logistic') {
      const probability = 1 / (1 + Math.exp(-params.steepness * (u - params.midpoint)));
      return params.intercept + (probability - 0.5) * params.amplitude;
    }
    if (shape === 'parabola') {
      const distance = u - params.vertex;
      return params.intercept + params.curvature * (distance * distance - 0.1);
    }

    const anchors = params.anchors;
    if (u <= anchors[0].u) return anchors[0].offset;
    if (u >= anchors[anchors.length - 1].u) return anchors[anchors.length - 1].offset;
    for (let index = 0; index < anchors.length - 1; index += 1) {
      const left = anchors[index];
      const right = anchors[index + 1];
      if (u <= right.u) {
        const ratio = (u - left.u) / (right.u - left.u);
        const smoothRatio = ratio * ratio * (3 - 2 * ratio);
        return left.offset + (right.offset - left.offset) * smoothRatio;
      }
    }
    return 0;
  }

  function getDataCloud(time) {
    if (reduceMotion.matches) {
      return { points: currentCloud.points, offsetAt: (u) => shapeOffset(currentCloud.shape, u, currentCloud.params) };
    }
    const elapsed = Math.max(0, time - animationStart);
    const cycle = Math.floor(elapsed / cycleDuration);
    if (cycle !== cloudCycle) {
      const cyclesPassed = cycle - cloudCycle;
      modeStart = (modeStart + cyclesPassed) % shapeModes.length;
      currentCloud = cyclesPassed === 1 ? nextCloud : makeDataCloud(shapeModes[modeStart]);
      nextCloud = makeDataCloud(shapeModes[(modeStart + 1) % shapeModes.length]);
      cloudCycle = cycle;
    }
    const progress = (elapsed % cycleDuration) / cycleDuration;
    const blend = Math.max(0, Math.min(1, (progress - 0.43) / 0.57));
    const eased = blend * blend * (3 - 2 * blend);
    const points = currentCloud.points.map((point, index) => ({
      u: point.u + (nextCloud.points[index].u - point.u) * eased,
      offset: point.offset + (nextCloud.points[index].offset - point.offset) * eased
    }));
    return {
      points,
      offsetAt: (u) => shapeOffset(currentCloud.shape, u, currentCloud.params)
        + (shapeOffset(nextCloud.shape, u, nextCloud.params) - shapeOffset(currentCloud.shape, u, currentCloud.params)) * eased
    };
  }

  function resize() {
    width = window.innerWidth;
    height = Math.max(window.innerHeight, 620);
    dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.25 : 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cancelAnimationFrame(frame);
    frame = 0;
    draw(performance.now());
  }

  function draw(time = 0) {
    ctx.clearRect(0, 0, width, height);
    const compact = width < 640;
    const centerY = compact ? height * 0.56 : height * 0.52;
    const amplitude = compact ? 28 : 43;
    const count = 7;
    const sampleStep = compact ? 8 : 4;
    const speed = reduceMotion.matches ? 0 : time * 0.00022;
    const cloud = getDataCloud(time);
    const dataPoints = cloud.points;
    const dataPointScale = compact ? 0.72 : Math.min(1, height / 760);
    const screenPoints = dataPoints.map((point) => ({
      x: point.u * width,
      y: centerY + point.offset * dataPointScale
    }));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < count; i++) {
      const p = i / (count - 1);
      const spread = (p - 0.5) * (compact ? 100 : 142);
      const opacity = 0.23 + Math.sin(p * Math.PI) * 0.28;
      const baseSamples = new Map();

      function waveY(x, texture = 0, offset = 0) {
        let y = baseSamples.get(x);
        if (y === undefined) {
          const nx = x / width;
          const phase = nx * Math.PI * 3.4 - speed + p * 0.32;
          y = centerY + spread + Math.sin(phase) * amplitude + Math.sin(phase * 0.52 + 1.4) * amplitude * 0.35;
          y += cloud.offsetAt(nx) * dataPointScale * 0.9;

          // Each strand is gently pulled toward nearby observations, so the field bends
          // into the trend or clusters the points are beginning to form.
          let pull = 0;
          let totalPull = 0;
          screenPoints.forEach((point) => {
            const dx = (x - point.x) / (compact ? 122 : 164);
            const dy = (y - point.y) / (compact ? 125 : 160);
            const weight = Math.exp(-0.5 * (dx * dx + dy * dy));
            pull += (point.y - y) * weight;
            totalPull += weight;
          });
          if (totalPull > 0.015) {
            const strength = Math.min(0.4, totalPull * 0.18);
            y += (pull / totalPull) * strength;
          }

          if (pointer.active) {
            const dx = (x - pointer.x) / (compact ? 125 : 180);
            const dy = (y - pointer.y) / (compact ? 90 : 130);
            const influence = Math.exp(-(dx * dx + dy * dy) * 1.2);
            y += Math.sin(dx * 5 - time * 0.003) * influence * (compact ? 22 : 34);
          }
          baseSamples.set(x, y);
        }

        // Small, stable variations give each stroke the uneven edge of a hand-drawn line.
        y += (Math.sin(x * 0.19 + i * 1.73) * 0.65
          + Math.sin(x * 0.061 - i * 0.91) * 0.85
          + Math.sin(x * 0.43 + i * 2.37) * 0.2) * texture;
        return y + offset;
      }

      function strokeTrace(texture, offset, color, lineWidth) {
        ctx.beginPath();
        for (let x = -20; x <= width + 20; x += sampleStep) {
          const y = waveY(x, texture, offset);
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }

      if (compact) {
        // Keep a little hand-drawn texture on phones without the costly multi-pass blur.
        ctx.shadowBlur = 0;
        strokeTrace(0.9, 0, `rgba(66, 133, 244, ${opacity})`, 2.8);
        strokeTrace(1.6, -0.25, `rgba(31, 95, 201, ${opacity * 0.2})`, 0.8);
      } else {
        // A soft blue halo and offset under-stroke mimic the fuzzy edges of the sketches.
        ctx.shadowColor = `rgba(66, 133, 244, ${opacity * 0.55})`;
        ctx.shadowBlur = 3.2;
        strokeTrace(1.25, 0.7, `rgba(66, 133, 244, ${opacity * 0.48})`, 5.2);
        ctx.shadowBlur = 2;
        strokeTrace(0.9, 0, `rgba(66, 133, 244, ${opacity})`, 2.8);
        // A fine, darker blue trace adds a little dry-brush texture.
        ctx.shadowBlur = 0;
        strokeTrace(1.6, -0.25, `rgba(31, 95, 201, ${opacity * 0.22})`, 0.8);
      }
    }

    // Draw larger, irregular blue observations with soft brown outlines like the reference.
    ctx.save();
    ctx.shadowColor = 'rgba(66, 133, 244, 0.42)';
    ctx.shadowBlur = compact ? 0 : 5;
    dataPoints.forEach((point, index) => {
      const { x, y } = screenPoints[index];
      const radius = (compact ? 6.8 : 8.5) + (index % 3) * 0.55;
      ctx.beginPath();
      for (let edge = 0; edge < 18; edge += 1) {
        const angle = (edge / 18) * Math.PI * 2;
        const roughness = 1 + Math.sin(angle * 3 + index * 2.3) * 0.07
          + Math.sin(angle * 7 - index) * 0.035;
        const px = x + Math.cos(angle) * radius * roughness;
        const py = y + Math.sin(angle) * radius * roughness;
        if (edge === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(66, 133, 244, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 32, 24, 0.76)';
      ctx.shadowColor = 'rgba(92, 32, 24, 0.45)';
      ctx.shadowBlur = compact ? 0 : 3.2;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
    ctx.restore();

    if (!reduceMotion.matches && canvasInView && document.visibilityState === 'visible') {
      frame = requestAnimationFrame(draw);
    }
  }

  function syncAnimation() {
    const shouldAnimate = !reduceMotion.matches && canvasInView && document.visibilityState === 'visible';
    if (!shouldAnimate) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    if (reduceMotion.matches && canvasInView && document.visibilityState === 'visible') draw(performance.now());
  }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });
  document.addEventListener('visibilitychange', syncAnimation);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      canvasInView = entry.isIntersecting;
      syncAnimation();
    }).observe(canvas);
  }
  reduceMotion.addEventListener?.('change', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    animationStart = performance.now();
    cloudCycle = 0;
    modeStart = Math.floor(Math.random() * shapeModes.length);
    currentCloud = makeDataCloud(shapeModes[modeStart]);
    nextCloud = makeDataCloud(shapeModes[(modeStart + 1) % shapeModes.length]);
    draw(performance.now());
  });
  resize();
})();






