// 글 목록: 분류를 고르고, 10개가 넘으면 쪽으로 나눈다. 고른 분류와 쪽은 주소에 남아 뒤로 가기로 돌아와도 그대로다.
const SIZE = 10, posts = document.querySelector(".posts"), pager = document.querySelector(".pager");
if (posts && pager) {
  const buttons = [...document.querySelectorAll(".filters button")], items = [...posts.children];
  const read = () => { const q = new URLSearchParams(location.search), c = q.get("cat") ?? "";
    return { cat: buttons.some((b) => b.dataset.cat === c) ? c : "", page: Math.max(1, parseInt(q.get("page"), 10) || 1) }; };
  const link = (cat, page) => { const q = new URLSearchParams(); if (cat) q.set("cat", cat); if (page > 1) q.set("page", page);
    return location.pathname + (q.size ? "?" + q : "") + "#posts"; };
  const show = () => {
    const { cat, page } = read(), hit = items.filter((li) => !cat || li.dataset.cat === cat);
    const last = Math.max(1, Math.ceil(hit.length / SIZE)), now = Math.min(page, last);
    items.forEach((li) => { li.hidden = true; });
    hit.slice((now - 1) * SIZE, now * SIZE).forEach((li) => { li.hidden = false; });
    buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === cat));
    pager.hidden = last === 1; pager.replaceChildren();
    const add = (text, to, label) => { const on = to >= 1 && to <= last, a = document.createElement(on ? "a" : "span");
      a.textContent = text; a.setAttribute("aria-label", label); if (on) a.href = link(cat, to); else a.setAttribute("aria-disabled", "true");
      if (to === now) a.setAttribute("aria-current", "page"); pager.append(a); };
    add("이전", now - 1, "이전 쪽");
    for (let n = 1; n <= last; n++) {
      if (n === 1 || n === last || Math.abs(n - now) <= 1) add(String(n), n, `${n}쪽`);
      else if (Math.abs(n - now) === 2) pager.append("…");
    }
    add("다음", now + 1, "다음 쪽");
  };
  const go = (url) => { history.pushState(null, "", url); show(); };
  buttons.forEach((b) => b.addEventListener("click", () => go(link(b.dataset.cat, 1))));
  pager.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); go(a.href); const h = document.querySelector("#posts"); h.scrollIntoView(); h.focus({ preventScroll: true }); });
  addEventListener("popstate", show);
  show();
}
document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.parentElement.querySelector("code").textContent); b.textContent = "복사됨"; }
  catch { b.textContent = "복사 실패"; }
  setTimeout(() => { b.textContent = "복사"; }, 1600);
}));
