(() => {
  const slider = document.querySelector("#bv-complexity");
  const biasCurve = document.querySelector("#bv-bias-curve");
  const varianceCurve = document.querySelector("#bv-variance-curve");
  const cursor = document.querySelector("#bv-cursor");
  const biasPoint = document.querySelector("#bv-point-bias");
  const variancePoint = document.querySelector("#bv-point-variance");
  if (!slider || !biasCurve || !varianceCurve || !cursor || !biasPoint || !variancePoint) return;

  const plot = { left: 88, top: 45, width: 620, height: 340 };
  const xPosition = (complexity) => plot.left + complexity * plot.width;
  const yPosition = (error) => plot.top + (1 - error) * plot.height;
  const bias = (complexity) => 0.08 + 0.82 * Math.exp(-2.5 * complexity);
  const variance = (complexity) => 0.08 + 0.72 * complexity ** 2;

  function makePath(curve) {
    return Array.from({ length: 81 }, (_, index) => {
      const complexity = index / 80;
      return `${index === 0 ? "M" : "L"}${xPosition(complexity).toFixed(2)} ${yPosition(curve(complexity)).toFixed(2)}`;
    }).join(" ");
  }

  biasCurve.setAttribute("d", makePath(bias));
  varianceCurve.setAttribute("d", makePath(variance));

  function update() {
    const complexity = Number(slider.value) / 100;
    const x = xPosition(complexity);
    cursor.setAttribute("x1", x);
    cursor.setAttribute("x2", x);
    biasPoint.setAttribute("cx", x);
    biasPoint.setAttribute("cy", yPosition(bias(complexity)));
    variancePoint.setAttribute("cx", x);
    variancePoint.setAttribute("cy", yPosition(variance(complexity)));
  }

  slider.addEventListener("input", update);
  update();
})();
