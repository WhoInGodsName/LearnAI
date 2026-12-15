(() => {
  const slider = document.querySelector("#gaussian-progress");
  const stage = document.querySelector("#gaussian-image-stage");
  const canvas = document.querySelector("#gaussian-canvas");
  const image = document.querySelector("#gaussian-source-image");
  const filterSelect = document.querySelector("#gaussian-filter");
  const kernelGrid = document.querySelector("#gaussian-kernel-grid");
  const progressOutput = document.querySelector("#gaussian-progress-value");
  const statusOutput = document.querySelector("#gaussian-progress-output");
  const description = document.querySelector("#gaussian-stage-description");
  const filterDescription = document.querySelector("#gaussian-filter-description");
  const heading = document.querySelector("#gaussian-filter-heading");
  const noteTitle = document.querySelector("#gaussian-kernel-note-title");
  const noteText = document.querySelector("#gaussian-kernel-note-text");
  const resetButton = document.querySelector("#gaussian-reset");
  const playButton = document.querySelector("#gaussian-play");

  if (!slider || !stage || !canvas || !image) return;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  const maxCanvasWidth = 720;
  const filters = {
    gaussian: {
      name: "Gaussian blur",
      heading: "Slide to blur",
      kernel: [1, 2, 1, 2, 4, 2, 1, 2, 1],
      labels: ["1", "2", "1", "2", "4", "2", "1", "2", "1"],
      noteTitle: "Why these weights?",
      note: "Pixels near the centre count more than pixels farther away. The weights add to 16, so dividing by 16 keeps the image brightness roughly the same.",
      description: "The Gaussian filter gives more weight to nearby pixels and less to pixels farther away.",
      result: "The Gaussian kernel has scanned every pixel, replacing each one with a weighted average of its 3×3 neighbourhood."
    },
    mean: {
      name: "Mean blur",
      heading: "Smooth with a mean filter",
      kernel: [1, 1, 1, 1, 1, 1, 1, 1, 1],
      labels: ["1", "1", "1", "1", "1", "1", "1", "1", "1"],
      noteTitle: "Equal weights",
      note: "The mean filter gives all nine pixels the same weight, then divides their total by 9. This creates a simple, even blur.",
      description: "The mean filter averages all nine pixels in its 3×3 neighbourhood equally.",
      result: "The mean filter has scanned every pixel, replacing it with the average of its 3×3 neighbourhood."
    },
    median: {
      name: "Median blur",
      heading: "Smooth with a median filter",
      kernel: null,
      labels: ["·", "·", "·", "·", "·", "·", "·", "·", "·"],
      noteTitle: "A different kind of filter",
      note: "The median filter sorts the nine neighbouring pixel values and uses the middle one. It can reduce small specks while preserving edges better than an average blur.",
      description: "The median filter sorts the neighbouring values and selects the middle value instead of calculating a weighted average.",
      result: "The median filter has scanned every pixel, replacing it with the middle value from its 3×3 neighbourhood."
    }
  };

  let sourcePixels;
  let filteredPixels;
  let imageWidth;
  let imageHeight;
  let animationFrame = 0;
  let lastFrameTime = 0;
  let progress = Number(slider.value);
  let selectedFilter = filterSelect?.value || "gaussian";

  function median(values) {
    values.sort((a, b) => a - b);
    return values[4];
  }

  function makeFilteredPixels(source, width, height) {
    const result = new ImageData(width, height);
    const src = source.data;
    const dst = result.data;
    const filter = filters[selectedFilter];

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const pixelIndex = (y * width + x) * 4;

        if (selectedFilter === "median") {
          const channels = [[], [], []];
          for (let ky = -1; ky <= 1; ky += 1) {
            for (let kx = -1; kx <= 1; kx += 1) {
              const sampleX = Math.max(0, Math.min(width - 1, x + kx));
              const sampleY = Math.max(0, Math.min(height - 1, y + ky));
              const sampleIndex = (sampleY * width + sampleX) * 4;
              channels[0].push(src[sampleIndex]);
              channels[1].push(src[sampleIndex + 1]);
              channels[2].push(src[sampleIndex + 2]);
            }
          }
          dst[pixelIndex] = median(channels[0]);
          dst[pixelIndex + 1] = median(channels[1]);
          dst[pixelIndex + 2] = median(channels[2]);
        } else {
          let red = 0;
          let green = 0;
          let blue = 0;
          let weightTotal = 0;

          for (let ky = -1; ky <= 1; ky += 1) {
            for (let kx = -1; kx <= 1; kx += 1) {
              const sampleX = Math.max(0, Math.min(width - 1, x + kx));
              const sampleY = Math.max(0, Math.min(height - 1, y + ky));
              const sampleIndex = (sampleY * width + sampleX) * 4;
              const weight = filter.kernel[(ky + 1) * 3 + kx + 1];
              red += src[sampleIndex] * weight;
              green += src[sampleIndex + 1] * weight;
              blue += src[sampleIndex + 2] * weight;
              weightTotal += weight;
            }
          }

          dst[pixelIndex] = red / weightTotal;
          dst[pixelIndex + 1] = green / weightTotal;
          dst[pixelIndex + 2] = blue / weightTotal;
        }

        dst[pixelIndex + 3] = src[pixelIndex + 3];
      }
    }

    return result;
  }

  function updateKernelDisplay() {
    const filter = filters[selectedFilter];
    if (kernelGrid) {
      kernelGrid.replaceChildren(...filter.labels.map((label) => {
        const cell = document.createElement("span");
        cell.textContent = label;
        return cell;
      }));
    }
    if (heading) heading.textContent = filter.heading;
    if (filterDescription) filterDescription.textContent = filter.description;
    if (noteTitle) noteTitle.textContent = filter.noteTitle;
    if (noteText) noteText.textContent = filter.note;
  }

  function render(progressValue) {
    if (!sourcePixels || !filteredPixels) return;

    const totalPixels = imageWidth * imageHeight;
    const processedCount = Math.round((progressValue / 100) * totalPixels);
    const output = new ImageData(imageWidth, imageHeight);
    const original = sourcePixels.data;
    const filtered = filteredPixels.data;
    const result = output.data;

    for (let pixel = 0; pixel < totalPixels; pixel += 1) {
      const offset = pixel * 4;
      const pixels = pixel < processedCount ? filtered : original;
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
    const filter = filters[selectedFilter];
    slider.setAttribute("aria-valuetext", `${percent}% processed with ${filter.name}`);
    if (progressOutput) progressOutput.value = `${percent}%`;
    if (statusOutput) statusOutput.textContent = percent === 100 ? "Filter complete" : `${percent}% processed`;

    if (description) {
      if (percent === 0) description.textContent = `The image is sharp. Play the animation or move the slider to scan it with the ${filter.name.toLowerCase()}.`;
      else if (percent === 100) description.textContent = filter.result;
      else description.textContent = "The kernel moves across each row, then continues on the next. Pixels behind it have been processed.";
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
    filteredPixels = makeFilteredPixels(sourcePixels, imageWidth, imageHeight);
    setProgress(Number(slider.value));
  }

  slider.addEventListener("input", () => {
    stopAnimation();
    setProgress(Number(slider.value));
  });

  filterSelect?.addEventListener("change", () => {
    stopAnimation();
    selectedFilter = filterSelect.value;
    updateKernelDisplay();
    if (sourcePixels) filteredPixels = makeFilteredPixels(sourcePixels, imageWidth, imageHeight);
    setProgress(0);
  });

  playButton?.addEventListener("click", () => {
    if (animationFrame) stopAnimation();
    else startAnimation();
  });

  resetButton?.addEventListener("click", () => {
    stopAnimation();
    setProgress(0);
  });

  updateKernelDisplay();
  if (image.complete) prepareImage();
  else image.addEventListener("load", prepareImage, { once: true });
})();
