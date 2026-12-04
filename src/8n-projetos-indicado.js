
/* =====================================================================
   K — PROJETOS DO INDICADO: o indicado acessa os projetos da Orchestra em
   que participa e reporta sobre eles todo mês. Enquanto o reporte do mês
   não for enviado, os demais dados ficam bloqueados (só "Meus projetos").
   p.reportes = [{id, membro, ciclo, data, por, situacao, feito, entregas, proximos, atencao}]
   ===================================================================== */
const SIT_REP = {'no prazo':'t-green','atenção':'t-yellow','atrasado':'t-red'};
function normalizaProjIndicado(){
  if(!S.acesso.meusprojetos) S.acesso.meusprojetos={associado:1,parceiro:1,indicado:1};
  S.projetos.forEach(p=>{ if(!p.reportes) p.reportes=[]; });
  S.migr=S.migr||{};
  if(!S.migr.projInd){ S.migr.projInd=true;
    const p4=S.projetos.find(p=>p.id==='p4');
    if(p4 && !p4.membros.some(x=>x.m==='m10')){ p4.membros.push({m:'m10',papel:'Comunicação interna do programa'});
      const ant=addMes(cicloAberto(),-1);
      p4.reportes.push({id:uid('rp'),membro:'m10',ciclo:ant,data:envioDe(ant).replace(/-01$/,'-04'),por:'u10',situacao:'no prazo',feito:'Campanha interna de lançamento do módulo 4 (cartazes, e-mail e vídeo curto dos líderes).',entregas:'Kit de comunicação do módulo 4; pesquisa de clima rápida com 120 respostas.',proximos:'Preparar a comunicação dos módulos 5 e 6 e o evento de formatura.',atencao:''}); }
  }
}
const projDoMembro = mid => S.projetos.filter(p=>p.membros.some(x=>x.m===mid));
const projAtivosDoMembro = mid => projDoMembro(mid).filter(p=>p.status!=='concluído');
const reporteDoCiclo = (p,mid,c=cicloAberto()) => (p.reportes||[]).find(r=>r.membro===mid && r.ciclo===c);
/* só o indicado é travado pelo reporte (pedido do Jorge, 28/09/2026) */
function reportesPendentes(mid){ const m=membro(mid); if(!m || m.nivel!=='indicado' || !onbCompleto(m)) return []; return projAtivosDoMembro(mid).filter(p=>!reporteDoCiclo(p,mid)); }
const travadoPorReporte = () => nivel()==='indicado' && reportesPendentes(meuMembro()).length>0;

