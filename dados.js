// Dados: guarda no aparelho primeiro e sincroniza depois (Claude, planilha do Google ou app do iPhone).
var Dados = (() => {
  const PLAN = window.TF_PLAN || '', CON = 'Google Sheets 87a9f56f';
  const rec = new Map(), ouv = new Set(); let db = null, mcp = null, naoCarregou = true;
  const ls = { g(k, p) { try { const v = localStorage.getItem('tf-' + k); return v == null ? p : JSON.parse(v); } catch { return p; } }, s(k, v) { try { localStorage.setItem('tf-' + k, JSON.stringify(v)); return true; } catch { return false; } }, r(k) { try { localStorage.removeItem('tf-' + k); } catch { } } };
  const fila = { db: new Set(ls.g('fdb', [])), nuvem: new Set(ls.g('fnv', [])) }; let acFeitas = new Set(ls.g('acf', []));
  const est = { claude: 'espera', nuvem: 'espera', msg: '', ult: ls.g('ult', 0) }; // estados: espera, ok, anda, erro, fora
  for (const r of ls.g('rec', [])) rec.set(r.id, r);
  let tS = 0, tR = 0, cheio = false;
  const grava = () => { clearTimeout(tS); tS = 0; cheio = !ls.s('rec', [...rec.values()]); ls.s('fdb', [...fila.db]); ls.s('fnv', [...fila.nuvem]); };
  const salvaJa = () => { if (tS) grava(); };
  const agenda = () => { if (!tS) tS = setTimeout(grava, 120); };
  const avisa = () => { if (tR) return; tR = 1; Promise.resolve().then(() => { tR = 0; ouv.forEach(f => f()); }); };
  const limpa = o => JSON.parse(JSON.stringify(o));
  function poe(r) { // edição feita aqui
    const v = rec.get(r.id), n = limpa(r); n.u = Math.max(Date.now(), (v?.u || 0) + 1); rec.set(n.id, n); fila.db.add(n.id); fila.nuvem.add(n.id); agenda(); mandaDb(); marcaNuvem(3500); avisa(); return n;
  }
  const chEv = r => Object.entries(r.ev || {}).map(([k, v]) => k + (v ? 1 : 0)).sort().join();
  const igual = (a, b) => a.k === 'a' ? chEv(a) === chEv(b) : a.u === b.u; // o mesmo conteúdo, para não regravar à toa
  function recebe(r, de) { // veio de fora; devolve true se mudou algo aqui
    if (!r || !r.id || !r.k) return false; const v = rec.get(r.id), w = Core.funde(v, r); let m = false;
    if (w !== v) { rec.set(r.id, w); m = true; agenda(); } if (w === r || igual(w, r)) fila[de].delete(r.id); else fila[de].add(r.id); if (m) fila[de === 'db' ? 'nuvem' : 'db'].add(r.id); return m;
  }
  /* ---------- Claude: banco do artefato, em tempo real ---------- */
  let voo = 0; const emVoo = new Set(); let espera = 0;
  function mandaDb() {
    if (!db || naoCarregou) return; for (const id of fila.db) { if (voo >= 4) return; if (emVoo.has(id)) continue; const r = rec.get(id); if (!r) { fila.db.delete(id); continue; } voo++; emVoo.add(id); const u = r.u;
      db.doc('r/' + id).set(limpa(r)).then(() => { if (rec.get(id)?.u === u) fila.db.delete(id); est.claude = 'ok'; espera = 0; }, x => { est.claude = 'erro'; espera = Math.min(6e4, (espera || 1500) * 2); setTimeout(mandaDb, espera); if (x?.code === 'invalid_argument') fila.db.delete(id); return 1; }).then(p => { voo--; emVoo.delete(id); agenda(); estado(); if (!p) mandaDb(); if (!fila.db.size) tiraCarga(); }); }
    estado();
  }
  const cargas = new Set(); const tiraCarga = () => { if (db && cargas.size && !fila.db.size && !naoCarregou) for (const i of cargas) { cargas.delete(i); db.doc('carga/' + i).delete().catch(() => { }); } };
  async function ligaClaude() {
    if (!window.claude?.use) return; est.claude = 'anda'; estado();
    db = await claude.use('db').catch(() => null); if (!db) { est.claude = 'fora'; estado(); return; }
    db.collection('r').onSnapshot(s => {
      let m = false; for (const c of (naoCarregou ? s.docs.map(doc => ({ doc })) : s.docChanges())) if (c.type !== 'removed') m = recebe(limpa(c.doc.data()), 'db') || m;
      if (!s.metadata.fromCache && naoCarregou) { naoCarregou = false; const tem = new Set(s.docs.map(d => d.id)); for (const id of rec.keys()) if (!tem.has(id)) fila.db.add(id); est.claude = 'ok'; marcaNuvem(1500); mandaDb(); avisa(); }
      if (m) { avisa(); marcaNuvem(6000); } estado();
    }, () => { est.claude = 'erro'; estado(); });
    db.collection('carga').onSnapshot(s => { // caixa de entrada: registros em lote deixados pelo Claude
      if (s.metadata.fromCache) return; let m = false; for (const d of s.docs) { if (cargas.has(d.id)) continue; cargas.add(d.id); for (const r of limpa(d.data()).recs || []) { if (!r?.id || !r.k) continue; const v = rec.get(r.id); if (v && v.u >= r.u) continue; rec.set(r.id, r); fila.db.add(r.id); fila.nuvem.add(r.id); m = true; } }
      if (m) { agenda(); avisa(); marcaNuvem(4000); } mandaDb(); tiraCarga();
    }, () => { });
  }
  /* ---------- nuvem: planilha do Google (pelo conector no Claude, pelo script no iPhone) ---------- */
  let tN = 0, anda = false, denovo = false, ligado = false; const par = () => ls.g('par', null);
  function marcaNuvem(ms) { if (!ligado) return; if (anda) { denovo = true; return; } clearTimeout(tN); tN = setTimeout(sincroniza, ms); }
  async function sincroniza() {
    if (anda) { denovo = true; return; } clearTimeout(tN); if (navigator.onLine === false) { est.nuvem = 'fora'; estado(); return; } anda = true; est.nuvem = 'anda'; estado();
    try { const m = par() ? await peloScript() : mcp ? await peloConector() : null; if (m === null) { est.nuvem = 'fora'; est.msg = ''; } else { est.nuvem = 'ok'; est.msg = ''; est.ult = Date.now(); ls.s('ult', est.ult); if (m) { avisa(); mandaDb(); } } }
    catch (x) { est.nuvem = 'erro'; est.msg = ({ server_not_connected: 'O Google Sheets não está conectado ao Claude.', needs_reauth: 'O Google Sheets pede uma nova conexão nas configurações do Claude.', approval_required: 'Falta autorizar o acesso ao Google Sheets.', not_granted: 'O acesso ao Google Sheets não foi autorizado.' })[x?.code] || (x?.message ? String(x.message).slice(0, 160) : 'Sem resposta da planilha.'); }
    anda = false; agenda(); estado(); if (denovo) { denovo = false; marcaNuvem(1500); }
  }
  const chama = async (tool, input) => { const r = await mcp.callTool(CON, tool, { spreadsheetId: PLAN, ...input }); let p = r?.payload ?? r; if (typeof p === 'string') try { p = JSON.parse(p); } catch { } if (p?.values === undefined && typeof p?.result === 'string') try { p = JSON.parse(p.result); } catch { } return p || {}; };
  const txt = s => /^[=+\-@']/.test(s) ? "'" + s : s;
  const TIPO = { t: 'tarefa', p: 'projeto', s: 'seção', l: 'etiqueta', f: 'filtro', c: 'comentário', a: 'atividade', g: 'ajustes', m: 'modelo' };
  function linha(r) { const nl = i => rec.get(i)?.n || ''; const d = r.due; return [r.id, JSON.stringify(r), TIPO[r.k] || r.k, txt(String(r.n || r.tx || '').slice(0, 500)), d ? txt(d.d.split('-').reverse().join('/') + (d.h ? ' ' + d.h : '')) : '', d?.r ? txt(d.r) : '', txt((r.l || []).map(nl).join(', ')), r.k === 't' ? 'P' + r.p : '', r.dl ? r.dl.split('-').reverse().join('/') : '', r.del ? 'excluída' : r.ok ? 'concluída' : '', Date.now()]; }
  function acoes(lin) { let m = false; for (const l of lin) { let a; try { a = JSON.parse(l[0]); } catch { continue; } if (!a?.id || acFeitas.has(a.id)) continue; acFeitas.add(a.id); const t = rec.get(a.t), n = Core.aplicaAcao(t, a); if (n) { if (a.op === 'ok') registra('ok', t, a.em, a.id); const x = { ...n, u: Math.max(n.u, (t.u || 0) + 1) }; rec.set(t.id, x); fila.db.add(t.id); fila.nuvem.add(t.id); m = true; } } acFeitas = new Set([...acFeitas].slice(-800)); ls.s('acf', [...acFeitas]); return m; }
  let widAnt = ls.g('wid', ''), widN = ls.g('widn', 0);
  async function peloConector() {
    const D = (await chama('get_values', { range: 'dados!A2:B' })).values || [], A = (await chama('get_values', { range: 'acoes!A2:A' })).values || []; let m = false; const onde = new Map();
    D.forEach((l, i) => { if (!l[1]) return; let r; try { r = JSON.parse(l[1]); } catch { return; } const v = onde.get(r.id); if (!v || r.u >= v.u) onde.set(r.id, { i, u: r.u, j: l[1] }); m = recebe(r, 'nuvem') || m; });
    m = acoes(A) || m; const troca = [], novas = []; for (const r of rec.values()) { const o = onde.get(r.id); if (!o) novas.push(r); else if (r.k === 'a' ? !igual(r, JSON.parse(o.j)) : r.u > o.u) troca.push([o.i, r]); }
    if (troca.length > 6) { const T = new Map(troca); const ini = Math.min(...T.keys()), f = Math.max(...T.keys()); for (let a = ini; a <= f; a += 80) { const b = Math.min(f, a + 79), v = []; for (let i = a; i <= b; i++) { const r = T.get(i) || (() => { try { return JSON.parse(D[i][1]); } catch { return null; } })(); v.push(r ? linha(r) : D[i]); } if ([...T.keys()].some(k => k >= a && k <= b)) await chama('update_values', { range: `dados!A${a + 2}:K${b + 2}`, values: v }); } }
    else for (const [i, r] of troca) await chama('update_values', { range: `dados!A${i + 2}:K${i + 2}`, values: [linha(r)] });
    for (let a = 0; a < novas.length; a += 80) await chama('append_values', { range: 'dados!A1:K1', values: novas.slice(a, a + 80).map(linha) });
    for (const [, r] of troca) if (rec.get(r.id)?.u === r.u) fila.nuvem.delete(r.id); for (const r of novas) if (rec.get(r.id)?.u === r.u) fila.nuvem.delete(r.id);
    const W = Core.paraWidget([...rec.values()]).map(x => [JSON.stringify(x)]), cab = JSON.stringify(cabecalho()), as = cab.replace(/"em":\d+/, '') + W.join('\n');
    if (as !== widAnt) { const v = [[cab], ...W]; while (v.length < widN) v.push(['']); await chama('update_values', { range: `widget!A1:A${v.length}`, values: v }); widAnt = as; widN = W.length + 1; ls.s('wid', widAnt); ls.s('widn', widN); }
    return m;
  }
  const cabecalho = () => { const h = Core.hojeLocal(), c = rec.get('cfg') || {}; return { em: Date.now(), dia: h, feitas: feitasEm(h), meta: c.metaDia || 5 }; };
  async function peloScript() {
    const P = par(), env = [...fila.nuvem].map(i => rec.get(i)).filter(Boolean), us = new Map(env.map(r => [r.id, r.u]));
    const r = await fetch(P.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ chave: P.chave, recs: env, tudo: !ls.g('jaleu', 0), desde: ls.g('desde', 0) }), redirect: 'follow' }), j = await r.json();
    if (j.erro) throw { code: 'script', message: j.erro }; let m = false; for (const x of j.recs || []) m = recebe(x, 'nuvem') || m; for (const [i, u] of us) if (rec.get(i)?.u === u) fila.nuvem.delete(i); ls.s('desde', j.agora || 0); ls.s('jaleu', 1); return m;
  }
  async function pedeScript(corpo) { const P = par(); if (!P) return null; const r = await fetch(P.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ chave: P.chave, ...corpo }), redirect: 'follow' }); return r.json(); }
  function pareia(cod) { try { const t = atob(cod.trim().replace(/^.*parear-/, '').replace(/-/g, '+').replace(/_/g, '/')), j = JSON.parse(t); if (par()?.chave === j.c && par().url === j.u) return 'ja'; if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(j.u) || !j.c) return false; ls.s('par', { url: j.u, chave: j.c }); ls.r('jaleu'); ligado = true; for (const i of rec.keys()) fila.nuvem.add(i); sincroniza(); return true; } catch { return false; } }
  // link para ligar o iPhone: o endereço do serviço e a chave ficam na aba iPhone da planilha
  async function linkIphone(app) { if (!mcp) return null; const v = (await chama('get_values', { range: 'iPhone!A1:A2' })).values || [], u = v[0]?.[0], c = v[1]?.[0]; return u && c ? app + '#parear-' + btoa(JSON.stringify({ u, c })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : null; }
  /* ---------- atividade ---------- */
  function registra(ev, t, em = Date.now(), chave) { const d = Core.isoDe(new Date(em)), id = 'a-' + d, r = rec.get(id) || { id, k: 'a', u: 0, ev: {} }; const k = chave || Date.now().toString(36) + Math.random().toString(36).slice(2, 5); poe({ ...r, ev: { ...r.ev, [k]: [em, ev, t.id, (t.n || t.tx || '').slice(0, 140), t.pj || '', (t.l || []).join(' ')] } }); return [id, k]; }
  function apagaEv(ref) { const r = rec.get(ref[0]); if (r) poe({ ...r, ev: { ...r.ev, [ref[1]]: 0 } }); }
  const eventos = (d) => Object.entries(rec.get('a-' + d)?.ev || {}).filter(([, v]) => v).map(([k, v]) => ({ k, em: v[0], ev: v[1], t: v[2], n: v[3], pj: v[4], l: v[5] ? v[5].split(' ') : [] }));
  const feitasEm = d => eventos(d).filter(e => e.ev === 'ok').length;
  /* ---------- início ---------- */
  const estOuv = new Set(); const estado = () => estOuv.forEach(f => f());
  async function inicia() {
    addEventListener('pagehide', salvaJa); document.addEventListener('visibilitychange', () => { if (document.hidden) { salvaJa(); if (ligado && fila.nuvem.size) sincroniza(); } else marcaNuvem(600); });
    addEventListener('online', () => { mandaDb(); marcaNuvem(300); }); addEventListener('offline', () => { est.nuvem = 'fora'; estado(); });
    try { navigator.storage?.persist?.(); } catch { }
    if (par()) { ligado = true; marcaNuvem(200); }
    else if (window.claude?.use) { ligaClaude(); claude.use('mcp').then(m => { mcp = m; if (m) { ligado = true; if (!naoCarregou) marcaNuvem(1200); else setTimeout(() => marcaNuvem(0), 9000); } else { est.nuvem = 'fora'; estado(); } }).catch(() => { }); }
    setInterval(() => { if (!document.hidden) marcaNuvem(0); }, 120000);
  }
  return { rec, ls, est, fila, poe, registra, apagaEv, eventos, feitasEm, inicia, sincroniza, pareia, par, pedeScript, linkIphone, salvaJa, quando: f => ouv.add(f), quandoEstado: f => estOuv.add(f), cheio: () => cheio, carregando: () => rec.size === 0 && (est.claude === 'anda' || est.nuvem === 'anda'), PLAN, noClaude: () => !!window.claude?.use && !par() };
})();
