const buttons = document.querySelectorAll(".filters button");
buttons.forEach((b) => b.addEventListener("click", () => {
  buttons.forEach((x) => x.setAttribute("aria-pressed", x === b));
  document.querySelectorAll(".posts li").forEach((li) => { li.hidden = b.dataset.cat !== "" && li.dataset.cat !== b.dataset.cat; });
}));
document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.parentElement.querySelector("code").textContent); b.textContent = "복사됨"; }
  catch { b.textContent = "복사 실패"; }
  setTimeout(() => { b.textContent = "복사"; }, 1600);
}));
