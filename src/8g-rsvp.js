
/* =====================================================================
   B — CONFIRMAÇÃO DE PARTICIPAÇÃO E AUSÊNCIA nos encontros
   Por PESSOA desde 04/12/2026: e.rsvpP = {usuarioId:{r:'vou'|'nao', motivo, em}}.
   e.rsvp (por empresa) e e.confirmados são derivados: a empresa "vai" se alguém dela vai.
   O servidor só deixa cada pessoa mudar a própria resposta e refaz o derivado.
   ===================================================================== */
const TEM_RSVP = e => ['pe','hh','vi','rg'].includes(e.tipo);
const convidados = e => membrosAtivos().filter(m=> e.tipo==='pe' || (e.tipo==='rg'&&e.publico==='associados') ? m.nivel==='associado' : true);
const pessoasConvidadas = e => { const ms=new Set(convidados(e).map(m=>m.id)); return S.usuarios.filter(u=>u.membro && ms.has(u.membro)); };
const palavras = n => String(n||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean);
const mesmoNome = (a,b) => { const x=palavras(a), y=palavras(b); return x.length&&y.length&&x[0]===y[0]&&x[x.length-1]===y[y.length-1]; };
/* resposta antiga, dada pela empresa: fica com o contato principal (o usuário com o nome do contato), senão com o 1º usuário */
function principalDe(mid){ const m=S.membros.find(x=>x.id===mid)||{}, us=S.usuarios.filter(u=>u.membro===mid);
  const c=(m.contatos||[])[0]; return (c&&us.find(u=>mesmoNome(u.nome,c.nome))) || us.find(u=>!u.admin) || us[0]; }
function normalizaRsvp(){
  S.encontros.forEach(e=>{
    if(TEM_RSVP(e) && e.rsvp && !e.rsvpP){ e.rsvpP={}; Object.entries(e.rsvp).forEach(([m,v])=>{ const u=principalDe(m); if(u) e.rsvpP[u.id]=v; }); }
    if(!TEM_RSVP(e) || e.rsvp) return;
    e.rsvp={}; (e.confirmados||[]).forEach(m=>e.rsvp[m]={r:'vou',em:addDias(e.data,-7)});
    if(e.id==='e_vi8'){ ['m1','m2','m3','m5','m7'].forEach(m=>e.rsvp[m]={r:'vou',em:'2026-09-22'}); e.rsvp.m4={r:'nao',motivo:'Workshop com cliente em Campinas no mesmo horário',em:'2026-09-23'}; e.rsvp.m9={r:'nao',motivo:'Férias',em:'2026-09-20'}; }
    if(e.id==='e_pe27'){ e.rsvp.m1={r:'vou',em:'2026-09-15'}; e.rsvp.m2={r:'vou',em:'2026-09-16'}; }
    e.rsvpP={}; Object.entries(e.rsvp).forEach(([m,v])=>{ const u=principalDe(m); if(u) e.rsvpP[u.id]=v; });
    syncConf(e);
  });
}
function syncConf(e){ const emp={};
  Object.entries(e.rsvpP||{}).forEach(([uid,v])=>{ const u=S.usuarios.find(x=>x.id===uid); if(!u||!u.membro||!v) return; const a=emp[u.membro];
    if(!a || (v.r==='vou'&&a.r!=='vou') || (v.r===a.r&&(v.em||'')>(a.em||''))) emp[u.membro]=v; });
  e.rsvp=emp; e.confirmados=Object.entries(emp).filter(([,v])=>v.r==='vou').map(([k])=>k); }
function statusRsvp(e){ const cv=pessoasConvidadas(e); const r=e.rsvpP||{};
  const vou=cv.filter(u=>r[u.id]?.r==='vou'), nao=cv.filter(u=>r[u.id]?.r==='nao'), sem=cv.filter(u=>!r[u.id]); return {cv,vou,nao,sem}; }
const minhaResp = e => (e.rsvpP||{})[S.me] || null;
const souConvidado = e => pessoasConvidadas(e).some(u=>u.id===S.me);
function setRsvp(eid, r, motivo){
  const e=S.encontros.find(x=>x.id===eid), me=S.me; e.rsvpP=e.rsvpP||{};
  const atual=e.rsvpP[me];
  if(atual && atual.r===r && r==='vou') delete e.rsvpP[me]; else e.rsvpP[me]={r, motivo:motivo||'', em:HOJE_ISO};
  syncConf(e); save();
}
function vouRsvp(eid, reabrir){ setRsvp(eid,'vou'); toast(minhaResp(S.encontros.find(x=>x.id===eid))?'Presença confirmada. ✓':'Confirmação retirada.'); render(); if(reabrir) abrirEnc(eid,'conf'); }
function naoVouRsvp(eid, reabrir){
  const e=S.encontros.find(x=>x.id===eid); const r=minhaResp(e);
  modal('Informar ausência', `<div class="small" style="margin-bottom:10px"><b>${esc(e.titulo)}</b> · ${dt(e.data)}${e.horario?' · '+e.horario:''}</div>
    <label class="fl">Motivo <span class="muted">(opcional, ajuda a coordenação a planejar)</span></label><input class="inp" id="rs_m" value="${esc(r?.r==='nao'?r.motivo:'')}" placeholder="Ex.: agenda com cliente, viagem, férias">`,
    `<button class="btn" onclick="${reabrir?`abrirEnc('${eid}','conf')`:'fecharModal()'}">Cancelar</button><button class="btn pri" onclick="setRsvp('${eid}','nao',val('rs_m'));toast('Ausência registrada.');render();${reabrir?`abrirEnc('${eid}','conf')`:'fecharModal()'}">Registrar ausência</button>`);
  setTimeout(()=>document.getElementById('rs_m')?.focus(),30);
}
function botoesRsvp(e, reabrir){
  if(!souConvidado(e) || (e.dataFim||e.data)<HOJE_ISO) return '';
  const r=minhaResp(e); const rb=reabrir?',1':'';
  return `<span class="rsvpbtns" onclick="event.stopPropagation()"><button class="rb vou ${r?.r==='vou'?'on':''}" onclick="vouRsvp('${e.id}'${rb})">✓ Vou</button><button class="rb nao ${r?.r==='nao'?'on':''}" onclick="naoVouRsvp('${e.id}'${rb})">✗ Não vou</button></span>`;
}
function barraRsvp(e){ const s=statusRsvp(e); const t=s.cv.length||1;
  return `<div class="rsvpbar" title="${s.vou.length} confirmados · ${s.nao.length} ausências · ${s.sem.length} sem resposta"><i class="v" style="width:${s.vou.length/t*100}%"></i><i class="n" style="width:${s.nao.length/t*100}%"></i></div>
    <div class="rsvpnum"><span class="v">✓ ${s.vou.length} vão</span><span class="n">✗ ${s.nao.length} não vão</span><span class="s">? ${s.sem.length} sem resposta</span></div>`; }
