// 마크다운 글(content/posts/*.md)을 읽어 docs/에 사이트를 만든다(GitHub Pages가 docs/를 보여 준다). 외부 패키지 없음.
//   node build.mjs          만들기
//   node build.mjs --serve  만들고 http://localhost:4321/blog/ 로 보여 주기(이 컴퓨터에서만)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, rmSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, normalize, sep } from "node:path";

const ROOT = import.meta.dirname, OUT = join(ROOT, "docs"), BASE = "/blog/", ORIGIN = "https://bots-on-duty.github.io";
const SITE = { name: "Bots on Duty", ko: "게으른 나를 위한 AI" };
const CATS = { "AI 입문": "blue", "AI 협업": "orange", "AI 안내서": "green" };

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => s.split(/(`[^`]+`)/).map((p) => p.startsWith("`") && p.length > 2
  ? `<code>${esc(p.slice(1, -1))}</code>`
  : esc(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#[^)\s]*)\)/g, '<a href="$2">$1</a>')
      // 날짜는 중간에서 줄이 바뀌지 않게 묶는다(태그 안의 주소는 건드리지 않음)
      .replace(/<[^>]*>|\d{4}\. \d{1,2}\. \d{1,2}\.\)?|(?:\d{4}년 )?\d{1,2}월(?: \d{1,2}일)?/g, (m) => m.startsWith("<") ? m : `<span class="nb">${m}</span>`)).join("");

