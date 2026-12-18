// Medicine page behaviour (generated site; source: src/pml/site_assets/sheet.js).
// Reads the page's data from <script type="application/json" id="data"> (written by pml.site) and draws
// the condition picker, the 100-person icon arrays, the side-effect lists, the benefit section and the cards.
// Same behaviour as the approved draft sheets in outputs/handout_drafts/.
(function () {
  const D = JSON.parse(document.getElementById("data").textContent);
  const V = D.views, KEYS = Object.keys(V), BRAND = D.brand;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
  const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
  const NS_SHOW = 6;
  let cond = KEYS[0];

  function icons(svg, groups) {
    let i = 0, out = "";
    const put = (fill, op) => { out += `<use href="#pp" x="${(i % 10) * 10}" y="${Math.floor(i / 10) * 12}" width="10" height="12" style="fill:${fill}" opacity="${op}"/>`; i++; };
    for (const [n, fill, op] of groups) { for (let k = 0; k < n && i < 100; k++) put(fill, op || 1); }
    while (i < 100) put("var(--empty)", 1);
    svg.innerHTML = out;
  }
  const split = (a, p) => { const base = Math.round(Math.min(a, p)); return [base, Math.max(Math.round(a - p), 0)]; };

  function row(r, j, sig, max) {
    const [nm, sub, a, p] = r, d = a - p;
    return `<button class="se${sig ? "" : " ns"}" data-i="${j}" data-s="${sig ? 1 : 0}" aria-pressed="false">
    <span class="nm">${esc(nm)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>
    <span class="num">${fmt(a)} vs ${fmt(p)}<small>${sig ? `+${fmt(Math.round(d * 10) / 10)} in 100` : "in 100"}</small></span>
    <span class="bars" aria-hidden="true"><div style="width:${a / max * 100}%;background:var(--extra)"></div><div style="width:${Math.max(p / max * 100, .6)}%;background:var(--base)"></div></span></button>`;
  }

  function show(sig, j) {
    const c = V[cond], list = sig ? c.sig : c.ns;
    if (!list || !list.length) return;
    const [nm, , a, p, nnh] = list[j], [base, ex] = split(a, p);
    icons($("#arr"), [[base, "var(--base)"], [ex, "var(--extra)", sig ? 1 : .45]]);
    $("#arr").setAttribute("aria-label", `${fmt(a)} in 100 on ${BRAND}, ${fmt(p)} in 100 on placebo`);
    $("#cap").innerHTML = sig
      ? `<strong>${esc(nm)}</strong>: <b>${fmt(a)} in 100</b> people taking ${esc(BRAND)} had this, compared with <b>${fmt(p)} in 100</b> taking placebo. So about <b>${ex} in 100</b> had it because of ${esc(BRAND)}.`
      : a < p ? `<strong>${esc(nm)}</strong>: <b>${fmt(a)} in 100</b> on ${esc(BRAND)} and <b>${fmt(p)} in 100</b> on placebo. It was not more common on ${esc(BRAND)}.`
      : `<strong>${esc(nm)}</strong>: <b>${fmt(a)} in 100</b> on ${esc(BRAND)} and <b>${fmt(p)} in 100</b> on placebo. The difference could be chance.`;
    $("#nn").textContent = sig && nnh ? `About 1 extra person in every ${nnh} who take ${BRAND}.` : "";
    document.querySelectorAll(".se").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.i === j && b.dataset.s === (sig ? "1" : "0"))));
  }

  function render() {
    const c = V[cond], all = c.sig.concat(c.ns);
    const max = Math.max(10, Math.ceil(Math.max(0, ...all.map(r => r[2])) / 10) * 10);
    document.querySelectorAll(".pick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === cond)));
    $("#se-src").textContent = c.src;
    $("#se-grid").style.display = all.length ? "" : "none";   // no placebo-controlled side-effect table for this use
    $("#sigwrap").style.display = c.sig.length ? "" : "none";
    $("#sig").innerHTML = c.sig.map((r, j) => row(r, j, true, max)).join("");
    $("#ns-h").style.display = c.ns.length ? "" : "none";
    $("#ns-note").style.display = c.ns.length ? "" : "none";
    // a long "not clearly more common" list starts short: the first NS_SHOW rows, then a button for the rest
    const rows = c.ns.map((r, j) => row(r, j, false, max));
    $("#ns").innerHTML = rows.length > NS_SHOW + 2
      ? rows.slice(0, NS_SHOW).join("") + `<button class="more" type="button">Show ${rows.length - NS_SHOW} more</button><div id="ns-rest" hidden>${rows.slice(NS_SHOW).join("")}</div>`
      : rows.join("");
    $("#stop").textContent = c.stop;
    c.sig.length ? show(true, 0) : show(false, 0);
    const b = c.ben, ben = $("#ben");
    ben.className = b.arr ? "ben" : "ben flat";
    if (b.arr) {
      ben.innerHTML = `<figure class="fig"><svg class="arr" id="barr" viewBox="0 0 100 120" role="img" aria-label="${esc(b.arr.label)}"></svg><figcaption class="cap">${b.cap}</figcaption><div class="key">${b.arr.keys.map(([col, t]) => `<span><i style="background:${col}"></i>${esc(t)}</span>`).join("")}</div></figure><div>${b.html}</div>`;
      icons($("#barr"), b.arr.groups);
    } else ben.innerHTML = b.html;
    $("#long").innerHTML = c.cards + D.common;
    // mark the dose row(s) for the chosen condition (data-v lists the condition keys a row applies to)
    document.querySelectorAll("table.dose tbody tr").forEach(r => r.classList.toggle("on", (r.dataset.v || "").split(" ").includes(cond)));
  }

  document.querySelector(".pick").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cond = b.dataset.c; history.replaceState(null, "", "#" + cond); render(); });
  document.querySelector(".list").addEventListener("click", e => {
    const m = e.target.closest(".more");
    if (m) { $("#ns-rest").hidden = false; m.remove(); return; }
    const b = e.target.closest(".se"); if (!b) return; show(b.dataset.s === "1", +b.dataset.i);
  });
  function fromHash() { const h = decodeURIComponent(location.hash.slice(1)); if (V[h]) cond = h; render(); }
  window.addEventListener("hashchange", fromHash);
  fromHash();
})();