function blocoRsvp(e){
  const s=statusRsvp(e); const adm=nivel()==='admin'; const fut=(e.dataFim||e.data)>=HOJE_ISO;
  const col=(t,cls,l,extra)=>`<div class="rcol ${cls}"><div class="h3">${t} <span class="muted">(${l.length})</span></div>${l.map(u=>`<div class="rli">${avM(u.membro,'sm')}<div class="grow"><b class="small">${esc(u.nome)}</b> <span class="tiny muted">${esc(membro(u.membro).empresa)}</span>${extra?extra(u):''}</div></div>`).join('')||'<div class="tiny muted">—</div>'}</div>`;
  return `<div class="row wrap" style="margin-bottom:10px"><div class="grow">${barraRsvp(e)}</div>${botoesRsvp(e,true)}</div>
    <div class="rcols">${col('Confirmados','v',s.vou,u=>`<div class="tiny muted">em ${dtc(e.rsvpP[u.id].em)}</div>`)}${col('Ausências','n',s.nao,u=>`<div class="tiny muted">${esc(e.rsvpP[u.id].motivo||'sem motivo informado')}</div>`)}${col('Sem resposta','s',s.sem,u=>`<div class="tiny muted">${NIVEIS[membro(u.membro).nivel].nome}</div>`)}</div>
    ${adm&&fut&&s.sem.length?`<div class="tfoot"><button class="btn sm" onclick="cobrarRsvp('${e.id}')">${ICON.mail} Cobrar resposta de ${s.sem.length}</button></div>`:''}`;
}
function cobrarRsvp(eid){ const e=S.encontros.find(x=>x.id===eid); const s=statusRsvp(e);
  S.disparos.unshift({id:uid('d'),ts:Date.now(),data:HOJE_ISO,canal:'email',para:`${s.sem.length} pessoas sem resposta`,assunto:`[Orchestra] Confirme sua presença: ${e.titulo} (${dt(e.data)})`,corpo:`Olá! Ainda não recebemos sua confirmação para ${e.titulo}, em ${dt(e.data)}${e.horario?', '+e.horario:''} (${e.local}). Responda "Vou" ou "Não vou" na Agenda Orchestra da plataforma.`});
  save(); toast(`Lembrete enviado para ${s.sem.length} pessoas.`); }
/* cartões de status dos próximos encontros (topo da Agenda Orchestra) */
function statusProximos(encs){
  const cf=!!V.confirmar; let l=encs.filter(e=>TEM_RSVP(e)&&!e.secundario&&(e.dataFim||e.data)>=HOJE_ISO);
  l = cf ? l.filter(e=>souConvidado(e)).slice(0,4) : l.slice(0,3);
  if(!l.length) return '';
  if(V.confirmar && !V.confirmarFeito){ V.confirmarFeito=true; irConfirmar(); }
  return `<div class="sechead" id="confirmar" style="margin-top:4px;scroll-margin-top:80px"><div class="h2">${cf?'Confirme sua presença nos próximos encontros':'Status dos próximos encontros'}</div><span class="small muted">confirmação de participação e ausência</span></div>
  <div class="${cf?'':'grid3'}" style="margin-bottom:18px;${cf?'display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));':''}">${l.map(e=>{ const r=minhaResp(e); const d=new Date(e.data+'T12:00:00');
    return `<div class="card pad rsvpcard" onclick="abrirEnc('${e.id}','conf')"><div class="row" style="align-items:flex-start"><div class="datebox ${clsEnc(e)}"><b>${d.getDate()}</b><span>${MES3[d.getMonth()]}</span></div>
      <div class="grow"><div style="font-weight:700;font-size:13.3px">${esc(e.titulo)}</div><div class="tiny muted">${esc(e.local)} · ${esc(e.cidade)}${e.horario?' · '+e.horario:''}</div></div></div>
      <div style="margin-top:10px">${barraRsvp(e)}</div>
      <div class="row" style="margin-top:10px">${souConvidado(e)?`<span class="tiny ${r?(r.r==='vou'?'c-v':'c-n'):'c-s'}">${r?(r.r==='vou'?'Você confirmou presença':'Você informou ausência'):'Você ainda não respondeu'}</span>`:'<span class="tiny muted">Encontro exclusivo de associados</span>'}<span class="grow"></span>${botoesRsvp(e)}</div></div>`; }).join('')}</div>`;
}
