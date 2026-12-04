
/* =====================================================================
   F — RESULTADOS em dois dashboards separados:
   · Orchestra — total da rede (Visão geral + F2 + F1), só números agregados
   · Meus resultados (painel particular do associado; o Admin escolhe o associado)
   V.resDash = 'orq' | 'meu'
   ===================================================================== */
function vResultados(){
  const podeMeu = podePainel(); const dash = podeMeu && V.resDash==='meu' ? 'meu' : 'orq';
  const adm = nivel()==='admin';
  const sw = `<div class="dashsw">
    <button class="${dash==='orq'?'on':''}" onclick="V.resDash='orq';render()"><span class="dic">◉</span><span class="dtx"><b>Orchestra — total da rede</b><small>resultados consolidados de todos os membros</small></span></button>
    ${podeMeu?`<button class="${dash==='meu'?'on':''}" onclick="V.resDash='meu';render()"><span class="dic">◔</span><span class="dtx"><b>${adm?'Resultados por associado':'Meus resultados'}</b><small>${adm?'o painel particular de cada associado':'privado: só você e a coordenação veem'}</small></span></button>`:''}</div>`;
  return sw + (dash==='meu' ? vPainel() : vResultadosOrq());
}
function dadosRede(){
  const rec = S.ops.filter(o=>(Array.isArray(o.para)&&o.para.length) || o.para==='associados');
  const conv = rec.filter(o=>o.status==='Ganha'), perd = rec.filter(o=>o.status==='Perdida');
  const abertas = rec.filter(o=>!['Ganha','Perdida'].includes(o.status));
  const projIndic = S.projetos.filter(p=>p.origem==='recomendado' && !p.oportunidade);
  const receita = conv.reduce((s,o)=>s+o.valor,0) + projIndic.reduce((s,p)=>s+p.valor,0);
  const ativos = S.projetos.filter(p=>p.status!=='concluído');
  const atras = ativos.map(p=>{ const c=cronProj(p); return c?Math.max(0,-c.d):0; });
  const marcosAtras = ativos.flatMap(p=>p.marcos.filter(m=>!m.feito && atrasoMarco(m)>0));
  const assoc = membrosAtivos().filter(m=>m.nivel==='associado');
  const recomendaram = assoc.filter(m=>rec.some(o=>o.autor===m.id) || projIndic.some(p=>p.indicadoPor===m.id)).length;
  const receberam = assoc.filter(m=>rec.some(o=>Array.isArray(o.para)&&o.para.includes(m.id))).length;
  return {rec, conv, perd, abertas, projIndic, receita, ativos, atras, marcosAtras, assoc, recomendaram, receberam, nps:npsCalc(S.nps||[])};
}
/* pizza genérica com fatias em ordem fixa e rótulos diretos */
function pizzaN(titulo, sub, fatias, fmt=v=>v){
  const t=fatias.reduce((s,f)=>s+f.v,0); const R=70, C=80; let ang=-Math.PI/2, svg='';
  if(!t) svg=`<circle cx="${C}" cy="${C}" r="${R}" fill="var(--gray-soft)"/><text x="${C}" y="${C+4}" text-anchor="middle" class="pvazio">sem dados</text>`;
  else fatias.forEach(f=>{ if(!f.v) return; const p=f.v/t, a0=ang, a1=ang+p*2*Math.PI; ang=a1;
    const d = p>=0.999 ? `M${C} ${C-R}A${R} ${R} 0 1 1 ${C-0.01} ${C-R}Z` : `M${C} ${C}L${C+R*Math.cos(a0)} ${C+R*Math.sin(a0)}A${R} ${R} 0 ${p>0.5?1:0} 1 ${C+R*Math.cos(a1)} ${C+R*Math.sin(a1)}Z`;
    const am=(a0+a1)/2; svg+=`<path d="${d}" fill="${f.cor}" class="fatia"><title>${esc(f.l)}: ${fmt(f.v)} (${Math.round(p*100)}%)</title></path>`+(p>=0.08?`<text x="${C+R*0.58*Math.cos(am)}" y="${C+R*0.58*Math.sin(am)+4}" text-anchor="middle" class="plbl">${Math.round(p*100)}%</text>`:''); });
  return `<div class="card pad rrpie"><div class="h3">${titulo}</div>${sub?`<div class="tiny muted" style="align-self:flex-start">${sub}</div>`:''}
    <svg viewBox="0 0 160 160" role="img" aria-label="${esc(titulo)}">${svg}</svg>
    <div class="rrleg">${fatias.map(f=>`<div><span class="sw" style="background:${f.cor}"></span>${esc(f.l)} <b>${fmt(f.v)}</b></div>`).join('')}</div></div>`;
}
function vGeralOrq(){
  const D=dadosRede(); const pct=(a,b)=>b?Math.round(a/b*100):0;
  const k=(l,v,d)=>`<div class="card kpi"><div class="l">${l}</div><div class="v">${v}</div>${d?`<div class="d">${d}</div>`:''}</div>`;
  const maxAt=Math.max(0,...D.atras); const comAtraso=D.atras.filter(x=>x>0).length;
  const orig = o => D.ativos.filter(p=>p.origem===o).reduce((s,p)=>s+p.valor,0);
  const r=(S.nps||[]).filter(x=>x.status==='respondida');
  const ano=String(HOJE.getFullYear());
  const porMes = MES3.slice(0,HOJE.getMonth()+1).map((m,i)=>({l:m, v:D.rec.filter(o=>o.data.startsWith(ano+'-'+String(i+1).padStart(2,'0'))).length}));
  return `
  <div class="card pad phero ohero"><div class="row wrap" style="gap:14px"><span class="av lg" style="background:rgba(255,255,255,.14)">◉</span><div class="grow"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.8">Resultados da Orchestra · total da rede</div>
    <div style="font-size:22px;font-weight:700">${D.assoc.length} associados · ${membrosAtivos().length} membros na rede</div><div class="small" style="opacity:.85">Números consolidados, sem abrir por associado. O resultado individual fica no dashboard "${nivel()==='admin'?'Resultados por associado':'Meus resultados'}".</div></div></div></div>
  <div class="grid4" style="margin:16px 0">
    ${k('NPS da rede (contratantes)', `<span style="color:${corNps(D.nps.score)}">${D.nps.score===null?'—':D.nps.score}</span>`, `${D.nps.n} respostas em ${S.projetos.length} projetos`)}
    ${k('Negócios recomendados na rede', D.rec.length+D.projIndic.length, `${D.conv.length+D.projIndic.length} convertidos · ${pct(D.conv.length+D.projIndic.length, D.rec.length+D.projIndic.length)}% de conversão`)}
    ${k('Receita gerada entre os membros', brlK(D.receita), 'contratos que nasceram de recomendações')}
    ${k('Recomendações em andamento', D.abertas.length, brlK(D.abertas.reduce((s,o)=>s+o.valor,0))+' em potencial')}
    ${k('Projetos ativos', D.ativos.length, brlK(D.ativos.reduce((s,p)=>s+p.valor,0))+' em execução')}
    ${k('Projetos com atraso', comAtraso?`<span style="color:var(--red)">${comAtraso}</span>`:'<span style="color:var(--green)">0</span>', maxAt?`maior atraso: ${maxAt} dias`:'todos no prazo')}
    ${k('Marcos atrasados', D.marcosAtras.length, `em ${D.ativos.length} projetos ativos`)}
    ${k('Associados que recomendaram', `${D.recomendaram}/${D.assoc.length}`, `${D.receberam} receberam recomendações`)}
  </div>
  <div class="grid3" style="margin-bottom:18px">
    ${pizzaN('Origem da receita dos projetos ativos','quanto veio de cada caminho',[{l:'Negociado pela Orchestra',v:orig('orchestra'),cor:'var(--cat1)'},{l:'Recomendado entre membros',v:orig('recomendado'),cor:'var(--cat2)'},{l:'Executado por membro',v:orig('membro'),cor:'var(--cat3)'}],brlK)}
    ${pizzaN('Destino das recomendações','situação de todas as recomendações da rede',[{l:'Convertidas',v:D.conv.length+D.projIndic.length,cor:'var(--cat1)'},{l:'Em andamento',v:D.abertas.length,cor:'var(--cat2)'},{l:'Perdidas',v:D.perd.length,cor:'var(--cat-outros)'}])}
    ${pizzaN('Respostas do NPS','contratantes, por etapa concluída',[{l:'Promotores (9–10)',v:r.filter(x=>x.nota>=9).length,cor:'var(--green)'},{l:'Neutros (7–8)',v:r.filter(x=>x.nota>=7&&x.nota<=8).length,cor:'var(--yellow)'},{l:'Detratores (0–6)',v:r.filter(x=>x.nota<=6).length,cor:'var(--red)'}])}
  </div>
  <div class="card pad"><div class="h2">Recomendações por mês</div><div class="tiny muted">oportunidades passadas entre membros em ${ano}</div>${barsV(porMes,'var(--cat1)')}</div>`;
}
