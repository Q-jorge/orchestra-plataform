
/* =====================================================================
   PENDÊNCIAS AO ENTRAR — ao abrir o sistema (ou trocar de usuário), um
   popup lista o que está pendente para a pessoa, com o atalho para resolver.
   Aparece uma vez por sessão para cada usuário; depois fica no botão ⚑ do topo.
   ===================================================================== */
function pendenciasDe(){
  const L=[];
  if(nivel()==='admin'){
    normalizaTutCoord(); const pa=passoAtual();
    if(pa) L.push({g:HOJE_ISO>pa.fim?'alta':'media', ic:'★', t:`Implantação: ${pa.nome} (${pa.semana})`, d:`${tarefasAbertas(pa).length} tarefa(s) em aberto · check de 45 min em ${dt(pa.fim)}${HOJE_ISO>pa.fim?' (atrasado)':''}.`, bt:'Primeiros passos', ac:"ir('tutCoord')"});
    const atr=membrosAtivos().filter(m=>situacaoMensal(m)==='atrasada');
    if(atr.length) L.push({g:'alta', ic:'✎', t:`${atr.length} membro${atr.length>1?'s':''} com a atualização mensal atrasada`, d:atr.map(m=>m.empresa).join(', ')+' — acesso restrito até o envio.', bt:'Ver o painel', ac:"ir('mensalAdm')"});
    const pend=membrosAtivos().filter(m=>situacaoMensal(m)==='pendente');
    if(pend.length) L.push({g:'media', ic:'✎', t:`${pend.length} membro${pend.length>1?'s':''} ainda não enviaram a atualização de ${nomeCiclo(cicloAberto())}`, d:`Prazo: ${dt(corteDe(cicloAberto()))}.`, bt:'Ver o painel', ac:"ir('mensalAdm')"});
    const sgN=(S.sugestoes||[]).filter(x=>x.status==='nova'); if(sgN.length) L.push({g:'baixa', ic:'💡', t:`${sgN.length} sugest${sgN.length>1?'ões':'ão'} de melhoria do app sem análise`, d:'Enviadas pelos associados.', bt:'Ver sugestões', ac:"ir('sugestoes')"});
    const npsA=(S.nps||[]).filter(x=>x.status==='a enviar'); if(npsA.length) L.push({g:'baixa', ic:'★', t:`${npsA.length} pesquisa${npsA.length>1?'s':''} NPS aguardando envio`, d:'Cadastre um disparador de e-mail para enviar automaticamente.', bt:'Configuração', ac:"ir('config')"});
    return L;
  }
  const m=membro(meuMembro()); if(!m) return L;
  if(!onbCompleto(m)){ const ps=passosDe(m), f=ps.filter(p=>m.onb[p.id]).length;
    L.push({g:'media', ic:'★', t:'Primeiros passos em andamento', d:`${f} de ${ps.length} concluídos. O menu completo aparece quando você terminar.`, bt:'Continuar', ac:"ir('tutorial')", principal:true}); return L; }
  const pr=reportesPendentes(m.id);
  if(pr.length) L.push({g:'alta', ic:'⚑', t:`Reporte de ${nomeCiclo(cicloAberto())} do projeto${pr.length>1?'s':''} ${pr.map(p=>p.cliente).join(', ')}`, d:'Obrigatório para acessar os demais dados da plataforma.', bt:'Reportar agora', ac:"ir('meusprojetos')", principal:true});
  const sit=situacaoMensal(m);
  if(sit==='atrasada') L.push({g:'alta', ic:'✎', t:`Atualização mensal de ${nomeCiclo(cicloExigido())} atrasada`, d:`O prazo era ${dt(corteDe(cicloExigido()))}. Seu acesso aos dados está restrito até o envio.`, bt:'Preencher agora', ac:"ir('mensal')", principal:true});
  else if(sit==='pendente'){ const dias=diasEntre(HOJE_ISO,corteDe(cicloAberto())); L.push({g:dias<=1?'alta':'media', ic:'✎', t:`Atualização mensal de ${nomeCiclo(cicloAberto())} pendente`, d:`Prazo: ${dt(corteDe(cicloAberto()))} (${dias<=0?'é hoje':dias===1?'amanhã':'faltam '+dias+' dias'}). Depois disso o acesso fica restrito.`, bt:'Preencher agora', ac:"ir('mensal')", principal:true}); }
  if(sit!=='em dia'){ const lf=leadsDoMembro(m.id).filter(p=>!relatoNoCiclo(p,m.id));
    if(lf.length) L.push({g:'media', ic:'✎', t:`${lf.length} lead${lf.length>1?'s':''} sem relato de evolução neste mês`, d:lf.map(p=>p.empresa).join(', ')+'. É obrigatório na atualização mensal.', bt:'Relatar', ac: lf.length===1&&(pode('prospeccao')||pode('minhasprosp'))?`abrirProsp('${lf[0].id}')`:"ir('mensal')"}); }
  const encs=S.encontros.filter(e=>TEM_RSVP(e) && e.data>=HOJE_ISO && e.data<=addDias(HOJE_ISO,30) && souConvidado(e) && !minhaResp(e));
  encs.forEach(e=>L.push({g:'baixa', ic:'◷', t:`Confirme sua presença: ${e.titulo}`, d:`${dt(e.data)}${e.horario?' · '+e.horario:''} · ${e.local}`, bt:'Responder', ac:`ir('agenda');abrirEnc('${e.id}','conf')`}));
  const meus=S.projetos.filter(p=>p.status!=='concluído' && p.membros.some(x=>x.m===m.id));
  meus.forEach(p=>{ const venc=p.marcos.filter(x=>!x.feito && x.est<HOJE_ISO && (x.resp===m.id || liderDe(p)===m.id));
    if(venc.length) L.push({g:'alta', ic:'⚑', t:`${p.cliente}: ${venc.length} marco${venc.length>1?'s':''} vencido${venc.length>1?'s':''}`, d:venc.map(x=>`${x.nome} (${dt(x.est)})`).join(', ')+'. Conclua a etapa ou replaneje a data.', bt:'Abrir o projeto', ac:`abrirProj('${p.id}')`});
    const semSt=p.marcos.filter(x=>x.feito && !x.relato && (x.resp===m.id || liderDe(p)===m.id));
    if(semSt.length) L.push({g:'media', ic:'⚑', t:`${p.cliente}: status da etapa não postado`, d:semSt.map(x=>x.nome).join(', ')+'. Poste entregáveis, resultados e pontos de atenção.', bt:'Postar status', ac:`abrirProj('${p.id}')`});
    if(liderDe(p)===m.id){ const npsA=(S.nps||[]).filter(x=>x.proj===p.id && x.status==='a enviar'); if(npsA.length) L.push({g:'baixa', ic:'★', t:`${p.cliente}: pesquisa NPS a enviar`, d:'O e-mail para o contratante está pronto para copiar.', bt:'Abrir o projeto', ac:`abrirProj('${p.id}')`}); }
  });
  const ord={alta:0,media:1,baixa:2}; return L.sort((a,b)=>ord[a.g]-ord[b.g]);
}
function mostrarPendencias(auto){
  const L=pendenciasDe(); V.popVisto=V.popVisto||{};
  if(auto){ if(!L.length || V.popVisto[S.me] || document.querySelector('#layer .ovl')) return; }
  V.popVisto[S.me]=true;
  const nome=(eu().nome||'').split(' ')[0]; const princ=L.find(x=>x.principal);
  const G={alta:['Urgente','t-red'],media:['Atenção','t-amber'],baixa:['Lembrete','t-gray']};
  modal(L.length?`Olá, ${esc(nome)}! Você tem ${L.length} pendência${L.length>1?'s':''}`:`Olá, ${esc(nome)}!`,
    L.length? `<div class="pendlist">${L.map((x,i)=>`<div class="penditem ${x.g}"><span class="pic">${x.ic}</span><div class="grow"><div class="row" style="gap:6px"><span class="pill ${G[x.g][1]}" style="font-size:10px">${G[x.g][0]}</span><b class="small">${esc(x.t)}</b></div><div class="tiny muted" style="margin-top:3px">${esc(x.d)}</div></div>
      <button class="btn sm ${x.principal?'pri':''}" onclick="fecharModal();${x.ac}">${esc(x.bt)} ${ICON.arrow}</button></div>`).join('')}</div>`
      : '<div class="empty">Nenhuma pendência. Tudo em dia! ✓</div>',
    `<button class="btn" onclick="fecharModal()">${L.length?'Ver depois':'Fechar'}</button>${princ?`<button class="btn pri" onclick="fecharModal();${princ.ac}">${esc(princ.bt)}</button>`:''}`);
}
