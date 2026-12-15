(() => {
  const slider = document.querySelector("#gaussian-progress");
  const stage = document.querySelector("#gaussian-image-stage");
  const canvas = document.querySelector("#gaussian-canvas");
  const image = document.querySelector("#gaussian-source-image");
  const progressOutput = document.querySelector("#gaussian-progress-value");
  const statusOutput = document.querySelector("#gaussian-progress-output");
  const description = document.querySelector("#gaussian-stage-description");
  const resetButton = document.querySelector("#gaussian-reset");
  const playButton = document.querySelector("#gaussian-play");

  if (!slider || !stage || !canvas || !image) return;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  const weights = [1, 2, 1, 2, 4, 2, 1, 2, 1];
  const kernelSize = 3;
  const maxCanvasWidth = 720;
  let sourcePixels;
  let blurredPixels;
  let imageWidth;
  let imageHeight;
  let animationFrame = 0;
  let lastFrameTime = 0;
  let progress = Number(slider.value);

  function makeBlurredPixels(source, width, height) {
    const result = new ImageData(width, height);
    const src = source.data;
    const dst = result.data;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let red = 0;
        let green = 0;
        let blue = 0;
        let weightTotal = 0;

        for (let ky = -1; ky <= 1; ky += 1) {
          for (let kx = -1; kx <= 1; kx += 1) {
            const sampleX = Math.max(0, Math.min(width - 1, x + kx));
            const sampleY = Math.max(0, Math.min(height - 1, y + ky));
            const sampleIndex = (sampleY * width + sampleX) * 4;
            const weight = weights[(ky + 1) * kernelSize + kx + 1];
            red += src[sampleIndex] * weight;
            green += src[sampleIndex + 1] * weight;
            blue += src[sampleIndex + 2] * weight;
            weightTotal += weight;
          }
        }

        const pixelIndex = (y * width + x) * 4;
        dst[pixelIndex] = red / weightTotal;
        dst[pixelIndex + 1] = green / weightTotal;
        dst[pixelIndex + 2] = blue / weightTotal;
        dst[pixelIndex + 3] = src[pixelIndex + 3];
      }
    }

    return result;
  }

  function render(progressValue) {
    if (!sourcePixels || !blurredPixels) return;

    const totalPixels = imageWidth * imageHeight;
    const processedCount = Math.round((progressValue / 100) * totalPixels);
    const output = new ImageData(imageWidth, imageHeight);
    const original = sourcePixels.data;
    const blurred = blurredPixels.data;
    const result = output.data;

    for (let pixel = 0; pixel < totalPixels; pixel += 1) {
      const offset = pixel * 4;
      const pixels = pixel < processedCount ? blurred : original;
      result[offset] = pixels[offset];
      result[offset + 1] = pixels[offset + 1];
      result[offset + 2] = pixels[offset + 2];
      result[offset + 3] = pixels[offset + 3];
    }

    context.putImageData(output, 0, 0);

    const scanPixel = Math.min(totalPixels - 1, processedCount);
    const scanX = scanPixel % imageWidth;
    const scanY = Math.floor(scanPixel / imageWidth);
    stage.style.setProperty("--sweep-x", `${(scanX / (imageWidth - 1)) * 100}%`);
    stage.style.setProperty("--sweep-y", `${(scanY / (imageHeight - 1)) * 100}%`);
  }

  function updateCopy(value) {
    const percent = Math.round(value);
    slider.setAttribute("aria-valuetext", `${percent}% of the image processed`);
    if (progressOutput) progressOutput.value = `${percent}%`;
    if (statusOutput) statusOutput.textContent = percent === 100 ? "Blur complete" : `${percent}% processed`;

    if (description) {
      if (percent === 0) {
        description.textContent = "The image is sharp. Play the animation or move the slider to scan it with the 3×3 kernel.";
      } else if (percent === 100) {
        description.textContent = "The kernel has scanned every pixel. Each one has been replaced by the weighted average of its 3×3 neighbourhood.";
      } else {
        description.textContent = "The kernel moves across each row, then continues on the next. Pixels behind it have been blurred.";
      }
    }
  }

  function setProgress(value) {
    progress = Math.max(0, Math.min(100, value));
    slider.value = String(Math.round(progress));
    updateCopy(progress);
    render(progress);
  }

  function stopAnimation() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrameTime = 0;
    if (playButton) {
      playButton.textContent = "▶ Play filter";
      playButton.setAttribute("aria-pressed", "false");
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
    if (playButton) {
      playButton.textContent = "Ⅱ Pause filter";
      playButton.setAttribute("aria-pressed", "true");
    }
    animationFrame = requestAnimationFrame(animate);
  }

  function prepareImage() {
    if (!image.naturalWidth || !context) return;
    const scale = Math.min(1, maxCanvasWidth / image.naturalWidth);
    imageWidth = Math.round(image.naturalWidth * scale);
    imageHeight = Math.round(image.naturalHeight * scale);
    canvas.width = imageWidth;
    canvas.height = imageHeight;
    stage.style.aspectRatio = `${imageWidth} / ${imageHeight}`;
    context.drawImage(image, 0, 0, imageWidth, imageHeight);
    sourcePixels = context.getImageData(0, 0, imageWidth, imageHeight);
    blurredPixels = makeBlurredPixels(sourcePixels, imageWidth, imageHeight);
    setProgress(Number(slider.value));
  }

  slider.addEventListener("input", () => {
    stopAnimation();
    setProgress(Number(slider.value));
  });

  playButton?.addEventListener("click", () => {
    if (animationFrame) stopAnimation();
    else startAnimation();
  });

  resetButton?.addEventListener("click", () => {
    stopAnimation();
    setProgress(0);
  });

  if (image.complete) prepareImage();
  else image.addEventListener("load", prepareImage, { once: true });
})();
