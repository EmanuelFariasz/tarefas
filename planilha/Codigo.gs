// Núcleo do app: datas em linguagem natural, recorrência, filtros e regras de tarefa.
// Não usa DOM: roda no navegador, nos testes e no Google Apps Script.
var Core = (() => {
  /* ---------- datas (sempre 'AAAA-MM-DD', no fuso local) ---------- */
  const p2 = n => String(n).padStart(2, '0');
  const iso = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
  const isoDe = t => iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
  const partes = s => s.split('-').map(Number);
  const num = s => { const [y, m, d] = partes(s); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const deNum = n => { const t = new Date(n * 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
  const mais = (s, n) => deNum(num(s) + n);
  const dsem = s => (num(s) + 4) % 7; // 0 = domingo
  const diasNoMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const maisMes = (s, n) => { const [y, m, d] = partes(s), t = y * 12 + m - 1 + n, Y = Math.floor(t / 12), M = t % 12 + 1; return iso(Y, M, Math.min(d, diasNoMes(Y, M))); };
  const valida = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= diasNoMes(y, m);
  const util = s => { const w = dsem(s); return w > 0 && w < 6; };
  const hojeLocal = () => isoDe(new Date());
  const horaLocal = () => { const t = new Date(); return p2(t.getHours()) + ':' + p2(t.getMinutes()); };
  const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const deMin = m => p2(Math.floor(m / 60) % 24) + ':' + p2(m % 60);
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const SE = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];

  /* ---------- normalização que preserva posições ---------- */
  const MAPA = { 'º': 'o', 'ª': 'a', '°': 'o', '–': '-', '—': '-', '’': "'" };
  const norm = s => Array.from({ length: s.length }, (_, i) => { const c = s[i]; if (MAPA[c]) return MAPA[c]; if (c < '\u0080') return c.toLowerCase(); const b = c.normalize('NFD')[0]; return (b && b.length === 1 ? b : c).toLowerCase(); }).join('');
  const chave = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();

  /* ---------- vocabulário ---------- */
  const DS = '(?:domingos?|segundas?(?:[- ]feiras?)?|tercas?(?:[- ]feiras?)?|quartas?(?:[- ]feiras?)?|quintas?(?:[- ]feiras?)?|sextas?(?:[- ]feiras?)?|sabados?|sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|dom|seg|ter|qua|qui|sex|sab|sun|mon|tues?|wed|thurs?|thu|fri|sat)';
  const DSL = '(?:domingo|segunda(?:[- ]feira)?|terca(?:[- ]feira)?|quarta(?:[- ]feira)?|quinta(?:[- ]feira)?|sexta(?:[- ]feira)?|sabado|sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
  const MS = '(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|january|february|march|april|may|june|july|august|september|october|november|december|jan|fev|feb|mar|abr|apr|mai|jun|jul|ago|aug|sept?|set|out|oct|nov|dez|dec)';
  const NU = '(?:\\d{1,3}|uma?|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta|two|three|four|five|six|seven|eight|nine|ten)';
  const OR = '(?:\\d{1,2} ?(?:os?|as?|st|nd|rd|th)(?![a-z])|primeir[oa]s?|segund[oa]s?|terceir[oa]s?|quart[oa]s?|quint[oa]s?|sext[oa]|setim[oa]|oitav[oa]|non[oa]|decim[oa]|ultim[oa]s?|penultim[oa]s?|first|second|third|fourth|fifth|last)';
  const FIM = '(?![a-z0-9])';
  const nDe = s => { s = s.trim(); if (/^\d+$/.test(s)) return +s; return { um: 1, uma: 1, dois: 2, duas: 2, two: 2, tres: 3, three: 3, quatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, sete: 7, seven: 7, oito: 8, eight: 8, nove: 9, nine: 9, dez: 10, ten: 10, onze: 11, doze: 12, quinze: 15, vinte: 20, trinta: 30 }[s]; };
  const ordDe = s => { s = s.trim(); const m = s.match(/^\d+/); if (m) return +m[0]; if (/^(ultim|last)/.test(s)) return -1; if (/^penultim/.test(s)) return -2; const i = ['primeir', 'segund', 'terceir', 'quart', 'quint', 'sext', 'setim', 'oitav', 'non', 'decim'].findIndex(x => s.startsWith(x)); if (i >= 0) return i + 1; return { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 }[s]; };
  const wdDe = s => { s = s.trim(); if (/^(dom|sun)/.test(s)) return 0; if (/^(seg|mon)/.test(s)) return 1; if (/^(ter|tue)/.test(s)) return 2; if (/^(qua|wed)/.test(s)) return 3; if (/^(qui|thu)/.test(s)) return 4; if (/^(sex|fri)/.test(s)) return 5; return 6; };
  const mesDe = s => { const k = s.trim().slice(0, 3); const i = MES.indexOf(k); return i >= 0 ? i + 1 : ({ feb: 2, apr: 4, may: 5, aug: 8, sep: 9, oct: 10, dec: 12 }[k]); };

  class Leitor { // leitura com posição
    constructor(s, i = 0) { this.s = s; this.i = i; }
    le(src) { const r = new RegExp(src, 'y'); r.lastIndex = this.i; const m = r.exec(this.s); if (m) this.i = r.lastIndex; return m; }
    tenta(f) { const i = this.i, r = f(); if (r == null || r === false) { this.i = i; return null; } return r; }
    esp() { return this.le('[ ,]*'); }
  }
  const lista = (L, item, sep = ' ?(?:,|;|/| e | and |&|\\+) ?(?:e |and )?') => { const r = []; let x = L.tenta(item); if (x == null) return null; r.push(x); for (;;) { const i = L.i; if (!L.le(sep)) break; const y = L.tenta(item); if (y == null) { L.i = i; break; } r.push(y); } return r; };

  /* ---------- hora e duração ---------- */
  function leHora(L, solta) {
    return L.tenta(() => {
      let m;
      if (m = L.le(`(?:ao |a[so]? |no |at )?(meio[- ]dia|meia[- ]noite|noon|midnight)( e meia)?${FIM}`)) { let h = /dia|noon/.test(m[1]) ? 12 : 0; return p2(h) + ':' + (m[2] ? '30' : '00'); }
      if (m = L.le(`(?:as|a|at|@|pelas?|para as|pras) (\\d{1,2})(?:(?::|h| h )(\\d{2}))? ?(h(?:oras?|rs?)?|am|pm)?( e meia)?(?: (?:da|de|do|in the|at) (manha|madrugada|tarde|noite|morning|afternoon|evening|night))?${FIM}`)) {
        let h = +m[1], mi = m[2] ? +m[2] : m[4] ? 30 : 0; if (h > 24 || mi > 59) return null; if (h === 24) h = 0;
        if ((m[3] === 'pm' || /tarde|noite|after|even|night/.test(m[5] || '')) && h < 12) h += 12; if ((m[3] === 'am' || /madru/.test(m[5] || '')) && h === 12) h = 0; return p2(h) + ':' + p2(mi);
      }
      if (m = L.le(`(\\d{1,2})(?::(\\d{2})| ?h ?(\\d{2})?(?:min|m)?| ?(?:hrs?|horas)| ?(am|pm)|:(\\d{2}) ?(am|pm))( e meia)?(?: da (manha|madrugada|tarde|noite))?${FIM}`)) {
        let h = +m[1], mi = +(m[2] || m[3] || m[5] || (m[7] ? 30 : 0)); if (h > 23 || mi > 59) return null; const ap = m[4] || m[6] || (/^ ?(am|pm)/.exec(L.s.slice(L.i)) || [])[1]; if (!m[4] && !m[6] && ap) L.le(' ?(?:am|pm)');
        if ((ap === 'pm' || /tarde|noite/.test(m[8] || '')) && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; return p2(h) + ':' + p2(mi);
      }
      if (m = L.le(`(?:de|pela|a|na|in the) (manha|tarde|noite|morning|afternoon|evening)${FIM}`)) return /man|morn/.test(m[1]) ? '09:00' : /tar|aft/.test(m[1]) ? '14:00' : '19:00';
      return null;
    });
  }
  function leDur(L) {
    return L.tenta(() => {
      let m = L.le(`(?:por|durante|for|dura) (?:(${NU}) ?(?:h|hs|hrs?|horas?|hours?)(?: ?(?:e )?(\\d{1,2}|meia) ?(?:min|m|minutos?)?)?|(\\d{1,3}) ?(?:min|minutos?|minutes?|mins)|(meia hora))${FIM}`);
      if (!m) return null; if (m[4]) return 30; if (m[3]) return +m[3]; return nDe(m[1]) * 60 + (m[2] === 'meia' ? 30 : +(m[2] || 0));
    });
  }

  /* ---------- data única ---------- */
  function futuro(m, d, hoje, y) { if (y) return valida(y, m, d) ? iso(y, m, d) : null; const Y = +hoje.slice(0, 4); for (let k = 0; k < 9; k++) if (valida(Y + k, m, d) && iso(Y + k, m, d) >= hoje) return iso(Y + k, m, d); return null; }
  const anoDe = s => s ? (s.length === 2 ? 2000 + +s : +s) : 0;
  function proxWd(hoje, w, estrito = true) { let k = (w - dsem(hoje) + 7) % 7; if (!k && estrito) k = 7; return mais(hoje, k); }
  function leData(L, hoje, { fim = false, ant = false } = {}) { // fim: usada em "até X"; ant: aceita passado
    return L.tenta(() => {
      let m; const [Y, M] = partes(hoje);
      if (m = L.le(`(\\d{4})-(\\d{2})-(\\d{2})${FIM}`)) return valida(+m[1], +m[2], +m[3]) ? { d: m[0] } : null;
      if (m = L.le(`(?:no dia |dia |em |on )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?${FIM}`)) { const d = futuro(+m[2], +m[1], hoje, anoDe(m[3])); return d ? { d } : null; }
      if (m = L.le(`(?:(?:no |o |n?este |proximo )?dia |em |on (?:the )?)?(\\d{1,2})(?:o|st|nd|rd|th)?,? (?:de |of )?(${MS})\\.?(?:,? (?:de |do |of )?(\\d{4}))?${FIM}`)) { const d = futuro(mesDe(m[2]), +m[1], hoje, anoDe(m[3])); return d ? { d } : null; }
      if (m = L.le(`(${MS}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?${FIM}`)) { const d = futuro(mesDe(m[1]), +m[2], hoje, anoDe(m[3])); return d ? { d } : null; }
      if (m = L.le(`(?:depois de amanha|day after tomorrow)${FIM}`)) return { d: mais(hoje, 2) };
      if (m = L.le(`(?:hoje|hj|today|tod)(?: (?:a|de) (noite|tarde|manha))?${FIM}`)) return { d: hoje, h: m[1] ? { noite: '19:00', tarde: '14:00', manha: '09:00' }[m[1]] : undefined };
      if (m = L.le(`tonight${FIM}`)) return { d: hoje, h: '19:00' };
      if (m = L.le(`(?:amanha|amnh|tomorrow|tom|tmr)(?: (?:a|de) (noite|tarde|manha))?${FIM}`)) return { d: mais(hoje, 1), h: m[1] ? { noite: '19:00', tarde: '14:00', manha: '09:00' }[m[1]] : undefined };
      if (ant && (m = L.le(`(?:anteontem)${FIM}`))) return { d: mais(hoje, -2) };
      if (ant && (m = L.le(`(?:ontem|yesterday)${FIM}`))) return { d: mais(hoje, -1) };
      if (m = L.le(`(?:n?este |n?esse |no |this |proximo |next )?(?:fim|final)s? de semana(?: que vem)?${FIM}|(?:this |next )?weekend${FIM}`)) { let d = dsem(hoje) === 6 ? hoje : proxWd(hoje, 6); if (/proximo|que vem|next/.test(m[0])) d = mais(d, dsem(hoje) === 6 ? 7 : 7); return { d }; }
      if (m = L.le(`(?:na |a |n?essa |n?esta )?(?:proxima semana|semana que vem|next week)(?: (?:na |no |on )?(${DS}))?${FIM}`)) { const seg = proxWd(hoje, 1); return { d: m[1] ? mais(seg, (wdDe(m[1]) + 6) % 7) : seg }; }
      if (m = L.le(`(?:no |o )?(?:proximo mes|mes que vem|next month)(?: (?:no |dia )*(\\d{1,2}))?${FIM}`)) { const t = maisMes(iso(Y, M, 1), 1); const [a, b] = partes(t); return { d: m[1] ? iso(a, b, Math.min(+m[1], diasNoMes(a, b))) : t }; }
      if (m = L.le(`(?:no |o )?(?:proximo ano|ano que vem|next year)${FIM}`)) return { d: fim ? iso(Y + 1, 12, 31) : iso(Y + 1, 1, 1) };
      if (m = L.le(`(?:n?o |ao )?(?:fim|final) do (mes|ano)${FIM}|end of (?:the )?(month|year)${FIM}`)) return { d: /mes|month/.test(m[1] || m[2]) ? iso(Y, M, diasNoMes(Y, M)) : iso(Y, 12, 31) };
      if (m = L.le(`(?:no |em )?(?:fim|final) de (${MS})(?: de (\\d{4}))?${FIM}`)) { const k = mesDe(m[1]), a = anoDe(m[2]) || (k < M ? Y + 1 : Y); return { d: iso(a, k, diasNoMes(a, k)) }; }
      if (m = L.le(`(?:no |em )?meio d[eo] (mes|${MS})${FIM}`)) { if (m[1] === 'mes') { const d = iso(Y, M, 15); return { d: d >= hoje ? d : maisMes(d, 1) }; } return { d: futuro(mesDe(m[1]), 15, hoje) }; }
      if (m = L.le(`(?:no |em |na )?(?:comeco|inicio) d[eo] (mes|ano|${MS})${FIM}`)) { if (m[1] === 'mes') return { d: maisMes(iso(Y, M, 1), 1) }; if (m[1] === 'ano') return { d: iso(Y + 1, 1, 1) }; return { d: futuro(mesDe(m[1]), 1, hoje) }; }
      if (m = L.le(`(?:em|daqui a?|dentro de|in|\\+) ?(${NU}) (dias? uteis|dias?|semanas?|mes(?:es)?|anos?|quinzenas?|work ?days?|days?|weeks?|months?|years?)${FIM}`)) { const n = nDe(m[1]); return { d: soma(hoje, n, m[2]) }; }
      if (m = L.le(`(?:em|daqui a?|dentro de|in|\\+) ?(?:(${NU}) ?(h|horas?|hours?|min|minutos?|minutes?|mins)(?: e (meia|\\d{1,2})(?: ?min(?:utos)?)?)?|(meia hora))${FIM}`)) return { rel: m[4] ? 30 : /^h/.test(m[2]) ? nDe(m[1]) * 60 + (m[3] === 'meia' ? 30 : +(m[3] || 0)) : nDe(m[1]) };
      if (m = L.le(`(?:no |ate o |o )?(natal|ano novo|reveillon|carnaval)${FIM}`)) { if (!/^(no|ate|o) /.test(m[0]) && !fim) return null; if (m[1] === 'carnaval') return null; return { d: m[1] === 'natal' ? futuro(12, 25, hoje) : m[1] === 'reveillon' ? futuro(12, 31, hoje) : futuro(1, 1, hoje) }; }
      if (m = L.le(`(?:(?:na|no|n?esta|n?este|n?essa|n?esse|proxim[ao]|this|next|on) )+(${DS})(?: (?:que vem|da semana que vem))?${FIM}`)) { let d = proxWd(hoje, wdDe(m[1]), true); if (/que vem|next/.test(m[0]) && num(d) < num(proxWd(hoje, 1))) d = mais(d, 7); return { d }; }
      if (m = L.le(`(${DSL})(?: que vem)?${FIM}(?!s)`)) { let d = proxWd(hoje, wdDe(m[1])); if (/que vem/.test(m[0]) && num(d) < num(proxWd(hoje, 1))) d = mais(d, 7); return { d }; }
      if (fim && (m = L.le(`(${DS})${FIM}`))) return { d: proxWd(hoje, wdDe(m[1])) };
      if (m = L.le(`(?:(?:no|o|ao|n?este|proximo) )?dia (\\d{1,2})(?:o)?${FIM}`)) { const n = +m[1]; if (n < 1 || n > 31) return null; let d = iso(Y, M, 1); for (let k = 0; k < 14; k++) { const [a, b] = partes(maisMes(d, k)); if (n <= diasNoMes(a, b) && iso(a, b, n) >= hoje) return { d: iso(a, b, n) }; } return null; }
      if (fim && (m = L.le(`(?:o (?:mes de )?|o fim de )?(${MS})(?: (?:de |do )?(\\d{4}))?${FIM}`))) { const k = mesDe(m[1]), a = anoDe(m[2]) || (k < M ? Y + 1 : Y); return { d: iso(a, k, diasNoMes(a, k)), mesTodo: 1 }; }
      if (!fim && (m = L.le(`em (${MS})(?: de (\\d{4}))?${FIM}`))) { const k = mesDe(m[1]), a = anoDe(m[2]) || (k <= M ? Y + 1 : Y); return { d: iso(a, k, 1) }; }
      if (fim && (m = L.le(`(20\\d{2})${FIM}`))) return { d: iso(+m[1], 12, 31) };
      return null;
    });
  }
  function soma(d, n, u) {
    if (/util|uteis|work/.test(u)) { while (n > 0) { d = mais(d, 1); if (util(d)) n--; } return d; }
    if (/^(d)/.test(u)) return mais(d, n); if (/^(s|w)/.test(u)) return mais(d, 7 * n); if (/^q/.test(u)) return mais(d, 15 * n);
    if (/^m/.test(u)) return maisMes(d, n); return maisMes(d, 12 * n);
  }

  /* ---------- recorrência ---------- */
  // R: {f:'d|w|m|y|h|u', n, wd[], md[], nth[{n,wd}], ut[n], mo[], dt[{m,d}], par, ini, fim, vz, dep, ex{wd,mo}}
  const TODO = '(?:(?:somente|so|apenas|sempre|only) )?(?:em |n[oa]s? |a[so]? )?(?:tod[oa]s?(?: [oa]s?(?= ))?|td|a cada|cada|every|each|ev)(!)?';
  const SO = '(?:somente|so|apenas|sempre|only)(?: (?:em|n[oa]s?|a[so]?|on))?';
  function leRec(L, hoje) {
    return L.tenta(() => {
      let m; const R = {}; const ini0 = L.i;
      const wdl = (pl) => lista(L, () => { const k = L.le(`(?:(?:n?as?|n?os?|toda|todo) )?(${DS})${FIM}`); if (!k) return null; if (pl && !/s$|feiras$/.test(k[1].replace(/^(tues|thurs)$/, ''))) return null; return wdDe(k[1]); });
      const mesesDe = () => { const i = L.i; const k = L.le(` (?:de|em|in|of|no mes de|nos meses de) (?=${MS}${FIM})`); if (!k) return; const a = L.le(`(${MS}) (?:a|ate|to) (${MS})${FIM}`); if (a) { const x = mesDe(a[1]), y = mesDe(a[2]); R.mo = []; for (let z = x; ; z = z % 12 + 1) { R.mo.push(z); if (z === y) break; } return; } const l = lista(L, () => { const z = L.le(`(${MS})${FIM}`); return z ? mesDe(z[1]) : null; }); if (l && !L.le('(?= de \\d{4}| \\d)')) R.mo = l; else L.i = i; };
      // advérbios
      if (m = L.le(`(diariamente|daily|semanalmente|weekly|quinzenalmente|mensalmente|monthly|bimestralmente|trimestralmente|quarterly|semestralmente|anualmente|yearly)${FIM}`)) { const k = m[1]; Object.assign(R, /diar|dail/.test(k) ? { f: 'd', n: 1 } : /seman|week/.test(k) ? { f: 'w', n: 1 } : /quinz/.test(k) ? { f: 'd', n: 15 } : /mens|month/.test(k) ? { f: 'm', n: 1 } : /bimes/.test(k) ? { f: 'm', n: 2 } : /trimes|quart/.test(k) ? { f: 'm', n: 3 } : /semes/.test(k) ? { f: 'm', n: 6 } : { f: 'y', n: 1 }); return R; }
      if (m = L.le(`dia sim,? (?:e )?(?:outro|dia)? ?nao${FIM}|dias alternados${FIM}|em dias alternados${FIM}`)) return Object.assign(R, { f: 'd', n: 2 });
      if (m = L.le(`(${DS}) sim,? (?:e )?(?:outra|outro|${DS})? ?nao${FIM}`)) return Object.assign(R, { f: 'w', n: 2, wd: [wdDe(m[1])] });
      if (m = L.le(`semana sim,? (?:e )?(?:outra|semana)? ?nao${FIM}`)) return Object.assign(R, { f: 'w', n: 2 });
      if (m = L.le(`mes sim,? (?:e )?(?:outro|mes)? ?nao${FIM}`)) return Object.assign(R, { f: 'm', n: 2 });
      if (m = L.le(`(?:uma|1|one|once) ?(?:vez)? (?:por|ao|a|a cada|per) (dia|semana|mes|ano|day|week|month|year)${FIM}`)) return Object.assign(R, unid(1, m[1]));
      if (m = L.le(`de (${NU}) em \\1 (dias?|semanas?|mes(?:es)?|anos?|horas?|h)${FIM}`)) return Object.assign(R, unid(nDe(m[1]), m[2]));
      if (m = L.le(`(?:(?:todos os dias |todo dia )?de |from )(${DS}) (?:a|ate|to|through) (${DS})${FIM}`)) { R.f = 'w'; R.n = 1; R.wd = []; for (let z = wdDe(m[1]); ; z = (z + 1) % 7) { R.wd.push(z); if (z === wdDe(m[2])) break; } return R; }
      if (m = L.le(`(?:(${NU}) (dias?|semanas?|mes(?:es)?|anos?|horas?) (?:apos|depois de) (?:concluir|concluida|completar|terminar|feita|feito))${FIM}|after (\\d+) (days?|weeks?|months?|years?)${FIM}`)) return Object.assign(R, unid(nDe(m[1] || m[3]), m[2] || m[4]), { dep: 1 });
      const parOu = k => { R.f = 'd'; R.n = 1; R.par = /impar|odd/.test(k) ? 1 : 2; mesesDe(); return R; };
      if (m = L.le(`(?:(?:${TODO}|${SO}) )?(?:(?:em|n?os|on) )?(?:dias? )?(impar(?:es)?|par(?:es)?|odd|even)(?: days?)?(?: do mes)?${FIM}`)) { if (/dia|day|impar|odd/.test(m[0])) return parOu(m[m.length - 1]); return null; }
      if (m = L.le(`(?:(?:${TODO}|${SO}) )?(?:(?:em|n?os|on) )?(?<!${NU} )(?:dias? (?:uteis|util|de semana)|weekdays?|work ?days?)${FIM}`)) { const i = L.i; if (!/^ ?d[oe] mes/.test(L.s.slice(i))) { Object.assign(R, { f: 'w', n: 1, wd: [1, 2, 3, 4, 5] }); if (/!/.test(m[0])) R.dep = 1; mesesDe(); return R; } return null; }
      if (m = L.le(`(?:(?:${TODO}|${SO}) )?(?:(?:em|n?os|on) )?(?:(?:fins|finais) de semana|weekends)${FIM}|${TODO} (?:(?:fim|final) de semana|weekend)${FIM}`)) { Object.assign(R, { f: 'w', n: 1, wd: [6] }); mesesDe(); return R; }

      const temTodo = L.le(`${TODO} ?`), temSo = !temTodo && L.le(`${SO} `); if (temTodo && temTodo[1]) R.dep = 1;
      const lead = temTodo || temSo;
      const fimLead = L.i;
      // dias da semana
      const alt = L.le('(?:outr[oa] |other )');
      if (alt) { const w = wdl(); if (w) return Object.assign(R, { f: 'w', n: 2, wd: w }); if (m = L.le(`(dia|semana|mes|ano|day|week|month|year)${FIM}`)) return Object.assign(R, unid(2, m[1])); return null; }
      // ordinais: Nª segunda, Nº dia útil, último dia
      const ord = L.tenta(() => {
        const pre = lead ? '' : L.le('(?:n?[oa]s? )?') && '';
        const it = () => {
          let k = L.le(`(?:n?[oa] )?(${OR}) (?:e (${OR}) )?(${DS})${FIM}`); if (k && ordDe(k[1]) != null) { const w = wdDe(k[3]); return k[2] ? [{ n: ordDe(k[1]), wd: w }, { n: ordDe(k[2]), wd: w }] : [{ n: ordDe(k[1]), wd: w }]; }
          k = L.le(`(?:n?[oa] )?(${OR}|\\d{1,2}o?) ?(?:dia (?:util|de semana)|work ?day|weekday)${FIM}`); if (k) return [{ u: ordDe(k[1]) }];
          k = L.le(`(?:n?[oa] )?(ultimo|last|penultimo|primeiro|first|1st) (?:dia|day)${FIM}`); if (k) return [{ md: ordDe(k[1]) }];
          return null;
        };
        const l = lista(L, it); if (!l) return null; const fl = l.flat();
        const suf = L.le(`(?: (?:do mes|d[eo] cada mes|de todo mes|do ano|of (?:the|each|every) month))${FIM}`);
        if (!lead && !suf) { const b = L.i; mesesDe(); const tem = R.mo; L.i = b; delete R.mo; if (!/ (?:de|do) (?:cada|todo)/.test(L.s.slice(b, b + 12))) return null; }
        if (!lead && suf && /^ do mes/.test(suf[0]) && !/^ de cada|^ de todo/.test(suf[0])) return null;
        R.f = 'm'; R.n = 1; const a = fl.filter(x => x.wd != null), u = fl.filter(x => x.u != null), d = fl.filter(x => x.md != null);
        if (a.length) R.nth = a.map(x => ({ n: x.n, wd: x.wd })); if (u.length) R.ut = u.map(x => x.u); if (d.length) R.md = d.map(x => x.md); mesesDe(); return true;
      });
      if (ord) return R;
      if (lead) {
        // datas do ano: todo 5 de janeiro, todo dia 10 de março e 10 de setembro
        const dts = L.tenta(() => lista(L, () => { const k = L.le(`(?:n?o )?(?:dia )?(\\d{1,2})(?:o|st|nd|rd|th)? (?:de |of )?(${MS})${FIM}(?! de \\d{4})`) || null; if (k) return { d: +k[1], m: mesDe(k[2]) }; const j = L.le(`(${MS}) (\\d{1,2})(?:st|nd|rd|th)?${FIM}`); if (j) return { d: +j[2], m: mesDe(j[1]) }; const b = L.le(`(?:dia )?(\\d{1,2})/(\\d{1,2})${FIM}`); return b ? { d: +b[1], m: +b[2] } : null; }));
        if (dts) return Object.assign(R, { f: 'y', n: 1, dt: dts });
        if (m = L.le(`(?:dia de )?(natal|ano novo|vespera de natal|reveillon)${FIM}`)) return Object.assign(R, { f: 'y', n: 1, dt: [/vesp/.test(m[1]) ? { d: 24, m: 12 } : m[1] === 'natal' ? { d: 25, m: 12 } : m[1] === 'reveillon' ? { d: 31, m: 12 } : { d: 1, m: 1 }] });
        const w = wdl(); if (w) { Object.assign(R, { f: 'w', n: 1, wd: w }); mesesDe(); return R; }
        // intervalo
        if (m = L.le(`(${NU}) ?(dias? uteis|work ?days?|dias?|semanas?|quinzenas?|mes(?:es)?|bimestres?|trimestres?|semestres?|anos?|horas?|hrs?|h|days?|weeks?|months?|years?|hours?)${FIM}`)) {
          const n = nDe(m[1]); if (!n) return null; Object.assign(R, unid(n, m[2]));
          if (R.f === 'w') { const i = L.i; if (L.le(' ?(?:n[oa]s?|as?|aos?|on|,|toda|todo)? ?')) { const x = wdl(); if (x) R.wd = x; else L.i = i; } }
          if (R.f === 'm') { const i = L.i; L.le(' ?(?:,|n?os?|on(?: the)?)? ?'); const x = L.tenta(() => { const o = L.le(`(${OR}) (${DS})${FIM}`); if (o) return (R.nth = [{ n: ordDe(o[1]), wd: wdDe(o[2]) }], 1); const u = L.le(`(${OR}) dia util${FIM}`); if (u) return (R.ut = [ordDe(u[1])], 1); const k = L.le(`ultimo dia${FIM}`); if (k) return (R.md = [-1], 1); const q = L.le('dias? '); if (!q) return null; const l = lista(L, () => { const z = L.le(`(\\d{1,2})o?${FIM}`); return z && +z[1] <= 31 ? +z[1] : null; }); return l && (R.md = l, 1); }); if (!x) L.i = i; }
          return R;
        }
        if (m = L.le(`(dias?|days?|semanas?|week|quinzena|mes(?:es)?|month|bimestre|trimestre|quarter|semestre|ano|year|hora|hour|manhas?|tardes?|noites?|morning|evening|night)(?:${FIM}|(?<=dia)(?=\\d))`)) {
          const u = m[1];
          if (/^(dias?|days?|mes(es)?|month)$/.test(u)) { // todo dia 3, 11 e 20 | todo mês no dia 5
            const i = L.i; L.le(' ?(?:,|no|nos|on(?: the)?)? ?(?:dias? )?'); const l = lista(L, () => { const z = L.le(`(?:dia )?(\\d{1,2})(?:o|st|nd|rd|th)?${FIM}(?! ?(?:h|:|horas|dias|vezes|meses|semanas|min))`); return z && +z[1] >= 1 && +z[1] <= 31 ? +z[1] : null; });
            if (l) { const lu = L.le(` ?e? ?(?:n?o )?ultimo dia(?: do mes)?${FIM}`); Object.assign(R, { f: 'm', n: 1, md: lu ? l.concat(-1) : l }); L.le(` (?:do mes|d[eo] cada mes|de todo mes|do mes todo)${FIM}`); mesesDe(); return R; } L.i = i;
            const o = /^m/.test(u) && L.tenta(() => { L.le(' ?(?:,|n[oa]|on(?: the)?)? ?'); const a = L.le(`(${OR}) (${DS})${FIM}`); if (a) return { nth: [{ n: ordDe(a[1]), wd: wdDe(a[2]) }] }; const b = L.le(`(${OR}) dia util${FIM}`); if (b) return { ut: [ordDe(b[1])] }; if (L.le(`ultimo dia${FIM}`)) return { md: [-1] }; return null; });
            if (o) return Object.assign(R, { f: 'm', n: 1 }, o);
          }
          if (/^manha|^morn/.test(u)) return Object.assign(R, { f: 'd', n: 1, h: '09:00' }); if (/^tarde/.test(u)) return Object.assign(R, { f: 'd', n: 1, h: '14:00' }); if (/^noite|^even|^night/.test(u)) return Object.assign(R, { f: 'd', n: 1, h: '19:00' });
          Object.assign(R, unid(1, u));
          if (R.f === 'w') { const i = L.i; if (L.le(' ?(?:n[oa]s?|as?|on|,) ?')) { const x = wdl(); if (x) R.wd = x; else L.i = i; } }
          if (R.f === 'y') { const i = L.i; if (L.le(' ?(?:em|no|n?o dia|on|,) ?')) { const k = L.le(`(?:dia )?(\\d{1,2}) (?:de )?(${MS})${FIM}`); if (k) R.dt = [{ d: +k[1], m: mesDe(k[2]) }]; else L.i = i; } }
          if (R.f === 'd') mesesDe(); return R;
        }
        // todo janeiro (dia 5)
        if (m = L.le(`(${MS})(?:,? (?:no )?dia (\\d{1,2}))?${FIM}`)) return Object.assign(R, { f: 'y', n: 1, dt: [{ d: +(m[2] || 1), m: mesDe(m[1]) }] });
        // todo 3º | every 25 | every 2, 15, 27
        const l = L.tenta(() => lista(L, () => { const z = L.le(`(?:dia )?(\\d{1,2})(?: ?(?:o|st|nd|rd|th))?${FIM}(?! ?(?:h${FIM}|:|horas|vezes|min))`); return z && +z[1] >= 1 && +z[1] <= 31 ? +z[1] : null; }));
        if (l && temTodo) { Object.assign(R, { f: 'm', n: 1, md: l }); L.le(` (?:do mes|d[eo] cada mes|dia do mes)${FIM}`); mesesDe(); return R; }
        if (temSo) { if (m = L.le(`(?:dias? )(\\d{1,2})${FIM}`)) return null; }
        L.i = fimLead; return null;
      }
      // sem "todo": dias da semana no plural, "às segundas", "dias 5 e 20 de cada mês"
      const pl = L.tenta(() => { const w = wdl(true); return w; }); if (pl) { Object.assign(R, { f: 'w', n: 1, wd: pl }); mesesDe(); return R; }
      if (m = L.tenta(() => { if (!L.le('(?:n?[oa]s? )?dias? ')) return null; const l = lista(L, () => { const z = L.le(`(\\d{1,2})o?${FIM}`); return z ? +z[1] : null; }); return l && L.le(` d[eo] (?:cada|todo) mes${FIM}`) ? l : null; })) return Object.assign(R, { f: 'm', n: 1, md: m });
      return null;
    });
  }
  function unid(n, u) {
    if (/util|uteis|work/.test(u)) return n === 1 ? { f: 'w', n: 1, wd: [1, 2, 3, 4, 5] } : { f: 'u', n };
    if (/^(hora|h|hr|hour)/.test(u)) return { f: 'h', n }; if (/^d/.test(u)) return { f: 'd', n }; if (/^quinz/.test(u)) return { f: 'd', n: 15 * n };
    if (/^(semestre)/.test(u)) return { f: 'm', n: 6 * n }; if (/^(s|w)/.test(u)) return { f: 'w', n }; if (/^bim/.test(u)) return { f: 'm', n: 2 * n }; if (/^(trim|quart)/.test(u)) return { f: 'm', n: 3 * n };
    if (/^m/.test(u)) return { f: 'm', n }; return { f: 'y', n };
  }

  /* ---------- dia combina com a regra? (a = âncora) ---------- */
  function casa(R, d, a) {
    const [y, m, dd] = partes(d), w = dsem(d), ult = diasNoMes(y, m);
    if (R.mo && !R.mo.includes(m)) return false; if (R.par && dd % 2 !== R.par % 2) return false;
    if (R.ex && (R.ex.wd?.includes(w) || R.ex.mo?.includes(m) || R.ex.dt?.includes(d))) return false;
    const n = R.n || 1, [ay, am, ad] = partes(a);
    if (R.f === 'd') return (((num(d) - num(a)) % n) + n) % n === 0;
    if (R.f === 'u') { if (!util(d)) return false; let k = 0, x = num(a), t = num(d); if (t < x) return false; while (x < t) { x++; if (util(deNum(x))) k++; } return k % n === 0; }
    if (R.f === 'w') { if (!(R.wd || [dsem(a)]).includes(w)) return false; if (n === 1) return true; const s = x => Math.floor((num(x) + 3) / 7); return (((s(d) - s(a)) % n) + n) % n === 0; }
    const dentro = () => {
      if (R.nth) return R.nth.some(o => o.wd === w && (o.n > 0 ? Math.ceil(dd / 7) === o.n : Math.ceil((ult - dd + 1) / 7) === -o.n));
      if (R.ut) { if (!util(d)) return false; let k = 0; for (let x = 1; x <= dd; x++) if (util(iso(y, m, x))) k++; let t = 0; for (let x = dd; x <= ult; x++) if (util(iso(y, m, x))) t++; return R.ut.some(o => o > 0 ? o === k : -o === t); }
      return (R.md || [ad]).some(o => o < 0 ? dd === ult + 1 + o : dd === Math.min(o, ult));
    };
    if (R.f === 'm') { if (!dentro()) return false; return (((y * 12 + m - ay * 12 - am) % n) + n) % n === 0; }
    if (R.f === 'y') { const dt = R.dt || [{ m: am, d: ad }]; return dt.some(o => o.m === m && dd === Math.min(o.d, ult)) && (((y - ay) % n) + n) % n === 0; }
    return false;
  }
  function proxima(R, de, a, inclusive) { // primeira data depois de "de"
    if (R.ini && de < R.ini) { de = R.ini; inclusive = true; } a = a || R.ini || de;
    let x = num(de) + (inclusive ? 0 : 1); const lim = x + 366 * (R.f === 'y' ? 9 : 5) + (R.n || 1) * 31;
    for (; x < lim; x++) { const d = deNum(x); if (R.fim && d > R.fim) return null; if (casa(R, d, a)) return d; }
    return null;
  }

  /* ---------- frase completa ---------- */
  const inicioPalavra = (s, i) => i === 0 || !/[a-z0-9]/.test(s[i - 1]);
  function achaTempo(s, hoje, agora, livre) { // s normalizado; livre(i,f): trecho disponível
    const ok = (i, f) => { for (let x = i; x < f; x++) if (!livre(x)) return false; return true; };
    const compl = (L, R, r) => { // horários, início, fim, exceções depois do trecho principal
      for (let volta = 0; volta < 8; volta++) {
        const i = L.i; L.le(' ?,? ?(?:e )?'); let m, v;
        if (v = leHora(L)) { if (!r.h) { r.h = v; continue; } }
        if (v = leDur(L)) { r.du = v; continue; }
        if (R) {
          if (L.le(`(?:a partir d[eoa]s?|comecando(?: em| n[oa]| d[eoa])?|iniciando(?: em| n[oa])?|com inicio(?: em)?|desde|starting(?: on| from| at)?|from|a contar de) ?`)) { const h = leHora(L); if (h) { r.h = h; continue; } const d = leData(L, hoje) || (() => { const k = L.le(`(\\d{1,2})o?${FIM}`); return k ? leData(new Leitor('dia ' + k[1]), hoje) : null; })() || (() => { const k = L.le(`(${MS})(?: de (\\d{4}))?${FIM}`); return k ? { d: futuro(mesDe(k[1]), 1, hoje, anoDe(k[2])) } : null; })(); if (d && d.d) { R.ini = d.d; continue; } L.i = i; break; }
          if (L.le(`(?:ate|until|ending(?: on)?|terminando(?: em)?) (?:o |a |ao )?`)) { const d = leData(L, hoje, { fim: true }) || (() => { const k = L.le(`(\\d{1,2})o?${FIM}`); return k ? leData(new Leitor('dia ' + k[1]), hoje) : null; })(); if (d && d.d) { R.fim = d.d; if (d.mesTodo && !/\d{4}$/.test(L.s.slice(i, L.i))) R.fm = 1; continue; } L.i = i; break; }
          if (m = L.le(`(?:por|durante|pelos proximos|pelas proximas|nos proximos|nas proximas|for) (${NU}) (dias?|semanas?|mes(?:es)?|anos?|days?|weeks?|months?|years?)${FIM}`)) { R.dura = [nDe(m[1]), m[2]]; continue; }
          if (m = L.le(`(?:por )?(${NU}) (?:vezes|x|times|vez)${FIM}`)) { R.vz = nDe(m[1]); continue; }
          if (L.le(`(?:exceto|menos|salvo|tirando|except)(?: (?:em|n?[oa]s?|a[so]?|on))? `)) { let ex = R.ex || {}; if (L.le(`(?:fins|finais|fim|final) de semana${FIM}|weekends?${FIM}`)) ex.wd = [0, 6]; else { const w = lista(L, () => { const k = L.le(`(?:n?[oa]s? )?(${DS})${FIM}`); return k ? wdDe(k[1]) : null; }); if (w) ex.wd = w; else { const z = lista(L, () => { const k = L.le(`(${MS})${FIM}`); return k ? mesDe(k[1]) : null; }); if (z) ex.mo = z; else { const d = leData(L, hoje); if (d && d.d) ex.dt = [d.d]; else { L.i = i; break; } } } } R.ex = ex; continue; }
          if (R.f === 'w' && !R.wd && L.le('(?:n[oa]s?|as?|on) ')) { const w = lista(L, () => { const k = L.le(`(?:n?[oa]s? )?(${DS})${FIM}`); return k ? wdDe(k[1]) : null; }); if (w) { R.wd = w; continue; } }
        }
        L.i = i; break;
      }
    };
    const sai = (ini, L, R, r, tr) => { tr.push([ini, L.i]); return Object.assign(r, { R, tr }); };
    let achado = null;
    for (let i = 0; i < s.length && !achado; i++) { // 1. recorrência
      if (!inicioPalavra(s, i) || !/[a-z0-9]/.test(s[i])) continue; const L = new Leitor(s, i), r = {}, h = leHora(L); if (h) { r.h = h; L.le(',? ?'); } const R = leRec(L, hoje); if (!R || !ok(i, L.i)) continue; const hp = R.h; delete R.h; compl(L, R, r); if (hp && !r.h) r.h = hp; achado = sai(i, L, R, r, []);
    }
    if (!achado) for (let i = 0; i < s.length; i++) { // 2. data única: vale a última
      if (!inicioPalavra(s, i) || !/[a-z0-9+]/.test(s[i])) continue; const L = new Leitor(s, i), r = {}, h = leHora(L); if (h) { r.h = h; L.le(',? ?'); } const d = leData(L, hoje); if (!d || !ok(i, L.i)) continue; if (d.rel) { const t = new Date(+agora + d.rel * 6e4); r.d = isoDe(t); r.h = p2(t.getHours()) + ':' + p2(t.getMinutes()); } else { r.d = d.d; if (d.h) r.h = d.h; } compl(L, null, r); achado = sai(i, L, null, r, []); i = L.i - 1;
    }
    const noAchado = i => achado && achado.tr.some(([a, b]) => i >= a && i < b);
    if (!achado || !achado.h) for (let i = 0; i < s.length; i++) { // 3. hora solta em outro ponto da frase
      if (!inicioPalavra(s, i) || !/[a-z0-9@]/.test(s[i]) || noAchado(i)) continue; const L = new Leitor(s, i), h = leHora(L); if (!h || !ok(i, L.i)) continue; if (/^(de|pela|a|na) /.test(s.slice(i)) && !achado && !/\d/.test(s.slice(i, L.i))) continue; if (!achado) achado = { tr: [] }; achado.h = h; achado.tr.push([i, L.i]); break;
    }
    if (!achado || !achado.du) for (let i = 0; i < s.length; i++) { if (!inicioPalavra(s, i) || noAchado(i)) continue; const L = new Leitor(s, i), v = leDur(L); if (v && ok(i, L.i)) { achado = achado || { tr: [] }; achado.du = v; achado.tr.push([i, L.i]); break; } }
    return achado;
  }
  function fecha(r, texto, hoje, agora) { // monta o campo due
    const hm = p2(agora.getHours()) + ':' + p2(agora.getMinutes()); const due = {};
    if (r.R) {
      const R = r.R; R.n = R.n || 1; if (R.fm) { delete R.fm; if (R.f !== 'h' && !proxima(R, R.ini && R.ini > hoje ? R.ini : hoje, R.ini || hoje, true)) R.fim = maisMes(R.fim, 12); } due.r = texto; if (r.h) due.h = r.h;
      if (R.f === 'h') { const base = R.ini || hoje; due.d = base; if (!due.h) { const t = new Date(+agora + 36e5 * R.n); due.d = isoDe(t); due.h = p2(t.getHours()) + ':' + p2(t.getMinutes()); } else if (base === hoje && due.h <= hm) due.d = mais(hoje, 1); }
      else {
        let de = R.ini && R.ini > hoje ? R.ini : hoje, a = R.ini || hoje, inc = !(r.h && de === hoje && r.h <= hm);
        if (!R.ini && ((R.f === 'd' && R.n > 1) || (R.f === 'w' && R.n > 1 && !R.wd) || R.f === 'u')) a = hoje;
        if (R.f === 'w' && R.n > 1 && R.wd && !R.ini) { a = proxima({ ...R, n: 1 }, de, de, inc) || hoje; }
        if ((R.f === 'm' || R.f === 'y') && R.n > 1 && !R.ini) { a = proxima({ ...R, n: 1 }, de, de, inc) || hoje; }
        due.d = proxima(R, de, a, inc) || proxima({ ...R, fim: undefined }, de, a, inc) || hoje;
      }
      if (R.dura) { R.fim = mais(soma(R.ini || hoje, R.dura[0], R.dura[1]), -1); if (R.f !== 'd') R.fim = mais(R.fim, 1); delete R.dura; }
      due.R = R;
    } else if (r.d) { due.d = r.d; if (r.h) due.h = r.h; }
    else if (r.h) { due.d = r.h <= hm ? mais(hoje, 1) : hoje; due.h = r.h; }
    else return null;
    return due;
  }
  const contexto = o => ({ hoje: o?.hoje || hojeLocal(), agora: o?.agora || (o?.hoje ? new Date(o.hoje + 'T00:00:01') : new Date()) });
  function data(texto, o) { // texto só de data → due ou null; exige aproveitar a frase toda
    const { hoje, agora } = contexto(o), s = norm(texto), r = achaTempo(s, hoje, agora, () => true); if (!r || !(r.R || r.d || r.h)) return null;
    const resto = Array.from(s).map((c, i) => r.tr.some(([a, b]) => i >= a && i < b) ? ' ' : c).join('').replace(/[ ,.;!]+/g, ''); if (resto.length > (o?.folga ?? 3)) return null;
    const due = fecha(r, texto.trim(), hoje, agora); if (due && r.du) due.du = r.du; return due;
  }

  /* ---------- adição rápida ---------- */
  // cat: {l:[{id,n}], p:[{id,n}], s:[{id,n,pj}]}; ignora: trechos que a pessoa mandou não interpretar
  function frase(texto, cat = {}, o = {}) {
    const { hoje, agora } = contexto(o), s = norm(texto), usado = new Array(texto.length).fill(false), marcas = [], r = { l: [], novas: [] };
    const ign = (o.ignora || []).map(norm); for (const g of ign) { let i = -1; while (g && (i = s.indexOf(g, i + 1)) >= 0) for (let x = i; x < i + g.length; x++) usado[x] = 'ign'; }
    const livre = i => !usado[i]; const usa = (a, b, tipo, v) => { while (b > a && s[b - 1] === ' ') b--; for (let x = a; x < b; x++) usado[x] = true; marcas.push({ a, b, tipo, v }); };
    let m; const url = /https?:\/\/\S+/g; while (m = url.exec(s)) for (let x = m.index; x < m.index + m[0].length; x++) usado[x] = 'url';
    const nome = (i, itens) => { // maior nome conhecido que começa em i
      let melhor = null; const resto = s.slice(i);
      for (const it of itens || []) for (const k of [norm(it.n), norm(it.n).replace(/[^\p{L}\p{N}\s&.+-]/gu, '').trim()]) if (k && resto.startsWith(k) && !/[a-z0-9]/.test(resto[k.length] || ' ') && (!melhor || k.length > melhor.f - i)) melhor = { it, f: i + k.length };
      if (!melhor) { const p = resto.match(/^[^\s,;]+/); if (p) { const c = (itens || []).filter(it => norm(it.n).startsWith(p[0])); if (c.length === 1 && p[0].length > 2) melhor = { it: c[0], f: i + p[0].length }; } }
      return melhor;
    };
    for (let i = 0; i < s.length; i++) {
      if (!livre(i) || (i && !/[\s(]/.test(s[i - 1]))) continue; const c = s[i];
      if (m = /^p([1-4])(?![a-z0-9])/.exec(s.slice(i))) { r.p = +m[1]; usa(i, i + 2, 'p', r.p); continue; }
      if (m = /^!!([1-4])(?![a-z0-9])/.exec(s.slice(i))) { r.p = +m[1]; usa(i, i + 3, 'p', r.p); continue; }
      if (c === '@' || c === '%') { const k = nome(i + 1, cat.l); if (k) { if (!r.l.includes(k.it.id)) r.l.push(k.it.id); usa(i, k.f, 'l', k.it.n); i = k.f - 1; continue; } if (m = /^[@%]([^\s@#,;]+)/.exec(texto.slice(i))) { if (!/^\d+h?/.test(m[1])) { r.novas.push(m[1]); usa(i, i + m[0].length, 'l', m[1]); } } continue; }
      if (c === '#') { const k = nome(i + 1, cat.p); if (k) { r.pj = k.it.id; usa(i, k.f, 'j', k.it.n); i = k.f - 1; } else if (m = /^#([^\s@#,;]+)/.exec(texto.slice(i))) { r.pjNovo = m[1]; usa(i, i + m[0].length, 'j', m[1]); } continue; }
      if (c === '/') { const k = nome(i + 1, (cat.s || []).filter(x => !r.pj || x.pj === r.pj)); if (k) { r.sc = k.it.id; r.pj = r.pj || k.it.pj; usa(i, k.f, 's', k.it.n); i = k.f - 1; } continue; }
      if (c === '{') { const f = s.indexOf('}', i); if (f > 0) { const d = data(texto.slice(i + 1, f), { hoje, agora }); if (d && !d.R) { r.dl = d.d; usa(i, f + 1, 'dl', d.d); i = f; } } continue; }
      if (m = /^(?:com )?prazo(?: final)?:? (?:ate |em |para |no |na )?/.exec(s.slice(i))) { const L = new Leitor(s, i + m[0].length), d = leData(L, hoje, { fim: true }); if (d && d.d) { r.dl = d.d; usa(i, L.i, 'dl', d.d); i = L.i - 1; } continue; }
      if (c === '!' || (m = /^lembr(?:ar|ete|e|ar-me|a)(?: me)?:? /.exec(s.slice(i)))) {
        const j = i + (c === '!' ? 1 : m[0].length), q = /^(\d{1,3}) ?(min|minutos?|m|h|horas?|dias?|semanas?) antes(?![a-z])/.exec(s.slice(j)) || /^(na hora|no horario)(?![a-z])/.exec(s.slice(j));
        if (q) { const v = /^na|^no/.test(q[1]) ? 0 : +q[1] * (/^m/.test(q[2]) ? 1 : /^h/.test(q[2]) ? 60 : /^d/.test(q[2]) ? 1440 : 10080); (r.rm = r.rm || []).push({ m: v }); usa(i, j + q[0].length, 'rm', v); i = j + q[0].length - 1; continue; }
        const L = new Leitor(s, j), h0 = leHora(L); if (h0) L.le(' ?'); const d = leData(L, hoje), h = h0 || (L.le(' ?') && leHora(L)); if (d || h) { const e = d?.rel ? (() => { const t = new Date(+agora + d.rel * 6e4); return isoDe(t) + 'T' + p2(t.getHours()) + ':' + p2(t.getMinutes()); })() : (d?.d || (h <= p2(agora.getHours()) + ':' + p2(agora.getMinutes()) ? mais(hoje, 1) : hoje)) + 'T' + (h || '09:00'); (r.rm = r.rm || []).push({ em: e }); usa(i, L.i, 'rm', e); i = L.i - 1; } continue;
      }
    }
    const t = achaTempo(s, hoje, agora, livre);
    if (t) { const tx = t.tr.slice().sort((a, b) => a[0] - b[0]).map(([a, b]) => texto.slice(a, b).trim()).join(' '); if (t.R || t.d || t.h) { r.due = fecha(t, tx, hoje, agora); for (const [a, b] of t.tr) usa(a, b, 'due', r.due); } else for (const [a, b] of t.tr) usa(a, b, 'du', t.du); if (t.du) r.du = t.du; }
    marcas.sort((a, b) => a.a - b.a); let n = ''; for (let i = 0; i < texto.length; i++) if (usado[i] !== true) n += texto[i];
    r.n = n.replace(/\s{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/^[\s,;-]+|[\s,;]+$/g, '').trim(); r.marcas = marcas; if (o.ignora?.length) r.n = r.n || texto.trim(); return r;
  }

  /* ---------- concluir / adiar ---------- */
  function avanca(due, hoje = hojeLocal(), agora = horaLocal()) { // próxima ocorrência, ou null se acabou
    const R = due.R; if (!R) return null;
    if (R.vz != null && R.vz <= 1) return null; const nR = R.vz != null ? { ...R, vz: R.vz - 1 } : R;
    if (R.f === 'h') { let t = R.dep ? num(hoje) * 1440 + minutos(agora) : num(due.d) * 1440 + minutos(due.h || '00:00'); const ref = num(hoje) * 1440 + minutos(agora); do t += 60 * R.n; while (t <= ref); const d = deNum(Math.floor(t / 1440)); return R.fim && d > R.fim ? null : { ...due, d, h: deMin(t % 1440), R: nR }; }
    let d;
    if (R.dep) { d = R.wd || R.md || R.nth || R.ut || R.par || R.dt ? proxima(R, hoje, hoje) : soma(hoje, R.n, { d: 'dia', w: 'semana', m: 'mes', y: 'ano', u: 'dias uteis' }[R.f]); if (R.fim && d > R.fim) d = null; }
    else d = proxima(R, due.d > hoje ? due.d : hoje, due.a || due.d);
    if (!d) return null; const r = { ...due, d, R: nR };
    // o dia 31 e os anos bissextos não podem "escorregar": guarda a âncora original
    if (!R.dep && !R.md && !R.nth && !R.ut && !R.dt && (R.f === 'm' || R.f === 'y')) r.a = due.a || due.d; return r;
  }
  const seguintes = (due, n, ate) => { const r = []; let d = due; const lim = ate || '9999'; while (r.length < n) { d = avanca(d, d.d, d.h || '23:59'); if (!d || d.d > lim) break; r.push(d); } return r; };

  /* ---------- descrição da regra ---------- */
  const junta = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  function descreve(R) {
    if (!R) return ''; const n = R.n || 1, D = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], o = (k, f) => k === -1 ? (f ? 'última' : 'último') : k === -2 ? (f ? 'penúltima' : 'penúltimo') : k + (f ? 'ª' : 'º'); let t;
    if (R.par) t = R.par === 1 ? 'Dias ímpares' : 'Dias pares';
    else if (R.f === 'h') t = n === 1 ? 'A cada hora' : `A cada ${n} horas`; else if (R.f === 'd') t = n === 1 ? 'Todo dia' : `A cada ${n} dias`; else if (R.f === 'u') t = `A cada ${n} dias úteis`;
    else if (R.f === 'w') { const w = R.wd && R.wd.slice().sort((a, b) => a - b); if (w && w.join() === '1,2,3,4,5' && n === 1) t = 'Todo dia útil'; else if (w) t = (n === 1 ? (w[0] === 0 || w[0] === 6 ? 'Todo ' : 'Toda ') : `A cada ${n} semanas: `) + junta(w.map(x => D[x])); else t = n === 1 ? 'Toda semana' : `A cada ${n} semanas`; }
    else if (R.f === 'm') { const c = n === 1 ? 'Todo mês' : `A cada ${n} meses`; if (R.nth) t = `${c}, ${junta(R.nth.map(x => o(x.n, x.wd > 0 && x.wd < 6) + ' ' + D[x.wd]))}`; else if (R.ut) t = `${c}, ${junta(R.ut.map(x => o(x) + ' dia útil'))}`; else if (R.md) { const s = R.md.filter(x => x > 0), u = R.md.filter(x => x < 0); t = `${c}, ${junta([...(s.length ? [(s.length > 1 ? 'dias ' : 'dia ') + junta(s)] : []), ...u.map(x => o(x) + ' dia')])}`; } else t = c; }
    else t = (n === 1 ? 'Todo ano' : `A cada ${n} anos`) + (R.dt ? ', ' + junta(R.dt.map(x => `${x.d} de ${MESES[x.m - 1]}`)) : '');
    if (R.mo) t += ', só em ' + junta(R.mo.map(x => MESES[x - 1])); if (R.dep) t += ', contando da conclusão';
    if (R.ex) { const e = [...(R.ex.wd || []).map(x => D[x]), ...(R.ex.mo || []).map(x => MESES[x - 1]), ...(R.ex.dt || []).map(curta)]; t += ', exceto ' + junta(e); }
    if (R.ini) t += ', a partir de ' + curta(R.ini); if (R.fim) t += ', até ' + curta(R.fim, true); if (R.vz != null) t += `, faltam ${R.vz}`; return t;
  }
  const curta = (d, ano) => { const [y, m, dd] = partes(d); return `${dd} ${MES[m - 1]}.` + (ano || y !== +hojeLocal().slice(0, 4) ? ' ' + y : ''); };
  function rotulo(d, hoje = hojeLocal()) { const k = num(d) - num(hoje); if (k === 0) return 'Hoje'; if (k === 1) return 'Amanhã'; if (k === -1) return 'Ontem'; if (k > 1 && k < 7) return SEM[dsem(d)].replace('-feira', '').replace(/^./, c => c.toUpperCase()); const [y, m, dd] = partes(d); return `${dd} ${MES[m - 1]}.` + (y !== +hoje.slice(0, 4) && Math.abs(k) > 60 ? ' ' + y : ''); }

  /* ---------- filtros ---------- */
  // S: {nl(id), np(id), ns(id), filhos(id)→[ids]}; devolve [{titulo, f(t)}] (uma lista por vírgula)
  function filtro(q, S, o = {}) {
    const { hoje, agora } = contexto(o); const erro = m => { throw new Error(m); };
    const inst = (tx, cedo) => { const s = norm(tx.trim()); let m; if (m = /^([+-]?) ?(\d+) ?(dias?|days?|semanas?|weeks?|mes(?:es)?|months?|anos?|h|horas?|hours?)$/.exec(s)) { const n = (m[1] === '-' ? -1 : 1) * +m[2]; if (/^h/.test(m[3])) { const t = new Date(+agora + n * 36e5); return { d: isoDe(t), h: p2(t.getHours()) + ':' + p2(t.getMinutes()) }; } return { d: /^d/.test(m[3]) ? mais(hoje, n) : /^(s|w)/.test(m[3]) ? mais(hoje, 7 * n) : maisMes(hoje, /^m/.test(m[3]) ? n : 12 * n) }; } const L = new Leitor(s), h0 = leHora(L); L.le(' ?'); const d = leData(L, hoje, { ant: true, fim: true }); L.le(' ?'); const h = h0 || leHora(L); if (!d && !h) erro(`Não entendi a data “${tx.trim()}”.`); return { d: d ? d.d : hoje, h }; };
    const cmp = (t, x) => t.d < x.d ? -1 : t.d > x.d ? 1 : x.h ? (t.h || '23:59') < x.h ? -1 : (t.h || '23:59') > x.h ? 1 : 0 : 0;
    const cor = p => { const k = norm(p.replace(/\\/g, '')).trim(); const lim = x => norm(x).trim(), so = x => chave(x); if (k.includes('*')) { const re = new RegExp('^' + k.split('*').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$'); return n => re.test(lim(n)) || re.test(so(n)); } return n => lim(n) === k || (so(k) && so(n) === so(k)); };
    const termo = bruto => {
      const tx = bruto.trim(), s = norm(tx); let m; if (!tx) erro('Falta uma condição no filtro.');
      if (/^(ver tudo|todas|tudo|view all|all)$/.test(s)) return () => true;
      if (m = /^p ?([1-4])$/.exec(s)) return t => t.p === +m[1]; if (/^(sem prioridade|no priority)$/.test(s)) return t => t.p === 4;
      if (/^(atrasad[ao]s?|vencid[ao]s?|overdue|over due|od)$/.test(s)) return t => t.due && t.due.d < hoje;
      if (/^(hoje|today)$/.test(s)) return t => t.due?.d === hoje; if (/^(amanha|tomorrow)$/.test(s)) return t => t.due?.d === mais(hoje, 1); if (/^(ontem|yesterday)$/.test(s)) return t => t.due?.d === mais(hoje, -1);
      if (/^(sem data|sem vencimento|no date|no due date)$/.test(s)) return t => !t.due; if (/^(sem prazo|no deadline)$/.test(s)) return t => !t.dl; if (/^(com prazo|deadline)$/.test(s)) return t => !!t.dl; if (/^(sem hora|sem horario|no time)$/.test(s)) return t => !t.due?.h;
      if (/^(recorrentes?|repetidas?|recurring)$/.test(s)) return t => !!t.due?.R; if (/^(subtarefas?|subtask)$/.test(s)) return t => !!t.pa; if (/^(sem etiquetas?|no labels?)$/.test(s)) return t => !t.l?.length; if (/^(sem projeto|entrada|inbox)$/.test(s)) return t => t.pj === 'entrada'; if (/^(sem secao|no section)$/.test(s)) return t => !t.sc; if (/^(com descricao)$/.test(s)) return t => !!t.ds;
      if (m = /^(?:(?:nos )?proximos |next )?(\d+) (?:dias|days)$/.exec(s)) return t => t.due && t.due.d >= hoje && t.due.d < mais(hoje, +m[1]);
      if (m = /^(?:buscar?|search): ?(.+)$/.exec(s)) return t => norm(t.n + ' ' + (t.ds || '')).includes(m[1].trim());
      if (m = /^(data|vencimento|vence|date|due|prazo|deadline|criad[ao]|created|added)(?: (antes|depois|before|after)(?: de)?)? ?:? ?(.+)$/.exec(s)) { const x = inst(m[3]), k = /^(prazo|deadline)/.test(m[1]) ? 'dl' : /^(cri|add|crea)/.test(m[1]) ? 'c' : 'due', lado = m[2] ? (/^(antes|before)/.test(m[2]) ? -1 : 1) : 0; return t => { const v = k === 'dl' ? t.dl && { d: t.dl } : k === 'c' ? t.c && { d: isoDe(new Date(t.c)) } : t.due; if (!v) return false; const c = cmp(v, x); return lado ? c === lado : c === 0; }; }
      if (s[0] === '@' || s[0] === '%') { const f = cor(tx.slice(1)); return t => (t.l || []).some(i => f(S.nl(i) || '')); }
      if (s.startsWith('##')) { const f = cor(tx.slice(2)); return t => S.linha(t.pj).some(i => f(S.np(i) || '')); } if (s[0] === '#') { const f = cor(tx.slice(1)); return t => f(S.np(t.pj) || ''); } if (s[0] === '/') { const f = cor(tx.slice(1)); return t => !!t.sc && f(S.ns(t.sc) || ''); }
      try { const x = inst(tx); return t => !!t.due && cmp(t.due, x) === 0; } catch { erro(`Não reconheci “${tx}”.`); }
    };
    const umaLista = src => {
      const T = []; let b = ''; const poe = () => { if (b.trim()) T.push({ t: b.trim() }); b = ''; };
      for (let i = 0; i < src.length; i++) { const c = src[i]; if (c === '\\' && i + 1 < src.length) { b += src[++i]; continue; } if ('&|()'.includes(c)) { poe(); T.push(c); } else if (c === '!' && !b.trim()) { b = ''; T.push('!'); } else b += c; } poe();
      let i = 0; const ou = () => { let a = e(); while (T[i] === '|') { i++; const x = a, y = e(); a = t => x(t) || y(t); } return a; }, e = () => { let a = nao(); while (T[i] === '&') { i++; const x = a, y = nao(); a = t => x(t) && y(t); } return a; }, nao = () => { if (T[i] === '!') { i++; const x = nao(); return t => !x(t); } if (T[i] === '(') { i++; const x = ou(); if (T[i] !== ')') erro('Falta fechar um parêntese.'); i++; return x; } const x = T[i++]; if (!x || !x.t) erro('Falta uma condição no filtro.'); return termo(x.t); };
      const r = ou(); if (i < T.length) erro('Confira os símbolos & | ! ( ) do filtro.'); return r;
    };
    const partesQ = []; let b = '', n = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === '\\') { b += c + (q[++i] || ''); continue; } if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) { partesQ.push(b); b = ''; } else b += c; } partesQ.push(b);
    return partesQ.filter(x => x.trim()).map(x => ({ titulo: x.trim(), f: umaLista(x) }));
  }

  /* ---------- sincronização: vale a última edição de cada registro ---------- */
  function funde(a, b) { // devolve o registro vencedor
    if (!a) return b; if (!b) return a;
    if (a.k === 'a' && b.k === 'a') { const ev = { ...a.ev, ...b.ev }; for (const k in a.ev) if (a.ev[k] === 0) ev[k] = 0;  const z = o => JSON.stringify(Object.entries(o).sort()); if (z(ev) === z(a.ev)) return a; if (z(ev) === z(b.ev)) return b; return  { ...a, ev, u: Math.max(a.u, b.u) + 1 }; }
    return b.u > a.u ? b : a;
  }
  // ação vinda do widget: {id, op:'ok'|'adia', t, d, em}
  function aplicaAcao(t, a) {
    if (!t || t.del || t.ok || a.em <= t.u) return null; if ((t.due?.d || '') !== (a.d || '')) return null; const T = new Date(a.em), hj = isoDe(T), hr = p2(T.getHours()) + ':' + p2(T.getMinutes());
    if (a.op === 'ok') { const nx = t.due?.R ? avanca(t.due, hj, hr) : null; return nx ? { ...t, due: nx, u: a.em } : { ...t, ok: a.em, u: a.em }; }
    if (a.op === 'adia' || a.op === 'hoje') { const due = { ...(t.due || {}), d: mais(hj, a.op === 'adia' ? 1 : 0) }; return { ...t, due, u: a.em }; } return null;
  }
  // lista enxuta que o widget lê
  function paraWidget(recs, hoje = hojeLocal()) {
    const L = {}, P = {}; for (const r of recs) { if (r.k === 'l') L[r.id] = r; if (r.k === 'p') P[r.id] = r; }
    return recs.filter(t => t.k === 't' && !t.del && !t.ok && !t.fixo && !(P[t.pj]?.arq)).sort((a, b) => ((a.due?.d || '9') + (a.due?.h || '99')).localeCompare((b.due?.d || '9') + (b.due?.h || '99')) || a.p - b.p || (a.o || 0) - (b.o || 0))
      .map(t => { const x = { i: t.id, n: t.n.slice(0, 120), p: t.p }; if (t.due) { x.d = t.due.d; if (t.due.h) x.h = t.due.h; if (t.due.R) { x.r = 1; const n = avanca(t.due, hoje, '23:59'); if (n) x.x = n.d; } } if (t.l?.length) { x.l = L[t.l[0]]?.n || ''; x.c = L[t.l[0]]?.cor || 'cinza'; } if (t.pj && t.pj !== 'entrada') x.j = P[t.pj]?.n || ''; if (t.pa) x.s = 1; return x; });
  }

  // momentos de aviso de uma tarefa ('AAAA-MM-DDTHH:MM', hora local)
  function avisos(t, padrao = 0) {
    if (!t || t.ok || t.del) return []; const o = new Set(), antes = m => { if (!t.due?.h) return; let k = minutos(t.due.h) - m, d = 0; while (k < 0) { k += 1440; d--; } o.add(mais(t.due.d, d) + 'T' + deMin(k)); };
    for (const r of t.rm || []) r.em ? o.add(r.em) : antes(r.m); if (t.due?.h && padrao !== '' && !(t.rm || []).some(r => r.m != null)) antes(+padrao || 0); return [...o];
  }

  return { avisos, p2, iso, isoDe, partes, num, deNum, mais, maisMes, dsem, diasNoMes, util, hojeLocal, horaLocal, minutos, deMin, MES, MESES, SEM, SE, norm, chave, data, frase, avanca, proxima, casa, seguintes, descreve, curta, rotulo, filtro, funde, aplicaAcao, paraWidget, junta };
})();
if (typeof module !== 'undefined') module.exports = Core;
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
