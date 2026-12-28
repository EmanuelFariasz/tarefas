// Tarefas: liga o app do iPhone e o widget à planilha. Roda na conta do dono da planilha.
// Core (datas, recorrência e mesclagem) vem do arquivo Core.
const AGENDA = 'Lembretes de tarefas', DIAS = 14;
const prop = () => PropertiesService.getScriptProperties();
const aba = n => { const s = SpreadsheetApp.getActive(); return s.getSheetByName(n) || s.insertSheet(n); };
const sai = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/** Rode uma vez: cria o código de conexão, os lembretes e a rotina de 10 em 10 minutos. */
function instalar() {
  if (!prop().getProperty('chave')) prop().setProperty('chave', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); ScriptApp.newTrigger('rotina').timeBased().everyMinutes(10).create();
  aba('iPhone').getRange('A2').setValue(prop().getProperty('chave')); rotina();
}
/** Troca o código de conexão. Os aparelhos precisam ler o QR code de novo. */
function novoCodigo() { prop().deleteProperty('chave'); instalar(); }

function doGet() { return ContentService.createTextOutput('Tarefas: serviço no ar.'); }
function doPost(ev) {
  try {
    const p = JSON.parse(ev.postData.contents), k = prop().getProperty('chave');
    if (!k || p.chave !== k) return sai({ erro: 'Código de conexão inválido. Leia o QR code de novo.' });
    return sai(p.arquivo ? guarda(p.arquivo) : troca(p.recs || [], p.tudo ? 0 : +p.desde || 0));
  } catch (x) { return sai({ erro: 'A planilha não respondeu: ' + String(x.message || x).slice(0, 120) }); }
}

function le() { // Map id -> {i: linha, r: registro, em: quando mudou na planilha}
  const s = aba('dados'), n = s.getLastRow() - 1, m = new Map(); if (n < 1) return m;
  s.getRange(2, 1, n, 11).getValues().forEach((l, i) => { if (!l[1]) return; let r; try { r = JSON.parse(l[1]); } catch (x) { return; } const v = m.get(r.id); if (!v || r.u >= v.r.u) m.set(r.id, { i: i + 2, r, em: +l[10] || 0 }); });
  return m;
}
const TIPO = { t: 'tarefa', p: 'projeto', s: 'seção', l: 'etiqueta', f: 'filtro', c: 'comentário', a: 'atividade', g: 'ajustes', m: 'modelo' };
const txt = s => /^[=+\-@']/.test(s) ? "'" + s : s;
function linha(r, m, em) { const d = r.due, nl = i => (m.get(i) || {}).r?.n || ''; return [r.id, JSON.stringify(r), TIPO[r.k] || r.k, txt(String(r.n || r.tx || '').slice(0, 500)), d ? "'" + d.d.split('-').reverse().join('/') + (d.h ? ' ' + d.h : '') : '', d && d.r ? txt(d.r) : '', txt((r.l || []).map(nl).join(', ')), r.k === 't' ? 'P' + r.p : '', r.dl ? "'" + r.dl.split('-').reverse().join('/') : '', r.del ? 'excluída' : r.ok ? 'concluída' : '', em]; }

function troca(recs, desde) {
  const trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    const m = le(), agora = Date.now(), mudou = new Set(), veio = new Map();
    const poe = r => { const v = m.get(r.id), w = Core.funde(v && v.r, r); if (v && w === v.r) return; m.set(r.id, { i: v ? v.i : 0, r: w, em: agora }); mudou.add(r.id); };
    for (const r of recs) if (r && /^[\w-]{1,80}$/.test(r.id) && TIPO[r.k]) { veio.set(r.id, r.u); poe(r); }
    // o que foi marcado no widget
    const sa = aba('acoes'), na = sa.getLastRow() - 1;
    if (na > 0) for (const [j] of sa.getRange(2, 1, na, 1).getValues()) {
      let a; try { a = JSON.parse(j); } catch (x) { continue; } const v = m.get(a.t), n = v && Core.aplicaAcao(v.r, a); if (!n) continue;
      poe({ ...n, u: Math.max(n.u, v.r.u + 1) }); if (a.op === 'ok') { const id = 'a-' + Core.isoDe(new Date(a.em)), d = m.get(id)?.r || { id, k: 'a', u: 0, ev: {} }; poe({ ...d, u: Math.max(a.em, d.u + 1), ev: { ...d.ev, [a.id]: [a.em, 'ok', v.r.id, v.r.n.slice(0, 140), v.r.pj || '', (v.r.l || []).join(' ')] } }); }
    }
    const s = aba('dados'), novas = []; for (const id of mudou) { const v = m.get(id); if (v.i) s.getRange(v.i, 1, 1, 11).setValues([linha(v.r, m, agora)]); else novas.push(linha(v.r, m, agora)); }
    if (novas.length) s.getRange(s.getLastRow() + 1, 1, novas.length, 11).setValues(novas);
    widget(m, agora);
    const fora = []; for (const [id, v] of m) if ((!desde || v.em > desde - 6e5) && veio.get(id) !== v.r.u) fora.push(v.r); return { recs: fora, agora };
  } finally { SpreadsheetApp.flush(); trava.releaseLock(); }
}
function widget(m, agora) {
  const recs = [...m.values()].map(v => v.r), h = Core.hojeLocal(), c = m.get('cfg')?.r || {}, ev = m.get('a-' + h)?.r.ev || {}, feitas = Object.values(ev).filter(v => v && v[1] === 'ok').length;
  const corpo = Core.paraWidget(recs, h).map(x => [JSON.stringify(x)]), s = aba('widget'), ant = s.getLastRow(), cab = { dia: h, feitas, meta: c.metaDia || 5 }, marca = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(cab) + corpo.join('\n'), Utilities.Charset.UTF_8));
  if (prop().getProperty('marca') === marca && ant === corpo.length + 1) return; const v = [[JSON.stringify({ em: agora, ...cab })], ...corpo]; while (v.length < ant) v.push(['']);
  s.getRange(1, 1, v.length, 1).setValues(v); prop().setProperty('marca', marca);
}

