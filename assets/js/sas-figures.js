(() => {
  document.querySelectorAll(".sas-citation button[aria-controls]").forEach((copy) => {
    const citation = document.getElementById(copy.getAttribute("aria-controls"));
    if (!citation) return;
    // Touch and trackpad scrolling stay native. Shift-drag selects text.
    let dragStart;
    citation.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || event.shiftKey) return;
      if (event.offsetY >= citation.clientHeight || citation.scrollWidth <= citation.clientWidth) return;
      event.preventDefault();
      citation.focus({ preventScroll: true });
      citation.setPointerCapture(event.pointerId);
      dragStart = citation.scrollLeft + event.clientX;
    });
    citation.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse" && citation.hasPointerCapture(event.pointerId)) {
        citation.scrollLeft = dragStart - event.clientX;
      }
    });

    const label = copy.querySelector("span");
    const initial = label.textContent;
    let reset;
    copy.addEventListener("click", async () => {
      clearTimeout(reset);
      let copied = false;
      try {
        await navigator.clipboard.writeText(citation.textContent);
        copied = true;
      } catch {
        // Local files and some embedded browsers restrict clipboard access.
        const selection = window.getSelection();
        selection.selectAllChildren(citation);
        try {
          copied = document.execCommand("copy");
        } catch {
          // Keep the text selected for manual copying.
        }
        if (copied) selection.removeAllRanges();
      }
      label.textContent = copied ? copy.dataset.copied : copy.dataset.manual;
      reset = setTimeout(() => (label.textContent = initial), 2500);
    });
  });

  const coverage = document.getElementById("coverage");
  const plot = document.getElementById("marginal");
  if (!coverage || !plot) return;

  const switches = coverage.querySelectorAll("[data-budget]");
  const panels = coverage.querySelectorAll("[data-panel]");
  switches.forEach((button) => {
    button.addEventListener("click", () => {
      switches.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      panels.forEach((p) => (p.hidden = p.dataset.panel !== button.dataset.budget));
    });
  });

  // Plot relative weight on a base-2 log axis, r = 1/4 ... 16.
  const gainA = (r) => 4 / (r + 4);
  const gainB = (r) => 2 / (r + 1);
  const points = (gain) =>
    Array.from({ length: 121 }, (_, i) => {
      const r = 2 ** (i / 20 - 2);
      return (5 * i) + "," + (200 - 100 * gain(r)).toFixed(2);
    });
  const a = points(gainA);
  const b = points(gainB);
  const [left, right, lineB, lineA] = plot.querySelectorAll("svg path");
  lineA.setAttribute("d", "M" + a.join(" "));
  lineB.setAttribute("d", "M" + b.join(" "));
  left.setAttribute("d", "M" + a.slice(0, 61).concat(b.slice(0, 61).reverse()).join(" ") + "Z");
  right.setAttribute("d", "M" + a.slice(60).concat(b.slice(60).reverse()).join(" ") + "Z");

  const input = plot.querySelector("#mass-r");
  const cursor = plot.querySelector(".curve-cursor");
  function render() {
    const r = 2 ** (input.valueAsNumber / 100);
    const valueA = gainA(r);
    const valueB = gainB(r);
    cursor.style.left = ((input.valueAsNumber + 200) / 6) + "%";
    cursor.querySelector(".mass-sas").style.bottom = (50 * valueA) + "%";
    cursor.querySelector(".mass-ref").style.bottom = (50 * valueB) + "%";
    plot.querySelector("#r-value").value = r.toFixed(2);
    plot.querySelector("#gain-a").value = valueA.toFixed(2);
    plot.querySelector("#gain-b").value = valueB.toFixed(2);
    input.setAttribute("aria-valuetext", "r = " + r.toFixed(2));
  }
  input.addEventListener("input", render);
  render();
})();
