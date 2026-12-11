(() => {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const slider = document.querySelector("#pca-progress");
  const progressValue = document.querySelector("#pca-progress-value");
  const stageChip = document.querySelector("#pca-stage-chip");
  const currentStep = document.querySelector("#pca-current-step");
  const description = document.querySelector("#pca-stage-description");
  const pointsLayer = document.querySelector("#pca-points");
  const projectionLayer = document.querySelector("#pca-projection-lines");
  const pc1Line = document.querySelector("#pca-pc1");
  const pc1Label = document.querySelector("#pca-pc1-label");
  const finalAxisLabel = document.querySelector("#pca-final-axis-label");
  const pc2Line = document.querySelector("#pca-pc2");
  const pc2Label = document.querySelector("#pca-pc2-label");
  const grid = document.querySelector("#pca-grid");
  const originalAxes = document.querySelector("#pca-original-axes");
  const scoreTicks = document.querySelector("#pca-score-ticks");
  const scoreLabels = document.querySelector("#pca-score-labels");

  if (!slider || !pointsLayer || !projectionLayer) return;

  // Each point is stored in PC coordinates: distance along PC1, then PC2.
  const samples = [
    [-178, -22], [-158, 35], [-142, 10], [-128, -48], [-112, 24],
    [-98, -8], [-82, 42], [-66, -30], [-52, 12], [-34, -45],
    [-18, 28], [2, -12], [18, 48], [35, -26], [52, 16],
    [68, -38], [84, 6], [101, 34], [118, -18], [136, 45],
    [151, -5], [168, 23], [184, -31], [194, 8]
  ];
  const center = { x: 390, y: 220 };
  const pc1 = { x: 0.884, y: -0.467 };
  const pc2 = { x: 0.467, y: 0.884 };
  const pointElements = [];

  function makeSvgElement(tag, attributes) {
    const element = document.createElementNS(svgNamespace, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    return element;
  }

  samples.forEach(([score, residual]) => {
    const original = {
      x: center.x + score * pc1.x + residual * pc2.x,
      y: center.y + score * pc1.y + residual * pc2.y
    };
    const projected = {
      x: center.x + score * pc1.x,
      y: center.y + score * pc1.y
    };

    const stem = makeSvgElement("line", {
      class: "pca-projection-line",
      x1: original.x,
      y1: original.y,
      x2: projected.x,
      y2: projected.y
    });
    projectionLayer.append(stem);

    const point = makeSvgElement("circle", {
      class: "pca-point",
      cx: original.x,
      cy: original.y,
      r: 7,
      "aria-hidden": "true"
    });
    pointsLayer.append(point);
    pointElements.push({ point, original, projected });
  });

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (start, end, value) => {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };

  function updateAnimation() {
    const progress = Number(slider.value) / 100;
    const projectionAmount = smooth(0.5, 0.82, progress);
    const rotationAmount = smooth(0.78, 0.99, progress);
    const rotationDegrees = 27.85 * rotationAmount;
    const componentOneOpacity = smooth(0.1, 0.28, progress);
    const componentTwoOpacity = smooth(0.3, 0.48, progress) * (1 - smooth(0.68, 0.91, progress));
    const stemOpacity = smooth(0.43, 0.57, progress) * (1 - smooth(0.81, 0.94, progress));
    const originalContextOpacity = 1 - smooth(0.7, 0.96, progress);

    pointElements.forEach(({ point, original, projected }) => {
      const projectedX = original.x + (projected.x - original.x) * projectionAmount;
      const projectedY = original.y + (projected.y - original.y) * projectionAmount;
      const offsetX = projectedX - center.x;
      const offsetY = projectedY - center.y;
      const radians = rotationDegrees * Math.PI / 180;
      const rotatedX = center.x + offsetX * Math.cos(radians) - offsetY * Math.sin(radians);
      const rotatedY = center.y + offsetX * Math.sin(radians) + offsetY * Math.cos(radians);
      point.setAttribute("cx", rotatedX);
      point.setAttribute("cy", rotatedY);
    });
    projectionLayer.style.opacity = stemOpacity;
    pc1Line.style.opacity = componentOneOpacity;
    pc1Line.setAttribute("transform", `rotate(${rotationDegrees} ${center.x} ${center.y})`);
    pc1Label.style.opacity = componentOneOpacity * (1 - rotationAmount);
    finalAxisLabel.style.opacity = rotationAmount;
    pc2Line.style.opacity = componentTwoOpacity;
    pc2Label.style.opacity = componentTwoOpacity;
    grid.style.opacity = originalContextOpacity;
    originalAxes.style.opacity = originalContextOpacity;
    scoreTicks.style.opacity = smooth(0.78, 0.96, progress);
    scoreTicks.setAttribute("transform", `rotate(${rotationDegrees - 27.85} ${center.x} ${center.y})`);
    scoreLabels.style.opacity = smooth(0.9, 0.99, progress);

    let title;
    let explanation;
    if (progress < 0.2) {
      title = "2D data";
      explanation = "Each point has two feature values, so it sits in a two-dimensional feature space.";
    } else if (progress < 0.37) {
      title = "Finding PC1";
      explanation = "PC1 points in the direction with the greatest variation across the data.";
    } else if (progress < 0.57) {
      title = "Finding PC2";
      explanation = "PC2 is perpendicular to PC1 and captures the next largest remaining variation.";
    } else if (progress < 0.82) {
      title = "Projecting onto PC1";
      explanation = "Watch each point move perpendicularly onto PC1. The dashed segments show the variation discarded by this projection.";
    } else if (progress < 0.96) {
      title = "Aligning PC1 to the X-axis";
      explanation = "The projected points and PC1 rotate together until the component lies horizontally, ready to act as the new X-axis.";
    } else {
      title = "1D projection";
      explanation = "PC1 now lies on the horizontal X-axis. Each point's horizontal position is its single score on this component.";
    }

    if (progressValue) progressValue.value = `${Math.round(progress * 100)}%`;
    if (stageChip) stageChip.textContent = title;
    if (currentStep) currentStep.textContent = title;
    if (description) description.textContent = explanation;
  }

  slider.addEventListener("input", updateAnimation);
  updateAnimation();
})();
