// 웹 위키 화면 동작: 찾기, 근거 창, 목차의 읽는 자리. 이 파일이 없어도 글과 링크는 그대로 읽힌다.
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const up = document.body.dataset.up || '';
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e };

// ── 색인: 처음 찾을 때 한 번만 받는다
let load; const index = () => load ||= fetch(up + 'assets/search.json').then(r => { if (!r.ok) throw r.status; return r.json() }).catch(e => { load = null; throw e });
// 표기를 맞춘다: 이차→2차, C알파·Calpha→Cα, 108회 3교시 6번→108-3-6
const norm = s => s.toLowerCase().normalize('NFKC').replace(/(\d+)\s*회\s*(\d)\s*교시\s*(\d+)\s*번?/g, '$1-$2-$3').replace(/이차/g, '2차').replace(/일차/g, '1차')
  .replace(/알파|alpha/g, 'α').replace(/감마|gamma/g, 'γ').replace(/시그마|sigma/g, 'σ').replace(/phi/g, 'φ').replace(/타우|tau/g, 'τ').replace(/′/g, "'").replace(/[\s·,.()/_{}\\^]/g, '').replace(/(?<!\d)-|-(?!\d)/g, '');
// 찾는 말 하나를 쓸 수 있는 표기들로: ca는 Cα로도 본다
const forms = s => { const k = norm(s); return k ? [...new Set([k, k.replace(/^ca(?=$|cc)/, 'cα')])] : [] };

function search(d, text) {
  const whole = forms(text), parts = text.trim().split(/\s+/).map(forms).filter(x => x.length), out = { t: [], s: [], r: [], w: [] }; if (!whole.length) return out;
  const hit = s => { const n = norm(s); return whole.some(k => n.includes(k)) ? 1 : parts.length > 1 && parts.every(p => p.some(k => n.includes(k))) ? 2 : 0 };  // 1 붙여 쓴 말 그대로, 2 낱말이 모두 있음
  const no = whole[0].replace(/회$/, ''), num = /^\d{2,3}(-\d.*)?$/.test(no);
  for (const [name, url, cat, n, nums, syn, used] of d.t) {
    const at = num && nums.split(' ').map(x => x.replace('+', '')).findIndex(x => no.split('-').length > 2 ? x === no : x.startsWith(no.includes('-') ? no : no + '-'));
    const hitNum = num && at >= 0 && nums.split(' ')[at], a = norm(name);
    const rank = hitNum ? 0 : whole.includes(a) ? 0 : whole.some(k => a.startsWith(k)) ? 1 : hit(name) === 1 ? 2 : syn.split('|').some(x => hit(x) === 1) ? 3 : hit(name + ' ' + syn) ? 4 : 9;
    if (rank < 9) (url ? out.t : out.w).push({ name, url, rank, n, used, why: hitNum ? `기출 ${hitNum.replace('+', '')}` + (hitNum.endsWith('+') ? '(함께 나온 주제)' : '') : `${d.b[cat]} · 기출 ${n}회` });
  }
  if (!num) {
    for (const [name, url, head, body] of d.s) { const h = hit(head), b = hit(name + ' ' + head + ' ' + body); if (h || b) out.s.push({ name: `${name} › ${head}`, url, rank: h ? h - 1 : hit(body) === 1 ? 2 : 3, body }) }
    for (const [name, bib, url, body] of d.r) { const h = hit(name + ' ' + bib + ' ' + body); if (h) out.r.push({ name, url, rank: h, body: bib }) }
  }
  for (const key in out) out[key].sort((a, b) => a.rank - b.rank || (b.n || 0) - (a.n || 0));
  return out;
}
// 찾은 말 둘레만 잘라 보여 준다
function around(body, text) {
  const low = body.toLowerCase(), q = text.trim();
  const at = [q, q.replace(/이차/g, '2차'), q.replace(/2차\s*/g, '2차'), q.replace(/알파|alpha/gi, 'α'), q.replace(/^ca/i, 'Cα'), ...q.split(/\s+/)].map(x => [low.indexOf(x.toLowerCase()), x.length]).find(x => x[0] >= 0);
  if (!at) return el('small', '', body.slice(0, 70) + (body.length > 70 ? '…' : ''));
  const [i, n] = at, a = Math.max(0, i - 28), z = i + n + 46; return el('small', '', (a ? '…' : '') + body.slice(a, i), el('mark', '', body.slice(i, i + n)), body.slice(i + n, z) + (z < body.length ? '…' : ''));
}
function wire(box) {
  const q = $('input', box), hits = $('.hits', box); let turn = 0;
  const draw = async () => {
    const text = q.value, me = ++turn; if (!text.trim()) { hits.replaceChildren(); return }
    let d; try { d = await index() } catch { hits.replaceChildren(el('p', '', '찾기 자료를 받지 못했습니다. 인터넷 연결을 확인하고 다시 입력해 주세요.')); return }
    if (me !== turn) return;
    const r = search(d, text), kids = [];
    const part = (title, list, max, make) => { if (list.length) kids.push(el('h3', '', title), ...list.slice(0, max).map(make)) };
    const link = (x, sub) => { const a = el('a', '', el('b', '', x.name), sub); a.href = up + x.url; return a };
    part('글', r.t, 6, x => link(x, el('small', '', x.why)));
    part('글 속', r.s, 6, x => link(x, around(x.body, text)));
    part('문헌', r.r, 5, x => link(x, el('small', '', x.body)));
    part(`준비 중인 주제 ${r.w.length}개`, r.w, 6, x => { const b = el('button', '', el('b', '', x.name), el('small', '', x.why)); b.type = 'button'; b.onclick = () => soon(x.name); return b });
    hits.replaceChildren(...(kids.length ? kids : [el('p', '', `"${text.trim()}"에 맞는 글이나 문헌이 없습니다. 짧은 낱말이나 기출 번호(예: 108-3-6)로 찾아보세요.`)]));
  };
  q.addEventListener('input', draw); q.addEventListener('focus', () => index().catch(() => {}), { once: true });
  q.addEventListener('keydown', e => {
    const as = $$('a,button', hits); if (!as.length) return;
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); as[0].click() } else if (e.key === 'ArrowDown') { e.preventDefault(); as[0].focus() }
  });
  hits.addEventListener('keydown', e => { const as = $$('a,button', hits), i = as.indexOf(document.activeElement); if (e.key === 'ArrowDown' && as[i + 1]) { e.preventDefault(); as[i + 1].focus() } if (e.key === 'ArrowUp') { e.preventDefault(); (as[i - 1] || q).focus() } });
  if (q.value) draw();
}
$$('[data-find]').forEach(wire);