function parse(file) {
  const [, head, body] = readFileSync(join(ROOT, "content/posts", file), "utf8").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = Object.fromEntries(head.split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
  return { ...meta, slug: file.replace(/\.md$/, ""), body };
}
function video(id, vertical, title) {
  return `<div class="video${vertical ? " vertical" : ""}"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
}
function render(post) {
  const lines = post.body.split("\n"), out = []; let i = 0;
  const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
  while (i < lines.length) {
    const l = lines[i]; let m;
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("```")) { const b = []; i++; while (i < lines.length && !lines[i].startsWith("```")) b.push(lines[i++]); i++;
      out.push(`<div class="code"><button type="button" class="copy">복사</button><pre><code>${esc(b.join("\n"))}</code></pre></div>`); continue; }
    if ((m = l.match(/^\{\{< youtube (?:id=)?"?([\w-]{11})"? >\}\}$/))) { out.push(video(m[1], post.vertical === "true", post.title)); i++; continue; }
    if ((m = l.match(/^(#{2,3}) (.+)$/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (l.startsWith("> ")) { const b = []; while (lines[i]?.startsWith("> ")) b.push(lines[i++].slice(2)); out.push(`<blockquote><p>${inline(b.join(" "))}</p></blockquote>`); continue; }
    if (l.startsWith("|")) { const r = []; while (lines[i]?.startsWith("|")) r.push(lines[i++]); const [h, , ...rows] = r;
      out.push(`<div class="table"><table><thead><tr>${cells(h).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((x) => `<tr>${cells(x).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); continue; }
    const list = /^(- |\d+\. )/;
    if (list.test(l)) { const tag = l.startsWith("- ") ? "ul" : "ol", b = []; while (list.test(lines[i] ?? "")) b.push(lines[i++].replace(list, "")); out.push(`<${tag}>${b.map((x) => `<li>${inline(x)}</li>`).join("")}</${tag}>`); continue; }
    out.push(`<p>${inline(l)}</p>`); i++;
  }
  return out.join("\n");
}
const day = (d) => { const [y, m, n] = d.split("-").map(Number); return `<time datetime="${d}">${y}년 ${m}월 ${n}일</time>`; };
const tag = (p) => `<span class="tag ${CATS[p.category] ?? "blue"}">${esc(p.category)}</span>`;

// 다른 사이트로 가는 링크는 모두 새 창으로 연다.
const newTab = (html) => html.replace(/<a ([^>]*href="https?:\/\/[^>]*)>/g, '<a $1 target="_blank" rel="noopener">');
const page = (title, desc, main, path = "", type = "website") => newTab(`<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${ORIGIN}${BASE}${path}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${SITE.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${ORIGIN}${BASE}${path}"><meta property="og:image" content="${ORIGIN}${BASE}avatar.jpg">
<link rel="alternate" type="application/rss+xml" title="${SITE.name}" href="${BASE}index.xml">
<title>${esc(title)}</title><link rel="icon" href="${BASE}avatar.jpg"><link rel="stylesheet" href="${BASE}style.css"></head>
<body><a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="bar"><div class="wrap"><a class="brand" href="${BASE}">${SITE.name}</a>
<nav aria-label="주 메뉴"><a href="${BASE}#posts">글</a><a href="https://www.youtube.com/@bots-on-duty">유튜브</a><a href="https://github.com/bots-on-duty/ai-guides">안내서</a></nav></div></header>
<main id="main">${main}</main>
<footer><div class="wrap"><p>${SITE.name} · ${SITE.ko}</p><p><a href="https://www.youtube.com/@bots-on-duty">유튜브</a> <a href="https://github.com/bots-on-duty">GitHub</a></p></div></footer>
<script src="${BASE}site.js"></script></body></html>`);

function build() {
  const posts = readdirSync(join(ROOT, "content/posts")).filter((f) => f.endsWith(".md")).map(parse).sort((a, b) => b.date.localeCompare(a.date));
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT); cpSync(join(ROOT, "static"), OUT, { recursive: true });
  const filters = ["전체", ...Object.keys(CATS).filter((c) => posts.some((p) => p.category === c))];
  const home = `<section class="hero"><div class="wrap"><div><h1>${SITE.ko}</h1>
<p>센 AI 하나보다 여러 AI가 서로 확인하는 편이 낫지 않을까. 직접 굴려 보며 확인한 기록을 남깁니다.</p>
<a class="button" href="https://www.youtube.com/@bots-on-duty">유튜브 채널 보기</a></div>
<img src="${BASE}avatar.jpg" width="400" height="400" alt="해먹에서 자는 나무늘보와, 그 아래 책상에서 일하는 수달·비버·여우"></div></section>
<section class="wrap" id="posts" tabindex="-1"><div class="head"><h2>글</h2><div class="filters" role="group" aria-label="분류">${filters.map((c, n) => `<button type="button" data-cat="${n ? esc(c) : ""}" aria-pressed="${!n}">${esc(c)}</button>`).join("")}</div></div>
<ul class="posts">${posts.map((p) => `<li data-cat="${esc(p.category)}"><a href="${BASE}${p.slug}/"><div class="meta">${tag(p)}${day(p.date)}${/\{\{< youtube/.test(p.body) ? "<span>영상 있음</span>" : ""}</div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></a></li>`).join("")}</ul><nav class="pager" aria-label="글 목록 쪽" hidden></nav></section>`;
  writeFileSync(join(OUT, "index.html"), page(`${SITE.name} · ${SITE.ko}`, "여러 AI를 직접 써 보며 확인한 기록", home));
  for (const p of posts) {
    mkdirSync(join(OUT, p.slug));
    writeFileSync(join(OUT, p.slug, "index.html"), page(`${p.title} | ${SITE.name}`, p.description,
      `<article class="wrap post"><header><div class="meta">${tag(p)}${day(p.date)}</div><h1>${esc(p.title)}</h1><p class="lead">${esc(p.description)}</p></header>\n${render(p)}\n<p class="back"><a href="${BASE}#posts">글 목록으로</a></p></article>`, `${p.slug}/`, "article"));
  }
  const url = (p) => `${ORIGIN}${BASE}${p ? p.slug + "/" : ""}`;
  writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[null, ...posts].map((p) => `<url><loc>${url(p)}</loc>${p ? `<lastmod>${p.date}</lastmod>` : ""}</url>`).join("")}</urlset>\n`);
  writeFileSync(join(OUT, "index.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE.name}</title><link>${url()}</link><description>${SITE.ko}</description><language>ko</language>${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${url(p)}</link><guid>${url(p)}</guid><pubDate>${new Date(p.date + "T00:00:00+09:00").toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join("")}</channel></rss>\n`);
  writeFileSync(join(OUT, "404.html"), page(`페이지가 없습니다 | ${SITE.name}`, "찾는 페이지가 없습니다.", `<section class="wrap post"><h1>페이지가 없습니다</h1><p>주소가 바뀌었거나 지워진 글입니다.</p><p><a href="${BASE}">첫 화면으로</a></p></section>`));
  writeFileSync(join(OUT, ".nojekyll"), "");
  console.log(`글 ${posts.length}편을 docs/에 만들었습니다.`);
}
build();
if (process.argv.includes("--serve")) {
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg", ".xml": "application/xml; charset=utf-8" };
  createServer((q, r) => {
    let path; try { path = decodeURIComponent(new URL(q.url, "http://x").pathname); } catch { return r.writeHead(400).end(); }
    if (path === "/" || path === "/blog") return r.writeHead(302, { location: BASE }).end();
    let f = normalize(join(OUT, path.startsWith(BASE) ? path.slice(BASE.length) : "404")); if (path.endsWith("/")) f = join(f, "index.html");
    if (!f.startsWith(OUT + sep) || !existsSync(f) || !extname(f)) return r.writeHead(404, { "content-type": types[".html"] }).end("페이지가 없습니다.");
    r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }).end(readFileSync(f));
  }).listen(4321, "127.0.0.1", () => console.log("http://localhost:4321/blog/"));
}
