
/* =====================================================================
   VERSÃO — o publicar.sh carimba a data e hora de Brasília no meta app-versao.
   De 5 em 5 min (e ao voltar para a aba) o app confere se há uma versão mais
   nova no ar e mostra "Nova versão disponível · Atualizar". Mesmo modelo do
   Propostas Quattrus.
   ===================================================================== */
const VERSAO = (document.querySelector('meta[name="app-versao"]')||{}).content || '';
const VER = {nova:null, checado:null, erro:false};
const NOVIDADES = [
  {d:'2026-12-04', itens:['Mensagens automáticas pelo WhatsApp (Administração): confirmação de cada encontro e reforço semanal dos próximos 4','O link da mensagem abre direto a confirmação de presença','Aviso de nova versão']},
  {d:'2026-11-18', itens:['Data pulada no padrão cancela o encontro e avisa quem tinha confirmado']},
  {d:'2026-11-10', itens:['Levar a Agenda Orchestra para a agenda pessoal (Google, Outlook, Apple ou arquivo .ics)']},
];
const ehVersao = v => /^\d{4}-\d{2}-\d{2}T/.test(v||'');
function verTxt(v){ if(!ehVersao(v)) return 'versão local'; const [d,h]=v.split('T'); return dt(d)+' '+h.slice(0,5); }
function seloVersao(curto){
  if(VER.nova) return `<button class="ver-selo nova" onclick="modalVersao()">${curto?'↻ Atualizar':'↻ Nova versão disponível · Atualizar'}</button>`;
  return curto ? '' : `<button class="ver-selo ok" onclick="modalVersao()" title="Ver novidades">✓ Versão atualizada<small>${verTxt(VERSAO)}</small></button>`;
}
async function checaVersao(){
  if(!ehVersao(VERSAO)) return;   // arquivo local ou demonstração montada sem carimbo
  try{ const t = await (await fetch(location.pathname+'?versao='+Date.now(), {cache:'no-store'})).text();
    const m = t.match(/name="app-versao" content="([^"]+)"/), nv = m && m[1];
    VER.checado = new Date(); VER.erro = false; const antes = VER.nova;
    VER.nova = (ehVersao(nv) && nv > VERSAO) ? nv : null;
    if(antes !== VER.nova && !document.querySelector('.ovl')) render(); }
  catch(e){ VER.erro = true; }
}
function modalVersao(){
  const h = VER.checado ? VER.checado.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : '—';
  modal('Versão da plataforma', `
    ${VER.nova ? `<div class="note small" style="margin-bottom:12px">Há uma versão mais nova no ar (${verTxt(VER.nova)}). Atualize para usar a versão mais recente. O que você já gravou continua salvo.</div>`
      : `<div class="note teal small" style="margin-bottom:12px">Você está na versão mais recente.</div>`}
    <div class="small" style="display:flex;justify-content:space-between;padding:4px 0"><span class="muted">Sua versão</span><b>${verTxt(VERSAO)}</b></div>
    <div class="small" style="display:flex;justify-content:space-between;padding:4px 0"><span class="muted">Verificado às</span><b>${VER.erro?'—':h}</b></div>
    <div class="h3" style="margin:14px 0 4px">Novidades</div>
    ${NOVIDADES.map(n=>`<div class="small" style="margin:8px 0 2px"><b>${dt(n.d)}</b></div><ul class="small" style="margin:0 0 6px;padding-left:18px">${n.itens.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`).join('')}`,
    `<button class="btn" onclick="checaVersao().then(modalVersao)">Verificar agora</button>${VER.nova?'<button class="btn pri" onclick="location.reload()">↻ Atualizar agora</button>':'<button class="btn pri" onclick="fecharModal()">Fechar</button>'}`);
}
setInterval(checaVersao, 5*60*1000);
addEventListener('focus', ()=>{ if(!VER.checado || Date.now()-VER.checado > 60000) checaVersao(); });
setTimeout(checaVersao, 3000);
