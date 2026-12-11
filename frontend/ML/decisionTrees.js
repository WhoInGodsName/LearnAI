(() => {
  const weatherInput = document.querySelector("#tree-weather");
  const windInput = document.querySelector("#tree-windy");
  const clearingInput = document.querySelector("#tree-clearing");
  const predictionText = document.querySelector("#tree-prediction");
  const predictionControl = document.querySelector("#tree-prediction-control");
  const pathElements = document.querySelectorAll("[data-tree-path]");
  const edgeLayer = document.querySelector(".tree-edges");

  if (!weatherInput || !windInput || !clearingInput) return;

  function updateTree() {
    const activePath = ["root"];
    let prediction;

    if (weatherInput.value === "sunny") {
      activePath.push("sunny");
      prediction = "Play outside";
    } else if (weatherInput.value === "overcast") {
      activePath.push("overcast");
      if (windInput.value === "yes") {
        activePath.push("overcast-windy-yes");
        prediction = "Stay inside";
      } else {
        activePath.push("overcast-windy-no");
        prediction = "Play outside";
      }
    } else {
      activePath.push("rainy");
      if (clearingInput.value === "yes") {
        activePath.push("rainy-clearing-yes");
        prediction = "Play outside";
      } else {
        activePath.push("rainy-clearing-no");
        prediction = "Stay inside";
      }
    }

    pathElements.forEach((element) => {
      element.classList.toggle("is-active", activePath.includes(element.dataset.treePath));
    });

    // Draw the selected connectors last among the edges so shared segments
    // cannot cover the active route with a muted stroke.
    if (edgeLayer) {
      edgeLayer.querySelectorAll(".tree-edge.is-active").forEach((edge) => {
        edgeLayer.append(edge);
      });
    }

    if (predictionText) predictionText.textContent = `Prediction: ${prediction}`;
    if (predictionControl) predictionControl.textContent = prediction;
  }

  [weatherInput, windInput, clearingInput].forEach((input) => {
    input.addEventListener("change", updateTree);
  });

  updateTree();
})();
