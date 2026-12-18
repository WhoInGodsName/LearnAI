(() => {
  const slider = document.querySelector('#sobel-progress');
  const stage = document.querySelector('#sobel-image-stage');
  const canvas = document.querySelector('#sobel-canvas');
  const image = document.querySelector('#sobel-source-image');
  const progressOutput = document.querySelector('#sobel-progress-value');
  const statusOutput = document.querySelector('#sobel-progress-output');
  const resetButton = document.querySelector('#sobel-reset');
  const playButton = document.querySelector('#sobel-play');
  if (!slider || !stage || !canvas || !image) return;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  const maxCanvasWidth = 480;
  let sourcePixels;
  let edgePixels;
  let imageWidth = 0;
  let imageHeight = 0;
  let progress = Number(slider.value);
  let animationFrame = 0;
  let lastFrameTime = 0;

  function makeEdgeMap(source, width, height) {
    const output = new ImageData(width, height);
    const src = source.data;
    const dst = output.data;
    const gray = new Float32Array(width * height);

    for (let pixel = 0; pixel < width * height; pixel += 1) {
      const offset = pixel * 4;
      gray[pixel] = .299 * src[offset] + .587 * src[offset + 1] + .114 * src[offset + 2];
    }

    const gxKernel = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const gyKernel = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let gx = 0;
        let gy = 0;
        let kernelIndex = 0;
        for (let ky = -1; ky <= 1; ky += 1) {
          const sampleY = Math.max(0, Math.min(height - 1, y + ky));
          for (let kx = -1; kx <= 1; kx += 1) {
            const sampleX = Math.max(0, Math.min(width - 1, x + kx));
            const value = gray[sampleY * width + sampleX];
            gx += value * gxKernel[kernelIndex];
            gy += value * gyKernel[kernelIndex];
            kernelIndex += 1;
          }
        }

        const intensity = Math.min(255, Math.hypot(gx, gy) / 4);
        const offset = (y * width + x) * 4;
        dst[offset] = intensity;
        dst[offset + 1] = intensity;
        dst[offset + 2] = intensity;
        dst[offset + 3] = 255;
      }
    }
    return output;
  }

  function render(value) {
    if (!sourcePixels || !edgePixels) return;
    const totalPixels = imageWidth * imageHeight;
    const processedCount = Math.round((value / 100) * totalPixels);
    const output = new ImageData(imageWidth, imageHeight);
    output.data.set(sourcePixels.data);
    output.data.set(edgePixels.data.subarray(0, processedCount * 4), 0);
    context.putImageData(output, 0, 0);

    const scanPixel = Math.min(totalPixels - 1, processedCount);
    const scanX = scanPixel % imageWidth;
    const scanY = Math.floor(scanPixel / imageWidth);
    stage.style.setProperty('--sweep-x', `${(scanX / Math.max(1, imageWidth - 1)) * 100}%`);
    stage.style.setProperty('--sweep-y', `${(scanY / Math.max(1, imageHeight - 1)) * 100}%`);
  }

  function setProgress(value) {
    progress = Math.max(0, Math.min(100, value));
    slider.value = String(Math.round(progress));
    slider.setAttribute('aria-valuetext', `${Math.round(progress)}% of image scanned with the Sobel filter`);
    if (progressOutput) progressOutput.value = `${Math.round(progress)}%`;
    if (statusOutput) statusOutput.textContent = progress === 100 ? 'Filter complete' : `${Math.round(progress)}% processed`;
    render(progress);
  }

  function stopAnimation() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrameTime = 0;
    if (playButton) {
      playButton.textContent = '▶ Play filter';
      playButton.setAttribute('aria-pressed', 'false');
    }
  }

  function animate(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const elapsed = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    setProgress(progress + elapsed / 120);
    if (progress >= 100) {
      stopAnimation();
      return;
    }
    animationFrame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (progress >= 100) setProgress(0);
    playButton.textContent = 'Ⅱ Pause filter';
    playButton.setAttribute('aria-pressed', 'true');
    animationFrame = requestAnimationFrame(animate);
  }

  function prepareImage() {
    if (!image.naturalWidth || !context) return;
    const scale = Math.min(1, maxCanvasWidth / image.naturalWidth);
    imageWidth = Math.max(1, Math.round(image.naturalWidth * scale));
    imageHeight = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.width = imageWidth;
    canvas.height = imageHeight;
    stage.style.aspectRatio = `${imageWidth} / ${imageHeight}`;
    context.drawImage(image, 0, 0, imageWidth, imageHeight);
    sourcePixels = context.getImageData(0, 0, imageWidth, imageHeight);
    edgePixels = makeEdgeMap(sourcePixels, imageWidth, imageHeight);
    setProgress(Number(slider.value));
  }

  slider.addEventListener('input', () => {
    stopAnimation();
    setProgress(Number(slider.value));
  });
  playButton?.addEventListener('click', () => {
    if (animationFrame) stopAnimation();
    else startAnimation();
  });
  resetButton?.addEventListener('click', () => {
    stopAnimation();
    setProgress(0);
  });

  if (image.complete) prepareImage();
  else image.addEventListener('load', prepareImage, { once: true });
})();
