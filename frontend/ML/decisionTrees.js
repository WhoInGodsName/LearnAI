(() => {
  const weatherInput = document.querySelector("#tree-weather");
  const windInput = document.querySelector("#tree-windy");
  const clearingInput = document.querySelector("#tree-clearing");
  const predictionText = document.querySelector("#tree-prediction");
  const predictionControl = document.querySelector("#tree-prediction-control");
  const pathElements = document.querySelectorAll("[data-tree-path]");

  if (!weatherInput || !windInput || !clearingInput) return;

  function updateTree() {
    const activePath = ["root"];
    let prediction;

    if (weatherInput.value === "sunny") {
      activePath.push("sunny");
      if (windInput.value === "yes") {
        activePath.push("sunny-windy-yes");
        prediction = "Stay inside";
      } else {
        activePath.push("sunny-windy-no");
        prediction = "Play outside";
      }
    } else if (weatherInput.value === "overcast") {
      activePath.push("overcast");
      prediction = "Play outside";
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

    if (predictionText) predictionText.textContent = `Prediction: ${prediction}`;
    if (predictionControl) predictionControl.textContent = prediction;
  }

  [weatherInput, windInput, clearingInput].forEach((input) => {
    input.addEventListener("change", updateTree);
  });

  updateTree();
})();
