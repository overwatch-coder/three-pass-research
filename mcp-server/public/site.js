const menu = document.querySelector(".menu");
menu.hidden = false;
menu.addEventListener("click", () => {
  menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
});
document.querySelector("#navigation").addEventListener("click", event => {
  if (event.target.closest("a")) menu.setAttribute("aria-expanded", "false");
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
  }
});

// The two-column layout always keeps one answer visible.
const split = matchMedia("(min-width: 900px)");
if (CSS.supports("selector(details::details-content)")) {
  const parts = document.querySelectorAll(".reader details");
  for (const part of parts) {
    part.querySelector("summary").addEventListener("click", event => {
      if (split.matches && part.open) event.preventDefault();
    });
  }
  split.addEventListener("change", () => {
    if (split.matches && parts.length && !document.querySelector(".reader details[open]")) {
      parts[0].open = true;
    }
  });
}

const copy = document.querySelector("[data-copy]");
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.setAttribute("aria-live", "polite");
  let reset;
  copy.addEventListener("click", async () => {
    const prompt = document.getElementById(copy.dataset.copy);
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      copy.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(prompt);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "Select Copy to finish";
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = "Copy prompt"; }, 3000);
  });
}