// ── 모든 화면의 찾기
let finder;
function openFinder(e) {
  e?.preventDefault(); const home = $('[data-find] input'); if (home) { home.focus(); home.scrollIntoView({ block: 'center' }); return }
  if (!finder) {
    finder = el('dialog'); finder.id = 'finder'; finder.setAttribute('aria-label', '찾기');
    finder.innerHTML = '<div class="find"><div class="row"><div><label for="fq">찾기</label><input id="fq" type="search" autocomplete="off" placeholder="과재하, Cα, 108-3-6"></div><button type="button" class="x">닫기</button></div><div class="hits" role="status" aria-live="polite"></div></div>';
    document.body.append(finder); wire(finder); $('.x', finder).onclick = () => finder.close(); shut(finder);
    finder.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); finder.close() } });  // 찾기 칸에서 Esc를 한 번만 눌러도 닫힌다
  }
  finder.showModal(); $('input', finder).select();
}
$('.findb')?.addEventListener('click', openFinder);
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !$('dialog[open]')) openFinder(e) });

// ── 아래에서 올라오는 창(근거, 준비 중인 주제)
const shut = d => { d.addEventListener('click', e => { if (e.target === d) d.close(); if (e.target.closest?.('a[href]')) d.close() }) };
let sheet;
function show(title, kids, more) {
  if (!sheet) { sheet = $('#sheet') || document.body.appendChild(el('dialog')); sheet.id = 'sheet'; sheet.setAttribute('aria-labelledby', 'sheet-t'); shut(sheet) }
  const h = el('h2', '', title), x = el('button', 'btn', '닫기'); h.id = 'sheet-t'; x.type = 'button'; x.onclick = () => sheet.close();
  sheet.replaceChildren(h, ...kids, el('p', 'act', ...(more || []), x)); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0;
}
$$('a.c').forEach(a => a.addEventListener('click', e => {
  const li = document.getElementById('r-' + a.dataset.r); if (!li) return; e.preventDefault();
  const kids = [...li.children].map(n => { const c = n.cloneNode(true); c.removeAttribute('id'); return c });
  if (a.dataset.at) kids.unshift(el('p', '', '이 문장의 근거 자리: ', el('strong', '', a.dataset.at)));
  const go = el('a', 'btn', '참고문헌에서 보기'); go.href = '#r-' + a.dataset.r;
  show(`근거 ${a.textContent}`, kids, [go]);
}));
$$('a.c').forEach(a => { const sn = a.closest('.cg')?.nextElementSibling; if (!sn?.classList.contains('sn')) return; for (const [ev, on] of [['mouseenter', 1], ['mouseleave', 0]]) a.addEventListener(ev, () => sn.classList.toggle('hot', !!on)) });

async function soon(name) {
  let t; try { t = (await index()).t.find(x => x[0] === name) } catch { }
  const kids = [el('p', '', '아직 글이 없는 주제입니다.' + (t ? ` 기출에는 ${t[3]}회 나왔습니다.` : ''))];
  if (t?.[6].length) { const ul = el('ul'); for (const [title, url, head] of t[6]) { const a = el('a', '', head ? `${title} › ${head}` : title); a.href = up + url; ul.append(el('li', '', a)) } kids.push(el('p', '', '이 주제를 함께 다룬 글:'), ul) }
  finder?.close(); show(name, kids);
}
$$('[data-soon]').forEach(b => b.addEventListener('click', () => soon(b.dataset.soon)));

