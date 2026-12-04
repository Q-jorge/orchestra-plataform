
/* =====================================================================
   MEU PAINEL — resultados particulares do associado (só ele e o Admin).
   Recomendados (o que o associado deu à rede) × Recebidos (o que a rede
   deu a ele), juntos em pizza: quantidade, convertidos e receita.
   ===================================================================== */
const podePainel = () => nivel()==='admin' || (nivel()==='associado' && onbCompleto(membro(meuMembro())));
function dadosPainel(mid){
  const rec = S.ops.filter(o=>o.autor===mid && Array.isArray(o.para) && o.para.some(x=>x!==mid) || o.autor===mid && o.para==='associados');
  const recConv = rec.filter(o=>o.status==='Ganha');
  const rcb = S.ops.filter(o=>Array.isArray(o.para) && o.para.includes(mid) && o.autor!==mid);
  const rcbConv = rcb.filter(o=>o.status==='Ganha');
  /* projetos recomendados fora do funil de oportunidades (origem "recomendado") */
  const projIndic = S.projetos.filter(p=>p.origem==='recomendado' && p.indicadoPor===mid && !p.oportunidade);
  const projRecebidos = S.projetos.filter(p=>p.origem==='recomendado' && p.indicadoPor && p.indicadoPor!==mid && p.membros.some(x=>x.m===mid) && !p.oportunidade);
  const receitaDada = recConv.reduce((s,o)=>s+o.valor,0) + projIndic.reduce((s,p)=>s+p.valor,0);
  const receitaRecebida = rcbConv.reduce((s,o)=>s+o.valor,0) + projRecebidos.reduce((s,p)=>s+p.valor,0);
  const meusProj = S.projetos.filter(p=>p.membros.some(x=>x.m===mid));
  const nps = npsCalc(S.nps.filter(x=>meusProj.some(p=>p.id===x.proj)));
  const ativos = meusProj.filter(p=>p.status!=='concluído');
  const atrasos = ativos.map(p=>{ const c=cronProj(p); return {p, d:c?Math.max(0,-c.d):0, m:c?.m}; });
  const marcosAtras = ativos.flatMap(p=>p.marcos.filter(m=>!m.feito && atrasoMarco(m)>0).map(m=>({p,m,d:atrasoMarco(m)})));
  return {rec, recConv, rcb, rcbConv, projIndic, projRecebidos, receitaDada, receitaRecebida, meusProj, nps, ativos, atrasos, marcosAtras,
    qRec: rec.length+projIndic.length, qRecConv: recConv.length+projIndic.length, qRcb: rcb.length+projRecebidos.length, qRcbConv: rcbConv.length+projRecebidos.length};
}
/* pizza de 2 fatias: Recomendados (slot 1) × Recebidos (slot 2), rótulos diretos + legenda */
function pizzaRR(titulo, a, b, fmt=v=>v){
  const t=a+b; const R=70, C=80;
  let fat='';
  if(!t) fat=`<circle cx="${C}" cy="${C}" r="${R}" fill="var(--gray-soft)"/><text x="${C}" y="${C+4}" text-anchor="middle" class="pvazio">sem dados</text>`;
  else { let ang=-Math.PI/2;
    [[a,'var(--cat1)','Recomendados'],[b,'var(--cat2)','Recebidos']].forEach(([v,cor,nome])=>{ if(!v) return; const f=v/t, a0=ang, a1=ang+f*2*Math.PI; ang=a1;
      const d = f>=0.999 ? `M${C} ${C-R}A${R} ${R} 0 1 1 ${C-0.01} ${C-R}Z` : `M${C} ${C}L${C+R*Math.cos(a0)} ${C+R*Math.sin(a0)}A${R} ${R} 0 ${f>0.5?1:0} 1 ${C+R*Math.cos(a1)} ${C+R*Math.sin(a1)}Z`;
      const am=(a0+a1)/2; fat+=`<path d="${d}" fill="${cor}" class="fatia"><title>${nome}: ${fmt(v)} (${Math.round(f*100)}%)</title></path>`+(f>=0.08?`<text x="${C+R*0.58*Math.cos(am)}" y="${C+R*0.58*Math.sin(am)+4}" text-anchor="middle" class="plbl">${Math.round(f*100)}%</text>`:''); }); }
  const saldo = a-b;
  return `<div class="card pad rrpie"><div class="h3">${titulo}</div>
    <svg viewBox="0 0 160 160" role="img" aria-label="${esc(titulo)}: recomendados ${fmt(a)}, recebidos ${fmt(b)}">${fat}</svg>
    <div class="rrleg"><div><span class="sw" style="background:var(--cat1)"></span>Recomendados <b>${fmt(a)}</b></div><div><span class="sw" style="background:var(--cat2)"></span>Recebidos <b>${fmt(b)}</b></div></div>
    <div class="tiny muted" style="margin-top:6px;text-align:center">${t? (saldo>0?`você deu ${fmt(saldo)} a mais do que recebeu`:saldo<0?`você recebeu ${fmt(-saldo)} a mais do que deu`:'equilíbrio entre dar e receber') : ''}</div></div>`;
}
function vPainel(){
  const adm=nivel()==='admin';
  const assoc=membrosAtivos().filter(m=>m.nivel==='associado');
  if(adm && !assoc.length) return `<div class="card pad"><div class="h3">Ainda não há associados na rede</div><div class="small muted" style="margin-top:6px">O painel particular de cada associado aparece aqui depois que eles forem cadastrados em Expertises.</div></div>`;
  const mid = adm ? (V.painelMembro && assoc.some(m=>m.id===V.painelMembro) ? V.painelMembro : assoc[0].id) : meuMembro();
  if(adm) V.painelMembro=mid;
  const m=membro(mid); const D=dadosPainel(mid);
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  const k=(l,v,d,cls='')=>`<div class="card kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div>${d?`<div class="d">${d}</div>`:''}</div>`;
  const maxAtraso=Math.max(0,...D.atrasos.map(x=>x.d));
  const npsTxt = D.nps.score===null?'—':D.nps.score;
  const SITL={'Ganha':'t-green','Perdida':'t-red'};
  const lin = (o,dir) => `<tr><td class="small"><b>${esc(o.cliente)}</b><div class="tiny muted">${esc(o.titulo)}</div></td><td class="small">${dir==='rec'?(Array.isArray(o.para)?o.para.map(x=>esc(membro(x).empresa)).join(', '):'todos os associados'):esc(membro(o.autor).empresa)}</td><td><span class="pill ${OP_STATUS_CLS[o.status]}">${o.status}</span></td><td class="num small">${brlK(o.valor)}</td></tr>`;
  return `
  <div class="card pad phero"><div class="row wrap" style="gap:14px">${avM(mid,'lg')}<div class="grow"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.8">Painel particular · ${adm?'visão do Admin':'só você e a coordenação veem'}</div>
      <div style="font-size:22px;font-weight:700">${esc(m.empresa)}</div><div class="small" style="opacity:.85">${esc(m.espec.join(' · '))}</div></div>
      ${adm?`<select class="inp" style="width:auto;background:#fff;color:#13233A" onchange="V.painelMembro=this.value;render()">${assoc.map(x=>`<option value="${x.id}" ${x.id===mid?'selected':''}>${esc(x.empresa)}</option>`).join('')}</select>`:`<span class="pill" style="background:rgba(255,255,255,.15);color:#fff">${ICON.lockS} privado</span>`}</div></div>
  ${V.view!=='resultados'&&pode('resultados')&&liberado('resultados')?`<div class="small" style="margin-top:10px"><a href="#" onclick="V.resDash='orq';ir('resultados');return false">Ver os resultados da Orchestra (total da rede) →</a></div>`:''}
  <div class="grid4" style="margin:16px 0">
    ${k('NPS dos projetos em que participo', `<span style="color:${corNps(D.nps.score)}">${npsTxt}</span>`, `${D.nps.n} resposta${D.nps.n===1?'':'s'} em ${D.meusProj.length} projeto${D.meusProj.length===1?'':'s'}`)}
    ${k('Negócios recomendados', D.qRec, `${D.qRecConv} convertidos · ${pct(D.qRecConv,D.qRec)}% de conversão`)}
    ${k('Receita proporcionada aos demais', brlK(D.receitaDada), 'contratos de negócios que você recomendou')}
    ${k('Atraso nos cronogramas', maxAtraso?`<span style="color:var(--red)">${maxAtraso} d</span>`:'<span style="color:var(--green)">em dia</span>', `${D.marcosAtras.length} marco${D.marcosAtras.length===1?'':'s'} atrasado${D.marcosAtras.length===1?'':'s'} em ${D.ativos.length} projeto${D.ativos.length===1?'':'s'} ativo${D.ativos.length===1?'':'s'}`)}
    ${k('Recomendações recebidas', D.qRcb, 'oportunidades que a rede passou para você')}
    ${k('Negócios fechados das recebidas', D.qRcbConv, `${pct(D.qRcbConv,D.qRcb)}% de conversão`)}
    ${k('Receita das recomendações recebidas', brlK(D.receitaRecebida), 'contratos que chegaram pela rede')}
    ${k('Saldo dar × receber', (d=>`<span style="color:${d>=0?'var(--green)':'var(--amber)'}">${d>=0?'+':'−'}${brlK(Math.abs(d))}</span>`)(D.receitaDada-D.receitaRecebida), 'receita proporcionada − receita recebida')}
  </div>
  <div class="sechead"><div class="h2">Recomendados × Recebidos</div><span class="small muted">o que você deu à rede e o que a rede deu a você</span></div>
  <div class="grid3" style="margin-bottom:18px">
    ${pizzaRR('Quantidade de negócios', D.qRec, D.qRcb)}
    ${pizzaRR('Negócios fechados (convertidos)', D.qRecConv, D.qRcbConv)}
    ${pizzaRR('Receita proporcionada', D.receitaDada, D.receitaRecebida, brlK)}
  </div>
  <div class="grid2" style="align-items:start;margin-bottom:16px">
    <div class="card"><div class="halfhead"><div class="h3 grow"><span class="sw" style="background:var(--cat1);display:inline-block;margin-right:6px"></span>Negócios que você recomendou (${D.qRec})</div></div>
      <div class="tblwrap"><table class="tb"><thead><tr><th>Cliente</th><th>Para</th><th>Situação</th><th class="num">Valor</th></tr></thead><tbody>${D.rec.map(o=>lin(o,'rec')).join('')}${D.projIndic.map(p=>`<tr><td class="small"><b>${esc(p.cliente)}</b><div class="tiny muted">${esc(p.titulo)} · projeto indicado</div></td><td class="small">${p.membros.map(x=>esc(membro(x.m).empresa)).join(', ')}</td><td><span class="pill t-green">Ganha</span></td><td class="num small">${brlK(p.valor)}</td></tr>`).join('')||''}${!D.qRec?'<tr><td colspan="4" class="empty">Nenhum ainda.</td></tr>':''}</tbody></table></div></div>
    <div class="card"><div class="halfhead"><div class="h3 grow"><span class="sw" style="background:var(--cat2);display:inline-block;margin-right:6px"></span>Recomendações que você recebeu (${D.qRcb})</div></div>
      <div class="tblwrap"><table class="tb"><thead><tr><th>Cliente</th><th>De</th><th>Situação</th><th class="num">Valor</th></tr></thead><tbody>${D.rcb.map(o=>lin(o,'rcb')).join('')}${D.projRecebidos.map(p=>`<tr><td class="small"><b>${esc(p.cliente)}</b><div class="tiny muted">${esc(p.titulo)} · projeto indicado</div></td><td class="small">${esc(membro(p.indicadoPor).empresa)}</td><td><span class="pill t-green">Ganha</span></td><td class="num small">${brlK(p.valor)}</td></tr>`).join('')}${!D.qRcb?'<tr><td colspan="4" class="empty">Nenhuma ainda.</td></tr>':''}</tbody></table></div></div>
  </div>
  <div class="card"><div class="halfhead"><div class="h3 grow">Projetos em que participa: NPS e cronograma</div></div>
    <div class="tblwrap"><table class="tb"><thead><tr><th>Projeto</th><th>Papel</th><th>CR</th><th class="num">Atraso atual</th><th>Marco atual</th><th class="num">NPS</th></tr></thead><tbody>
    ${D.meusProj.map(p=>{ const a=D.atrasos.find(x=>x.p===p); const n=npsDoProj(p); const papel=p.membros.find(x=>x.m===mid).papel;
      return `<tr class="click" onclick="abrirProj('${p.id}')"><td class="small"><b>${esc(p.cliente)}</b><div class="tiny muted">${esc(p.titulo)}</div></td><td class="small">${esc(papel)}${liderDe(p)===mid?' <span class="tag t-brass">líder</span>':''}</td>
        <td><span class="pill ${PROJ_STATUS[p.status].cls}">${p.status}</span></td><td class="num">${a&&a.d?`<b style="color:var(--red)">${a.d} d</b>`:'<span class="muted">—</span>'}</td>
        <td class="small">${a&&a.m?`${esc(a.m.nome)} <span class="muted">· ${dt(a.m.est)}</span>`:'<span class="muted">concluído</span>'}</td><td class="num"><b style="color:${corNps(n.score)}">${n.score===null?'—':n.score}</b></td></tr>`; }).join('')||'<tr><td colspan="6" class="empty">Nenhum projeto.</td></tr>'}
    </tbody></table></div></div>
  <div class="note small" style="margin-top:12px"><b>Como é calculado:</b> "recomendados" são as oportunidades que você encaminhou a outros membros (ou abriu para todos) mais os projetos que você indicou. "Recebidos" é o contrário. Convertido é o que chegou a "Ganha". A receita é o valor dos contratos fechados. O atraso é o desvio do marco atual de cada projeto ativo (CRON), e o NPS reúne as respostas dos contratantes às etapas desses projetos.</div>`;
}
