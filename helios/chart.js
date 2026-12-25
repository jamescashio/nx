// A small line chart in the page's own type and colors. Lines are SVG; every label is real text, so it follows the text size control and both themes.
// o: { x: [min, max], y: [min, max], xt: [[value, label]], yt: [[value, label]], xl: 'axis label', bands: [{ pts, fill }], series: [{ pts, c, w, dash, dots, label, at, cls }], marks: [{ x, y, label }] }
export function lineChart(el, o) {
  if (!el) return; const [x0, x1] = o.x, [y0, y1] = o.y, X = v => (v - x0) / (x1 - x0) * 100, Y = v => (1 - (v - y0) / (y1 - y0)) * 100, f = v => v.toFixed(2), P = p => p.map(([a, b], i) => (i ? 'L' : 'M') + f(X(a)) + ' ' + f(Y(b))).join('');
  let svg = '', h = '';
  for (const b of o.bands || []) svg += `<path d="${P(b.pts)}L${f(X(b.pts[b.pts.length - 1][0]))} 100L${f(X(b.pts[0][0]))} 100Z" style="fill:${b.fill};stroke:none"/>`;
  for (const [v] of o.yt || []) svg += `<path class="g" d="M0 ${f(Y(v))}H100"/>`;
  for (const s of o.series) svg += `<path d="${P(s.pts)}" style="stroke:${s.c};stroke-width:${s.w || 2}${s.dash ? ';stroke-dasharray:' + s.dash : ''}"/>`;
  for (const [v, t] of o.yt || []) h += `<span class="ly" style="top:${f(Y(v))}%">${t}</span>`;
  for (const [v, t] of o.xt || []) h += `<span class="lx" style="left:${f(X(v))}%">${t}</span>`;
  for (const s of o.series) { if (s.dots) for (const [a, b] of s.pts) h += `<i style="left:${f(X(a))}%;top:${f(Y(b))}%;background:${s.c}"></i>`; if (s.label) { const [a, b] = s.at || s.pts[s.pts.length - 1]; h += `<b class="${s.cls || 'up'}" style="left:${f(X(a))}%;top:${f(Y(b))}%;color:${s.tc || s.c}">${s.label}</b>`; } }
  for (const m of o.marks || []) h += `<u style="left:${f(X(m.x))}%"></u><i class="m" style="left:${f(X(m.x))}%;top:${f(Y(m.y))}%"></i><b class="mk${m.dn ? ' d' : X(m.x) > 55 ? ' r' : ''}" style="left:${f(X(m.x))}%;top:${f(Y(m.y))}%">${m.label}</b>`;
  el.innerHTML = `<div class="lcp"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${h}</div>` + (o.xl ? `<span class="lxl">${o.xl}</span>` : '');
}

// Before and after on one line per row, against one or more marked values.
// o: { x: [min, max], rows: [[label, before, after, note]], lines: [[value, label]], xt: [[value, label]], a: 'Before', b: 'Now', xl: 'axis label' }. A value past the end is written 'over', to the left of the dot.
export function pairChart(el, o) {
  if (!el) return; const [x0, x1] = o.x, X = v => Math.max(0, Math.min(100, (v - x0) / (x1 - x0) * 100)).toFixed(2);
  const N = v => v.toLocaleString('en-US'), row = ([n, a, b]) => { const bb = Math.min(b, x1), over = b > x1; return `<div class="pr"><span class="pn">${n}</span><div class="pt">${o.lines.map(([v]) => `<u style="left:${X(v)}%"></u>`).join('')}${a === b ? '' : `<s style="left:${X(Math.min(a, bb))}%;width:${(X(Math.max(a, bb)) - X(Math.min(a, bb))).toFixed(2)}%"></s><i class="a" style="left:${X(a)}%"></i><em class="${a < b ? 'l' : 'r'}" style="left:${X(a)}%">${N(a)}</em>`}<i class="b" style="left:${X(bb)}%"></i><b${over ? ' class="o"' : a > b ? ' class="w"' : ''} style="left:${X(bb)}%">${over ? o.ov || 'over ' + x1 : N(b)}</b></div></div>`; };
  el.innerHTML = `<div class="pk"><span><i class="a"></i>${o.a}</span><span><i class="b"></i>${o.b}</span></div><div class="ph"><span class="pn"></span><div class="pt">${o.lines.map(([v, t]) => `<span style="left:${X(v)}%">${t}</span>`).join('')}</div></div>${o.rows.map(row).join('')}${o.xl ? `<span class="pl">${o.xl}</span>` : ''}`;
}