// ── 목차: 지금 읽는 절
const heads = $$('.gw section>h2[id]'), marks = $$('.rail .strata a');
if (marks.length) {
  const spy = () => { let now = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 160) now = i }); const id = now < 0 ? '' : heads[now].id; let hit = false;
    marks.forEach(m => { const on = m.hash === '#' + id; hit ||= on; m.classList.toggle('on', on); on ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current') });
    if (!hit && now >= 0) marks.at(-1).classList.add('on');
    if (bar && bar.dataset.id !== id) { bar.dataset.id = id; bar.replaceChildren(...(now < 0 ? [] : [...heads[now].childNodes].filter(n => n.className !== 'hl').map(n => n.cloneNode(true)))) } };
  const bar = $('.mt summary span');
  let wait; addEventListener('scroll', () => { wait ||= requestAnimationFrame(() => { wait = 0; spy() }) }, { passive: true }); spy();
}
$$('.mt .strata a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
// 위쪽 목차는 Esc를 누르거나 초점이 밖으로 나가면 접는다(펼친 채로 두면 다음 초점을 가린다)
const mt = $('.mt');
mt?.addEventListener('keydown', e => { if (e.key === 'Escape' && mt.open) { mt.open = false; $('summary', mt).focus() } });
mt?.addEventListener('focusout', e => { if (e.relatedTarget && !mt.contains(e.relatedTarget)) mt.open = false });
// 글자만 크게 키운 화면에서 묶어 둔 말이 화면 밖으로 나가면 풀어 준다
const loosen = () => { const w = document.documentElement.clientWidth; $$('main .nb').forEach(n => { n.style.whiteSpace = ''; if (n.getBoundingClientRect().right > w) n.style.whiteSpace = 'normal' }) };
loosen(); addEventListener('resize', loosen); document.fonts?.ready.then(loosen);

// ── 첫 화면 주상도: 이름을 가리키면 그 층을 밝힌다
const core = $$('.core .ly'), lead = $$('.column svg path');
$$('.column a').forEach((a, i) => { for (const [ev, on] of [['mouseenter', 1], ['focus', 1], ['mouseleave', 0], ['blur', 0]]) a.addEventListener(ev, () => { core[i].classList.toggle('on', !!on); lead[i].classList.toggle('on', !!on) }) });
// ── 그림 크게 보기: 그림과 설명, 출처를 함께 띄운다. 스크립트가 없으면 원문 그림 파일이 열린다
let zoom;
function enlarge(fig) {
  if (!zoom) { zoom = document.body.appendChild(el('dialog')); zoom.id = 'zoom'; zoom.setAttribute('aria-labelledby', 'zoom-t'); shut(zoom) }
  const pic = $('.plate img', fig) || $('.svgw svg', fig), cap = $('figcaption', fig).cloneNode(true), copy = pic.cloneNode(true), x = el('button', 'x', '닫기'), t = el('span', '', $('b', cap).textContent.replace(/\.$/, ''));
  t.id = 'zoom-t'; x.type = 'button'; x.onclick = () => zoom.close(); copy.removeAttribute('loading'); $$('[id]', cap).forEach(n => n.removeAttribute('id'));
  const w = el('div', 'zw' + (pic.tagName === 'IMG' ? ' src' : ''), copy); w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', '그림. 옆으로 밀어 볼 수 있습니다');
  const head = el('div', 'zh', t, x), size = pic.getBoundingClientRect(); zoom.replaceChildren(head, w, cap); zoom.showModal();
  copy.style.setProperty('--w', Math.floor((innerHeight - head.offsetHeight - cap.offsetHeight - 36) * size.width / size.height) + 'px');  // 창 높이에 맞는 폭
}
$$('figure').forEach(fig => $$('.plate,.svgw,.zb', fig).forEach(b => { b.hidden = false; b.classList.add('zi'); b.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || String(getSelection())) return; e.preventDefault(); enlarge(fig) }) }));
// 접어 둔 칸: 그 안을 가리키는 링크를 누르면 펼친다
const unfold = () => { const t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))), d = t && t.closest('details.more'); if (d && !d.open) { d.open = true; t.scrollIntoView() } };
addEventListener('hashchange', unfold); unfold();
// 종이로 뽑을 때는 접어 둔 칸을 펼치고, 아직 안 받은 그림도 받는다
addEventListener('beforeprint', () => { $$('details.more').forEach(d => { d.open = true }); $$('img[loading=lazy]').forEach(i => { i.loading = 'eager' }) });
// 복사
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => { const old = b.textContent; try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '복사했습니다' } catch { b.textContent = '복사하지 못했습니다' } setTimeout(() => b.textContent = old, 1800) }));
})();