function rotina() { troca([], Date.now() + 1e9); lembretes(); }

/* ---------- lembretes no Google Agenda ---------- */
function agenda() { let id = prop().getProperty('agenda'); if (id) try { Calendar.Calendars.get(id); return id; } catch (x) { } id = Calendar.Calendars.insert({ summary: AGENDA, description: 'Avisos do app Tarefas. Criada e atualizada sozinha.', timeZone: Session.getScriptTimeZone() }).id; prop().setProperty('agenda', id); return id; }
function lembretes() {
  const recs = [...le().values()].map(v => v.r), c = recs.find(r => r.id === 'cfg') || {}, pad = c.lemb ?? 0, h = Core.hojeLocal(), fim = Core.mais(h, DIAS), agora = Core.isoDe(new Date()) + 'T' + Core.horaLocal(), quer = new Map();
  for (const t of recs) { if (t.k !== 't' || t.del || t.ok) continue; const vezes = [t, ...(t.due && t.due.R && t.due.h && t.due.R.f !== 'h' ? Core.seguintes(t.due, 14, fim).map(d => ({ ...t, due: d, rm: (t.rm || []).filter(x => x.m != null) })) : [])]; for (const x of vezes) for (const q of Core.avisos(x, pad)) if (q > agora && q.slice(0, 10) <= fim) quer.set(t.id + '|' + q, { q, n: t.n, h: x.due && x.due.h }); }
  if (!quer.size && !prop().getProperty('agenda')) return; const id = agenda(), z = Session.getScriptTimeZone(), tem = Calendar.Events.list(id, { timeMin: new Date().toISOString(), maxResults: 500, singleEvents: true }).items || [];
  for (const ev of tem) { const k = ev.extendedProperties?.private?.k, w = quer.get(k); if (w && ev.summary === '🔔 ' + w.n) quer.delete(k); else if (k) Calendar.Events.remove(id, ev.id); }
  let n = 0; for (const [k, w] of quer) { if (++n > 80) break; const a = new Date(w.q + ':00' + Utilities.formatDate(new Date(), z, 'XXX')); Calendar.Events.insert({ summary: '🔔 ' + w.n, start: { dateTime: a.toISOString(), timeZone: z }, end: { dateTime: new Date(+a + 6e5).toISOString(), timeZone: z }, transparency: 'transparent', reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] }, extendedProperties: { private: { k } } }, id); }
}

/* ---------- anexos ---------- */
function guarda(a) {
  let p = prop().getProperty('pasta'); if (p) try { if (Drive.Files.get(p, { fields: 'trashed' }).trashed) p = ''; } catch (x) { p = ''; } if (!p) { p = Drive.Files.create({ name: 'Tarefas (anexos)', mimeType: 'application/vnd.google-apps.folder' }).id; prop().setProperty('pasta', p); }
  const f = Drive.Files.create({ name: String(a.n).slice(0, 180), parents: [p] }, Utilities.newBlob(Utilities.base64Decode(a.b), a.tp || 'application/octet-stream', a.n)); return { url: 'https://drive.google.com/file/d/' + f.id + '/view' };
}