function vMeusProjetos(){
  const me=meuMembro(); const m=membro(me); const l=projDoMembro(me); const pend=reportesPendentes(me); const ca=cicloAberto();
  V.rep=V.rep||{};
  const hero = `<div class="card pad mhero ${pend.length?'bloq':''}"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.8">Projetos em que participo · ${NIVEIS[m.nivel].nome}</div>
    <div style="font-size:21px;font-weight:700;margin:3px 0">${esc(m.empresa)} na Orchestra</div>
    <div class="small" style="opacity:.9">${pend.length?`<b>Envie o reporte de ${nomeCiclo(ca)}</b> de ${pend.length>1?'cada projeto':'seu projeto'} para liberar os demais dados da plataforma.`:l.length?`Reporte de ${nomeCiclo(ca)} em dia ✓. Os demais dados estão liberados.`:'Sua empresa ainda não participa de projetos da Orchestra.'}</div></div>`;
  if(!l.length) return hero+`<div class="card empty" style="margin-top:14px">Quando a sua empresa entrar num projeto da rede, ele aparece aqui com os marcos e o reporte mensal.</div>`;
  return hero + l.map(p=>{ const eu_=p.membros.find(x=>x.m===me); const r=reporteDoCiclo(p,me); const f=V.rep[p.id]||(r?{...r}:{situacao:'no prazo'}); const pg=progrProj(p);
    const px=p.marcos.filter(x=>!x.feito).slice(0,3); const editar = !r || V.repEditar===p.id; const ativo=p.status!=='concluído';
    const hist=(p.reportes||[]).filter(x=>x.membro===me && x.ciclo!==ca).sort((a,b)=>b.ciclo.localeCompare(a.ciclo));
    return `<div class="card mproj" style="margin-top:14px">
      <div class="halfhead"><span class="nrbox">${p.nr}</span><div class="grow"><div class="h2">${esc(p.cliente)}</div><div class="small muted">${esc(p.titulo)} · seu papel: <b>${esc(eu_.papel)}</b></div></div>
        <span class="pill ${PROJ_STATUS[p.status].cls}">CR: ${p.status}</span><button class="btn sm" onclick="abrirProj('${p.id}')">Ver marcos</button></div>
      <div class="pad" style="padding-top:12px">
        <div class="grid2" style="gap:14px;margin-bottom:12px"><div><div class="row small"><span class="muted" style="width:90px">Programado</span><div class="bar grow"><i style="width:${pg.prog}%;background:var(--ink3)"></i></div><b>${pg.prog}%</b></div>
          <div class="row small" style="margin-top:6px"><span class="muted" style="width:90px">Realizado</span><div class="bar grow"><i style="width:${pg.real}%;background:${PROJ_STATUS[p.status].cor}"></i></div><b>${pg.real}%</b></div>
          <div class="tiny muted" style="margin-top:8px">Equipe: ${p.membros.map(x=>esc(membro(x.m).empresa)+(liderDe(p)===x.m?' (líder)':'')).join(' · ')}</div></div>
          <div><div class="tiny muted" style="margin-bottom:4px">Próximos marcos</div>${px.map(x=>`<div class="small">• ${esc(x.nome)} <span class="muted">· ${dt(x.est)}</span>${atrasoMarco(x)>0?` <span class="dchip mais">+${atrasoMarco(x)}d</span>`:''}</div>`).join('')||'<div class="small muted">Todos os marcos concluídos.</div>'}</div></div>
        ${ativo?`<div class="repbox ${r?'ok':'pend'}"><div class="row" style="margin-bottom:8px"><div class="h3 grow">Reporte de ${nomeCiclo(ca)}</div>${r?`<span class="pill t-green">enviado em ${dt(r.data)}</span>${!editar?`<button class="btn ghost sm" onclick="V.repEditar='${p.id}';V.rep['${p.id}']=null;render()">Editar</button>`:''}`:'<span class="pill t-red">obrigatório</span>'}</div>
          ${editar?`<div class="fgrid">
            <div><label class="fl">Situação da sua parte</label><select class="inp" onchange="repCampo('${p.id}','situacao',this.value)">${Object.keys(SIT_REP).map(s=>`<option ${f.situacao===s?'selected':''}>${s}</option>`).join('')}</select></div><div></div>
            <div class="full"><label class="fl">O que a sua empresa fez no projeto neste mês *</label><textarea class="inp" rows="3" id="rp_f_${p.id}" oninput="repCampo('${p.id}','feito',this.value)">${esc(f.feito||'')}</textarea></div>
            <div><label class="fl">Entregas e resultados *</label><textarea class="inp" rows="3" oninput="repCampo('${p.id}','entregas',this.value)">${esc(f.entregas||'')}</textarea></div>
            <div><label class="fl">Próximos passos</label><textarea class="inp" rows="3" oninput="repCampo('${p.id}','proximos',this.value)">${esc(f.proximos||'')}</textarea></div>
            <div class="full"><label class="fl">Pontos de atenção</label><textarea class="inp" rows="2" oninput="repCampo('${p.id}','atencao',this.value)">${esc(f.atencao||'')}</textarea></div></div>
            <div class="tfoot">${r?`<button class="btn" onclick="V.repEditar=null;V.rep['${p.id}']=null;render()">Cancelar</button>`:''}<button class="btn pri" onclick="enviarReporte('${p.id}')">${r?'Salvar reporte':'Enviar reporte'}</button></div>
            <div class="tiny muted">O líder do projeto (${esc(membro(liderDe(p)).empresa)}) vê o reporte no projeto, e um resumo sai nas notícias.</div>`
          : `<div class="relg">${[['O que fizemos',r.feito,''],['Entregas e resultados',r.entregas,''],['Próximos passos',r.proximos,'pos'],['Pontos de atenção',r.atencao,'aten']].filter(x=>x[1]).map(([t,v,c])=>`<div class="relb ${c}"><b>${t}</b>${esc(v)}</div>`).join('')}</div>
             <div class="tiny" style="margin-top:6px">Situação informada: <span class="pill ${SIT_REP[r.situacao]}">${r.situacao}</span></div>`}</div>`:'<div class="small muted">Projeto concluído. Não há reporte a enviar.</div>'}
        ${hist.length?`<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:600">Reportes anteriores (${hist.length})</summary>${hist.map(x=>`<div class="small" style="padding:6px 0;border-top:1px dashed var(--line)"><b>${nomeCiclo(x.ciclo)}</b> · <span class="pill ${SIT_REP[x.situacao]}">${x.situacao}</span> ${esc(x.feito)}</div>`).join('')}</details>`:''}
      </div></div>`; }).join('');
}
function repCampo(pid,k,v){ V.rep=V.rep||{}; const p=S.projetos.find(x=>x.id===pid); V.rep[pid]=V.rep[pid]||{...(reporteDoCiclo(p,meuMembro())||{situacao:'no prazo'})}; V.rep[pid][k]=v; }
function enviarReporte(pid){
  const p=S.projetos.find(x=>x.id===pid), me=meuMembro(); const f=(V.rep||{})[pid]||reporteDoCiclo(p,me)||{};
  if((f.feito||'').trim().length<15 || (f.entregas||'').trim().length<5){ toast('Descreva o que a sua empresa fez e as entregas do mês.'); document.getElementById('rp_f_'+pid)?.focus(); return; }
  const antes=travadoPorReporte();
  p.reportes=p.reportes.filter(r=>!(r.membro===me && r.ciclo===cicloAberto()));
  const r={id:uid('rp'),membro:me,ciclo:cicloAberto(),data:HOJE_ISO,por:S.me,situacao:f.situacao||'no prazo',feito:f.feito.trim(),entregas:(f.entregas||'').trim(),proximos:(f.proximos||'').trim(),atencao:(f.atencao||'').trim()};
  p.reportes.push(r); V.rep[pid]=null; V.repEditar=null; save();
  publicar({tipo:'projeto', titulo:`${p.cliente}: reporte de ${membro(me).empresa} (${nomeCiclo(r.ciclo)})`, texto:`${r.situacao}. ${resumo(r.feito,120)}${r.atencao?' Atenção: '+resumo(r.atencao,80):''}`, ref:{mod:'proj',id:p.id}, silencioso:true});
  render();
  toast(antes && !travadoPorReporte() ? `<div>✓</div><div><b>Reporte enviado. Acesso liberado!</b><br>Os demais dados da plataforma voltaram ao menu.</div>` : '<div>✓</div><div><b>Reporte enviado.</b> Obrigado!</div>',6000);
}
/* bloco na gaveta do projeto: os reportes dos indicados, para o líder e a equipe */
function blocoReportes(p){
  const ind=p.membros.filter(x=>membro(x.m).nivel==='indicado'); if(!ind.length) return '';
  const ca=cicloAberto();
  return `<hr class="sep"><div class="h2" style="margin-bottom:8px">Reportes dos indicados</div>${ind.map(x=>{ const l=(p.reportes||[]).filter(r=>r.membro===x.m).sort((a,b)=>b.ciclo.localeCompare(a.ciclo)); const r=l[0];
    return `<div class="relato" style="margin-bottom:8px"><div class="relh">${avM(x.m,'sm')}<b class="small">${esc(membro(x.m).empresa)}</b><span class="tiny muted">· ${esc(x.papel)}</span><span class="grow"></span>${reporteDoCiclo(p,x.m,ca)?`<span class="pill t-green">${nomeCiclo(ca)} enviado</span>`:`<span class="pill t-red">${nomeCiclo(ca)} pendente</span>`}</div>
      ${r?`<div class="relg"><div class="relb"><b>${nomeCiclo(r.ciclo)} · ${r.situacao}</b>${esc(r.feito)}</div><div class="relb"><b>Entregas</b>${esc(r.entregas)}</div>${r.proximos?`<div class="relb pos"><b>Próximos passos</b>${esc(r.proximos)}</div>`:''}${r.atencao?`<div class="relb aten"><b>Pontos de atenção</b>${esc(r.atencao)}</div>`:''}</div>`:'<div class="tiny muted">Nenhum reporte ainda.</div>'}</div>`; }).join('')}`;
}
