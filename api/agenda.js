/* Calendário pessoal da Agenda Orchestra (iCalendar).
   GET /api/agenda?t=<link do usuário>[&baixar=1]
   Quem decide o que entra é orq_agenda_feed, no banco, com as regras de leitura
   daquele usuário. Conta inativa ou link renovado não recebe nada. */
const SUPABASE = 'https://nszbtgdqfwmepwpiffxx.supabase.co';
const CHAVE = 'sb_publishable_oYKo-62bbEH-Uxslzq0pGg_6cSm6Zzc'; // publishable: pública por natureza
const SITE = 'https://orchestra-rede.vercel.app';
const DATA = /^\d{4}-\d{2}-\d{2}$/;

const txt = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const compacta = d => d.replace(/-/g, '');
function diaSeguinte(d) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); }
const hora = h => String(Math.floor(h)).padStart(2, '0') + String(Math.round((h % 1) * 60)).padStart(2, '0') + '00';

// linhas de até 75 bytes, sem partir caractere acentuado (RFC 5545)
function dobra(linha) {
  const partes = []; let atual = '', bytes = 0;
  for (const c of linha) {
    const n = Buffer.byteLength(c);
    if (bytes + n > 75) { partes.push(atual); atual = ' '; bytes = 1; }
    atual += c; bytes += n;
  }
  partes.push(atual);
  return partes.join('\r\n');
}

// mesma leitura de horário da tela da agenda (horasEnc)
function faixa(ev) {
  if (ev.tipo === 'pr') {
    const m = String(ev.hora || '').match(/(\d{1,2})[:h](\d{2})?/);
    if (!m) return null;
    const i = +m[1] + (+m[2] || 0) / 60;
    return [i, i + 1];
  }
  if (ev.tipo === 'pe' || ev.tipo === 'ev' || ev.dataFim) return null; // dia inteiro
  const m = String(ev.horario || '').match(/(\d{1,2})h(\d{2})?\D+(\d{1,2})h(\d{2})?/);
  if (m) return [+m[1] + (+m[2] || 0) / 60, +m[3] + (+m[4] || 0) / 60];
  return ev.tipo === 'hh' ? [19, 22] : [9, 12];
}

function evento(ev, agora) {
  if (!DATA.test(ev.data || '')) return [];
  const f = faixa(ev);
  const fim = DATA.test(ev.dataFim || '') ? ev.dataFim : ev.data;
  const sala = /^https:\/\/\S+$/.test(ev.link || '') ? ev.link : '';
  const local = [ev.local, ev.cidade].filter(x => x && !['A definir', '—', 'Virtual'].includes(x)).join(' · ') || sala;
  const nota = ev.tipo === 'pr' ? 'Compromisso de prospecção.'
    : `Evento oficial da Orchestra.${!f && ev.horario ? ' Horário: ' + ev.horario + '.' : ''}`;
  return [
    'BEGIN:VEVENT',
    `UID:${ev.id}@orchestra-rede`,
    `DTSTAMP:${agora}`,
    ...(f
      ? [`DTSTART;TZID=America/Sao_Paulo:${compacta(ev.data)}T${hora(f[0])}`, `DTEND;TZID=America/Sao_Paulo:${compacta(ev.data)}T${hora(f[1])}`]
      : [`DTSTART;VALUE=DATE:${compacta(ev.data)}`, `DTEND;VALUE=DATE:${compacta(diaSeguinte(fim))}`]),
    `SUMMARY:${txt(ev.titulo)}`,
    ...(local ? [`LOCATION:${txt(local)}`] : []),
    `DESCRIPTION:${txt(nota + (sala ? '\nLink da reunião: ' + sala : '') + '\nDetalhes e confirmação de presença: ' + SITE)}`,
    `URL:${sala || SITE}`,
    'END:VEVENT',
  ];
}

function montarIcs(eventos, agora = new Date()) {
  const carimbo = agora.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orchestra//Agenda Orchestra//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Agenda Orchestra', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT4H', 'X-PUBLISHED-TTL:PT4H',
    'BEGIN:VTIMEZONE', 'TZID:America/Sao_Paulo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE',
    ...eventos.flatMap(ev => evento(ev, carimbo)),
    'END:VCALENDAR',
  ].map(dobra).join('\r\n') + '\r\n';
}

async function handler(req, res) {
  const token = String((req.query && req.query.t) || '');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!/^[a-f0-9]{32,}$/.test(token)) { res.statusCode = 404; return res.end('Link inválido.'); }
  let r;
  try {
    r = await fetch(`${SUPABASE}/rest/v1/rpc/orq_agenda_feed`, {
      method: 'POST',
      headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token }),
    });
  } catch (e) { r = null; }
  if (!r || !r.ok) { res.statusCode = 502; return res.end('Agenda indisponível no momento.'); }
  const eventos = await r.json();
  if (!Array.isArray(eventos)) { res.statusCode = 404; return res.end('Link inválido ou sem acesso.'); }
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.query.baixar) res.setHeader('Content-Disposition', 'attachment; filename="agenda-orchestra.ics"');
  res.end(montarIcs(eventos));
}

module.exports = handler;
module.exports.montarIcs = montarIcs;
