
/* =====================================================================
   AGENDA PESSOAL — leva a Agenda Orchestra para o Google, Outlook ou Apple
   Cada usuário tem um link próprio (orq_agenda_token). O calendário é gerado
   em api/agenda.js e respeita o que aquele usuário pode ver na plataforma.
   ===================================================================== */
const AGP = { host:'orchestra-rede.vercel.app', token:null };
const agpUrl = () => `https://${AGP.host}/api/agenda?t=${AGP.token}`;
const agpWebcal = () => `webcal://${AGP.host}/api/agenda?t=${AGP.token}`;

async function abrirAgendaPessoal(renovar){
  if(!NV.sb) AGP.token = 'demonstracao';
  else {
    try { AGP.token = await rpc('orq_agenda_token', {renovar:!!renovar}); }
    catch(e){ toast('Não consegui gerar o seu link agora. Tente de novo em instantes.'); return; }
  }
  desenharAgendaPessoal();
  if(renovar) toast('Novo link gerado. O anterior parou de funcionar.');
}
function desenharAgendaPessoal(){
  const demo = !NV.sb, prosp = pode('prospeccao')||pode('minhasprosp');
  const bloqueio = demo ? 'disabled title="Disponível na plataforma, fora da demonstração"' : '';
  modal('Levar para minha agenda', `
    <div class="small" style="margin-bottom:14px">Os eventos oficiais da Orchestra${prosp?' e os compromissos de prospecção de que você participa':''} aparecem na sua agenda pessoal.</div>
    ${demo?'<div class="small muted" style="margin-bottom:14px">Na demonstração, o link é apenas ilustrativo.</div>':''}

    <div class="h3" style="margin-bottom:4px">Sincronizar (recomendado)</div>
    <div class="small muted" style="margin-bottom:10px">Sua agenda busca as alterações sozinha. Datas trocadas e eventos removidos são atualizados lá.</div>
    <div class="row wrap" style="gap:8px;margin-bottom:12px">
      <button class="btn sm pri" ${bloqueio} onclick="window.open('https://calendar.google.com/calendar/r?cid='+encodeURIComponent(agpWebcal()),'_blank','noopener')">Google Agenda</button>
      <button class="btn sm" ${bloqueio} onclick="location.href=agpWebcal()">Apple ou Outlook no computador</button>
    </div>
    <label class="small" for="agp_link" style="display:block;margin-bottom:4px">Outlook na web ou outro aplicativo: copie o link e use a opção “Assinar da Web” ou “Adicionar por URL”.</label>
    <div class="row" style="gap:8px;margin-bottom:8px">
      <input id="agp_link" class="grow" readonly value="${agpUrl()}" onclick="this.select()" style="min-width:0">
      <button class="btn sm" onclick="copiarAgendaPessoal()">Copiar</button>
    </div>
    <div class="tiny muted" style="margin-bottom:18px">As mudanças podem levar algumas horas para chegar (no Google, até cerca de 1 dia). A sincronização vai só da plataforma para a sua agenda: confirme presença sempre aqui.</div>

    <div class="h3" style="margin-bottom:4px">Baixar uma vez</div>
    <div class="small muted" style="margin-bottom:10px">Arquivo .ics com a agenda de hoje. Ele não recebe alterações depois de importado.</div>
    <button class="btn sm" ${bloqueio} onclick="location.href=agpUrl()+'&baixar=1'">Baixar arquivo</button>

    <div class="tiny muted" style="margin-top:18px;padding-top:12px;border-top:1px solid var(--line)">Este link é pessoal: quem o tiver vê a sua agenda, sem precisar de senha. Se ele vazar, <a href="#" onclick="renovarAgendaPessoal();return false">gere um novo link</a>; o anterior para de funcionar e será preciso assinar de novo.</div>
  `);
}
async function copiarAgendaPessoal(){
  const t=document.getElementById('agp_link');
  try{ await navigator.clipboard.writeText(t.value); }catch(e){ t.select(); document.execCommand('copy'); }
  toast('Link copiado.');
}
function renovarAgendaPessoal(){
  if(!NV.sb) return toast('Disponível na plataforma, fora da demonstração.');
  if(confirm('Gerar um novo link? O anterior para de funcionar e sua agenda pessoal deixa de receber atualizações até você assinar de novo.')) abrirAgendaPessoal(true);
}
