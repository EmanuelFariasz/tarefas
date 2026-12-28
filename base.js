// Base da interface: ícones, dados derivados, alterações com desfazer e linha de tarefa
const C = Core, D = Dados, R = D.rec, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nid = (p = 'n') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const COR = { vinho: ['#b0275b', 'Vinho'], vermelho: ['#d1453b', 'Vermelho'], laranja: ['#d9730d', 'Laranja'], amarelo: ['#a88203', 'Amarelo'], oliva: ['#7d8a1f', 'Oliva'], verde: ['#2f8f3a', 'Verde'], menta: ['#1f9e83', 'Menta'], ciano: ['#1590b0', 'Ciano'], azul: ['#3b74e6', 'Azul'], roxo: ['#8a4fd3', 'Roxo'], lavanda: ['#b05fd6', 'Lavanda'], rosa: ['#d9508f', 'Rosa'], cinza: ['#777d86', 'Cinza'], grafite: ['#4b5563', 'Grafite'], marrom: ['#96694a', 'Marrom'] };
const cor = k => (COR[k] || COR.cinza)[0];
const TEMAS = { planner: ['Planner', '#0062ff'], grafite: ['Grafite', '#3d4a60'], vermelho: ['Vermelho', '#cf3f34'], tangerina: ['Tangerina', '#c56a08'], lavanda: ['Lavanda', '#7a5cc9'], ceu: ['Céu', '#1d7fc4'], folha: ['Folha', '#3b7d3a'], framboesa: ['Framboesa', '#b9326b'], petroleo: ['Petróleo', '#0d7377'], cacau: ['Cacau', '#7a5340'] };
const I = {}; {
  const s = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const cx = '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16"/>';
  Object.assign(I, {
    entrada: s('<path d="M4 13l2-8h12l2 8v5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><path d="M4 13h5a3 3 0 0 0 6 0h5"/>'), hoje: s(cx), breve: s(cx + '<path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01" stroke-width="2.2"/>'),
    filtro: s('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
    relat: s('<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M7.5 13l2.5-3 3 4 3.5-5"/>'), busca: s('<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>'), mais: s('<path d="M12 5v14M5 12h14"/>'), menu: s('<path d="M4 7h16M4 12h16M4 17h16"/>'), pts: s('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>'),
    ajuste: s('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.5 1.5M16.5 16.5L18 18M18 6l-1.5 1.5M7.5 16.5L6 18"/>'), exibe: s('<path d="M5 7h9M18 7h1M5 12h2M11 12h8M5 17h9M18 17h1"/><circle cx="16" cy="7" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="16" cy="17" r="1.8"/>'),
    data: s('<rect x="4.5" y="5.5" width="15" height="14" rx="2"/><path d="M4.5 9.5h15M8.5 3.8v3M15.5 3.8v3"/>'), prazo: s('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/>'), rep: s('<path d="M5 11V9.5A2.5 2.5 0 0 1 7.5 7H18M15.5 4.5L18 7l-2.5 2.5M19 13v1.5a2.5 2.5 0 0 1-2.5 2.5H6M8.5 19.5L6 17l2.500-2.500"/>'),
    flag: s('<path d="M6 20V5c4-2.500 8 2.500 12 0v9c-4 2.500-8-2.500-12 0"/>'), etq: s('<path d="M4.500 11.500v-6a1 1 0 0 1 1-1h6l8 8-7 7z"/><path d="M8.500 8.500h.01" stroke-width="2.400"/>'), sino: s('<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500L19 18H5zM10 20.500h4"/>'), relogio: s('<circle cx="12" cy="12" r="7.500"/><path d="M12 7.500V12l3 2"/>'),
    com: s('<path d="M5 5.500h14v10h-8L7 19v-3.500H5z"/>'), sub: s('<circle cx="7" cy="6.500" r="2"/><circle cx="17" cy="17" r="2"/><path d="M7 8.500V13a4 4 0 0 0 4 4h4"/>'), ok: s('<path d="M6 12.500l4 4 8-9"/>'), x: s('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'), seta: s('<path d="M9 6l6 6-6 6"/>'), baixo: s('<path d="M6 9l6 6 6-6"/>'), volta: s('<path d="M15 6l-6 6 6 6"/>'),
    lapis: s('<path d="M5 19l1-4L16 5l3 3L9 18z"/>'), lixo: s('<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>'), dup: s('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-4h-11v11h4"/>'), link: s('<path d="M10 14l4-4M9 11l-2.500 2.500a3 3 0 0 0 4 4L13 15M15 13l2.500-2.500a3 3 0 0 0-4-4L11 9"/>'),
    mic: s('<rect x="9.500" y="4" width="5" height="9.500" rx="2.500"/><path d="M6.500 11.500a5.500 5.500 0 0 0 11 0M12 17v3"/>'), ia: s('<path d="M12 4l1.700 5.300L19 11l-5.300 1.700L12 18l-1.700-5.300L5 11l5.300-1.700z"/>'), clipe: s('<path d="M17 11l-5.500 5.500A3 3 0 0 1 7 12l6-6a2 2 0 0 1 3 3l-6 6"/>'), estrela: s('<path d="M12 4.500l2.300 4.800 5.200.7-3.800 3.600.9 5.200-4.600-2.500-4.600 2.500.9-5.200L4.500 10l5.200-.7z"/>'),
    proj: s('<path d="M9 5L7.500 19M16.500 5L15 19M5 9.500h15M4 14.500h15"/>'), modelo: s('<path d="M5 5h14v5H5zM5 14h6v5H5zM15 14h4v5h-4z"/>'), sol: s('<circle cx="12" cy="12" r="3.500"/><path d="M12 4v1.500M12 18.500V20M4 12h1.500M18.500 12H20M6.500 6.500l1 1M16.500 16.500l1 1M17.500 6.500l-1 1M7.500 16.500l-1 1"/>'),
    sofa: s('<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M4 12a1.500 1.500 0 0 1 3 0v2h10v-2a1.500 1.500 0 0 1 3 0v5H4zM6 17v2M18 17v2"/>'), prox: s('<rect x="4.500" y="5.500" width="15" height="14" rx="2"/><path d="M9 12.500h6M13 10l2.500 2.500L13 15"/>'), adia: s('<path d="M19 12a7 7 0 1 1-2.500-5.400M19 4v4h-4"/>'), nao: s('<circle cx="12" cy="12" r="7.500"/><path d="M7 7l10 10"/>'), foto: s('<rect x="4" y="6" width="16" height="13" rx="2"/><circle cx="12" cy="12.500" r="3"/>') });
}

/* ---------- dados derivados ---------- */
let T = [], F = [], P = [], S = [], L = [], Q = [], M = [], filhos = new Map(), coms = new Map(), hoje = C.hojeLocal();
const cfg = () => R.get('cfg') || { id: 'cfg', k: 'g', metaDia: 5, metaSem: 30, folgas: [0, 6], semana: 0, v: {} };
const poeCfg = p => D.poe({ ...cfg(), ...p });
const ENT = { id: 'entrada', n: 'Entrada', cor: 'azul' };
const proj = id => !id || id === 'entrada' ? ENT : R.get(id) || ENT;
const ord = (a, b) => (a.o || 0) - (b.o || 0);
const por = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
function deriva() {
  hoje = C.hojeLocal(); T = []; F = []; P = []; S = []; L = []; Q = []; M = []; filhos = new Map(); coms = new Map();
  for (const r of R.values()) { if (r.del) continue; if (r.k === 't') { (r.ok ? F : T).push(r); if (r.pa) por(filhos, r.pa, r); } else if (r.k === 'c') por(coms, r.t, r); else ({ p: P, s: S, l: L, f: Q, m: M })[r.k]?.push(r); }
  T = T.filter(t => !R.get(t.pj)?.arq); for (const a of [T, P, S, L, Q, M]) a.sort(ord); F.sort((a, b) => b.ok - a.ok); filhos.forEach(a => a.sort(ord)); coms.forEach(a => a.sort((x, y) => x.em - y.em));
}
const linhaProj = id => { const r = []; for (let x = id, i = 0; x && i < 9; i++) { r.push(x); x = R.get(x)?.pa; } return r; };
const SF = { nl: i => R.get(i)?.n, np: i => proj(i).n, ns: i => R.get(i)?.n, linha: linhaProj };
const filhosAb = id => (filhos.get(id) || []).filter(t => !t.ok);
const pai = t => { const p = t.pa && R.get(t.pa); return p && !p.del ? p : null; };
const naEntrada = t => !t.pj || t.pj === 'entrada';
const atras = t => t.due && (t.due.d < hoje || (t.due.d === hoje && t.due.h && t.due.h < C.horaLocal()));
const catalogo = () => ({ l: L.map(x => ({ id: x.id, n: x.n })), p: [{ id: 'entrada', n: 'Entrada' }, ...P.filter(p => !p.arq).map(x => ({ id: x.id, n: x.n }))], s: S.map(x => ({ id: x.id, n: x.n, pj: x.pj })) });
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const quando = d => { const r = C.rotulo(d); return /^(Hoje|Amanhã|Ontem)$/.test(r) ? r.toLowerCase() : /^\d/.test(r) ? 'em ' + r : (/^(Sáb|Dom)/.test(r) ? 'no ' : 'na ') + r.toLowerCase(); };
const paraQ = d => quando(d).replace(/^(em|na|no) /, '');

/* ---------- alterações com desfazer ---------- */
function desfazivel(msg, antes, evs = []) { toast(msg, 'Desfazer', () => { for (const [id, v] of antes) { const a = R.get(id); if (v) D.poe({ ...v }); else if (a) D.poe({ ...a, del: 1 }); } evs.forEach(D.apagaEv); }); }
function muda(ts, patch, msg) { ts = [].concat(ts); const antes = ts.map(t => [t.id, R.get(t.id)]); for (const t of ts) { const a = R.get(t.id), p = typeof patch === 'function' ? patch(a) : patch; if (p) D.poe({ ...a, ...p }); } if (msg) desfazivel(msg, antes); }
function conclui(t, sempre) {
  t = R.get(t.id); if (!t || t.fixo) return; const antes = [[t.id, t]], evs = [], c = cfg(), nx = t.due?.R && !sempre ? C.avanca(t.due, hoje) : null;
  if (nx) { D.poe({ ...t, due: nx }); evs.push(D.registra('ok', t)); if (c.reabre) for (const f of filhos.get(t.id) || []) if (f.ok) { antes.push([f.id, f]); D.poe({ ...f, ok: undefined }); } desfazivel(`Feita. Volta ${quando(nx.d)}.`, antes, evs); }
  else { const em = Date.now(), desce = x => { for (const f of filhosAb(x)) { antes.push([f.id, f]); D.poe({ ...f, ok: em }); evs.push(D.registra('ok', f)); desce(f.id); } }; D.poe({ ...t, ok: em }); evs.push(D.registra('ok', t)); desce(t.id); desfazivel(antes.length > 1 ? `Concluída com ${pl(antes.length - 1, 'subtarefa', 'subtarefas')}.` : 'Tarefa concluída.', antes, evs); }
  if (!c.ferias && D.feitasEm(hoje) === (c.metaDia || 5)) setTimeout(() => toast(`🎯 Meta do dia batida: ${c.metaDia || 5} tarefas!`), 500);
}
const reabre = t => { muda(t, { ok: undefined }, 'Tarefa reaberta.'); D.registra('reab', t); };
function apaga(ts, msg) { ts = [].concat(ts); const antes = []; const va = t => { if (antes.some(a => a[0] === t.id)) return; antes.push([t.id, t]); (filhos.get(t.id) || []).forEach(va); }; ts.forEach(va); for (const [, t] of antes) D.poe({ ...t, del: 1 }); ts.forEach(t => D.registra('del', t)); desfazivel(msg || (antes.length > 1 ? `${antes.length} tarefas excluídas.` : 'Tarefa excluída.'), antes); }
function novaT(r) { const os = T.filter(t => (t.pj || 'entrada') === (r.pj || 'entrada')); const s = D.poe({ k: 't', id: nid('n'), n: '', p: 4, l: [], pj: 'entrada', c: Date.now(), o: (os.length ? Math.max(...os.map(x => x.o || 0)) : 0) + 10, ...r }); T.push(s); D.registra('add', s); return s; }
function duplica(t, np) { const c = novaT({ ...t, id: nid('n'), c: Date.now(), o: (t.o || 0) + .5, pa: np || t.pa }); for (const f of filhosAb(t.id)) duplica(f, c.id); return c; }
const etiqueta = n => { const z = x => C.chave(x) || C.norm(x), a = L.find(l => z(l.n) === z(n)); if (a) return a.id; const l = D.poe({ id: nid('l'), k: 'l', n, cor: 'cinza', o: L.length }); deriva(); return l.id; };
const projeto = n => { const a = P.find(l => C.norm(l.n) === C.norm(n)); if (a) return a.id; const l = D.poe({ id: nid('p'), k: 'p', n, cor: 'azul', o: P.length }); deriva(); return l.id; };

/* ---------- textos ---------- */
function md(s, simples) {
  const g = [], gu = x => { g.push(x); return `\u0001${g.length - 1}\u0001`; }, curto = x => x.replace(/^https?:\/\/(www\.)?/, '').slice(0, simples ? 40 : 60);
  let h = e(s).replace(/`([^`]+)`/g, (_, x) => gu(`<code>${x}</code>`)).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, a, b) => gu(simples ? a : `<a href="${b}" target="_blank" rel="noopener">${a}</a>`)).replace(/https?:\/\/[^\s<]+/g, x => gu(simples ? curto(x) : `<a href="${x}" target="_blank" rel="noopener">${curto(x)}</a>`)).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>');
  if (!simples) h = h.replace(/^(?:- |\* |• )(.*)$/gm, '<span class="li">$1</span>').replace(/\n/g, '<br>').replace(/<\/span><br>/g, '</span>');
  return h.replace(/\u0001(\d+)\u0001/g, (_, i) => g[i]);
}
const corData = t => !t.due ? '' : atras(t) ? 'atr' : t.due.d === hoje ? 'hj' : t.due.d === C.mais(hoje, 1) ? 'am' : C.num(t.due.d) - C.num(hoje) < 7 ? 'sm' : '';
const durT = m => m ? (m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? C.p2(m % 60) : '') : m + 'min') : '';
const txData = (t, semDia) => [semDia ? '' : C.rotulo(t.due.d), t.due.h || ''].filter(Boolean).join(' ');

/* ---------- linha de tarefa ---------- */
let sel = null; // seleção múltipla
const recolhe = new Set(D.ls.g('rec-', []));
const hashP = t => naEntrada(t) ? 'entrada' : 'p-' + t.pj;
function meta(t, o) {
  const m = [], f = filhos.get(t.id) || [], c = coms.get(t.id);
  if (f.length) m.push(`<span class="sb">${I.sub}${f.filter(x => x.ok).length}/${f.length}</span>`);
  if (t.due && (!o.semDia || t.due.h || t.due.R)) m.push(`<button class="dt ${corData(t)}" data-a="data" aria-label="Data: ${e(C.rotulo(t.due.d))}">${I.data}${e(txData(t, o.semDia))}${t.due.R ? I.rep : ''}</button>`);
  if (t.du) m.push(`<span>${I.relogio}${durT(t.du)}</span>`);
  if (t.dl) { const k = C.num(t.dl) - C.num(hoje); m.push(`<span class="${k < 0 ? 'atr' : k < 3 ? 'pt' : ''}">${I.prazo}${k < 0 ? 'Prazo venceu ' + C.curta(t.dl) : k === 0 ? 'Prazo hoje' : k < 8 ? `Prazo em ${k}d` : 'Prazo ' + C.curta(t.dl)}</span>`); }
  if (t.rm?.length) m.push(`<span>${I.sino}${t.rm.length > 1 ? t.rm.length : ''}</span>`);
  if (c) m.push(`<span>${I.com}${c.length}</span>`);
  for (const l of t.l || []) { const x = R.get(l); if (x && !x.del) m.push(`<a class="et" href="#l-${l}" style="--c:${cor(x.cor)}">${I.etq}${e(x.n)}</a>`); }
  return m.join('');
}
function linhaT(t, o = {}) {
  const pp = !o.nivel && !o.semPai && pai(t), pr = proj(t.pj);
  return `<li class="tk p${t.p}${t.ok ? ' feita' : ''}${sel?.has(t.id) ? ' sel' : ''}" data-id="${t.id}" style="--n:${o.nivel || 0}"><button class="ck" data-a="${sel ? 'marca' : 'ok'}" ${t.fixo && !sel ? 'hidden' : ''} aria-label="${sel ? 'Selecionar' : t.ok ? 'Reabrir' : 'Concluir'}: ${e(t.n)}">${I.ok}</button>${o.arvore && filhosAb(t.id).length ? `<button class="abre${recolhe.has(t.id) ? '' : ' on'}" data-a="recolhe" aria-label="Mostrar ou esconder subtarefas">${I.seta}</button>` : ''}<div class="cp" data-a="abre"><div class="nm" role="link" tabindex="0">${md(t.n, 1)}</div>${t.ds ? `<div class="ds">${e(t.ds.split('\n')[0])}</div>` : ''}<div class="mt">${t.ok ? `<span>${I.ok}${new Date(t.ok).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : ''}${meta(t, o)}${pp ? `<span class="pp">${e(pp.n)} ›</span>` : ''}</div></div><div class="ax">${t.ok ? '' : `<button data-a="editaT" aria-label="Editar" title="Editar">${I.lapis}</button><button data-a="data" aria-label="Data" title="Data">${I.data}</button>`}<button data-a="menuT" aria-label="Mais opções" title="Mais opções">${I.pts}</button></div>${o.semProj ? '' : `<a class="pr" href="#${hashP(t)}">${e(pr.n)}<i style="--c:${cor(pr.cor)}">${naEntrada(t) ? I.entrada : '#'}</i></a>`}</li>`;
}
const fantasma = (t, d) => `<li class="tk fant" data-id="${t.id}"><span class="ck"></span><div class="cp" data-a="abre"><div class="nm">${md(t.n, 1)}</div>${d.h ? `<div class="mt"><span>${d.h}</span></div>` : ''}</div></li>`;
const arvore = (ts, o, nivel = 0) => ts.map(t => linhaT(t, { ...o, nivel, arvore: 1 }) + (recolhe.has(t.id) || nivel > 4 ? '' : arvore(filhosAb(t.id), o, nivel + 1))).join('');

/* ---------- avisos, menus e pop-ups ---------- */
let ultDesf = null, popAlvo = null, popFim = null, dgOk = null;
const pop = $('#pop'), dG = $('#dg'), dA = $('#da'), dT = $('#dt'), largo = () => matchMedia('(min-width:761px)').matches;
const topo = () => [...document.querySelectorAll('dialog[open]')].pop() || document.body;
function toast(msg, acao, fn, seg = 7) {
  const d = document.createElement('div'), cx = $('#toast'); d.append(Object.assign(document.createElement('span'), { textContent: msg }));
  if (acao) { const b = document.createElement('button'), go = () => { d.remove(); ultDesf = null; fn(); }; b.textContent = acao; b.onclick = go; if (acao === 'Desfazer') ultDesf = go; d.append(b); }
  topo().append(cx); cx.append(d); setTimeout(() => d.remove(), seg * 1000); while (cx.children.length > 2) cx.firstChild.remove();
}
function abrePop(alvo, html, { classe = '', fim } = {}) { fechaPop(); popFim = fim || null; popAlvo = alvo; topo().append($('#veu'), pop); pop.className = classe; pop.innerHTML = html; pop.hidden = false; $('#veu').hidden = false; posPop(); if (largo()) $('[autofocus]', pop)?.focus(); }
function posPop() {
  if (pop.hidden) return; pop.style.cssText = ''; if (!largo()) { pop.classList.add('folha'); return; } pop.classList.remove('folha'); if (!popAlvo) return;
  const r = popAlvo.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, x = Math.min(document.documentElement.clientWidth - w - 10, Math.max(10, r.left)); let y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, Math.min(r.top - h - 6, innerHeight - h - 8)); pop.style.left = x + 'px'; pop.style.top = y + 'px';
}
function fechaPop() { if (pop.hidden) return; pop.hidden = true; $('#veu').hidden = true; document.body.append($('#veu'), pop); const f = popFim; popFim = null; f?.(); }
const A = {}, MU = {}; // ações de clique e de mudança
const item = (a, ic, t, x = '', c = '') => `<button class="mi ${c}" data-a="${a}" ${x}>${ic ? `<i>${ic}</i>` : ''}<span>${t}</span></button>`;
function menu(alvo, itens) { const f = {}; abrePop(alvo, `<div class="mn">${itens.filter(Boolean).map((i, k) => i === '-' ? '<hr>' : (f[k] = i[2], item('mi', i[0], i[1], `data-k="${k}"`, i[3] || ''))).join('')}</div>`); A.mi = el => { const g = f[el.dataset.k]; fechaPop(); g?.(); }; }
function janela(titulo, corpo, pe, fn) { fechaPop(); dG.innerHTML = `<form method="dialog"><header><h2>${titulo}</h2><button type="button" class="ic" data-a="fechaG" aria-label="Fechar">${I.x}</button></header><div class="jb">${corpo}</div>${pe ? `<footer>${pe}</footer>` : ''}</form>`; dgOk = fn; if (!dG.open) dG.showModal(); $('[autofocus]', dG)?.focus(); }
const pe1 = (ok = 'Salvar', c = '') => `<button type="button" class="bt c" data-a="fechaG">Cancelar</button><button type="submit" class="bt ${c}">${ok}</button>`;
const confirma = (t, tx, ok, fn) => janela(t, `<p>${tx}</p>`, pe1(ok, 'pg'), fn);
const paleta = (v = 'cinza') => `<div class="pal" role="radiogroup" aria-label="Cor">${Object.entries(COR).map(([k, [x, n]]) => `<label title="${n}"><input type="radio" name="cor" value="${k}"${k === v ? ' checked' : ''} aria-label="${n}"><i style="background:${x}"></i></label>`).join('')}</div>`;
const op = (v, o) => o.map(([a, b]) => `<option value="${e(a)}"${String(v) === String(a) ? ' selected' : ''}>${b}</option>`).join('');
