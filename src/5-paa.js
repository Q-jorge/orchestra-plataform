
/* =====================================================================
   K — STATUS DOS PROJETOS no formato PAA (marcos pelo líder, sincronizado
   com o PAA Quattrus). CR é cálculo: marcos em aberto contra hoje, com os
   limites amarelo/vermelho em dias de S.config.paaLim.
   ===================================================================== */
const ORIGEM_PROJ = {orchestra:['Negociado pela Orchestra','t-navy'], recomendado:['Recomendado entre membros','t-brass'], membro:['Executado por membro','t-gray']};
const liderDe = p => (p.membros.find(m=>m.papel==='Líder')||p.membros[0]).m;
const podeEditarProj = p => nivel()==='admin' || liderDe(p)===meuMembro();
const dataMarco = m => m.feito ? (m.feitoEm||m.est) : m.est;
function normalizaProjetos(){
  const c=S.config; if(!c.linkPAA) c.linkPAA='https://paa.qualitin.com'; if(!c.planoPAA) c.planoPAA='Orchestra — Projetos 2026'; if(!c.paaLim) c.paaLim={amarelo:1,vermelho:15};
  let n=Math.max(0,...S.projetos.map(p=>p.nr||0));
  [...S.projetos].sort((a,b)=>a.inicio.localeCompare(b.inicio)).forEach(p=>{ if(!p.nr) p.nr=++n; });
  S.projetos.forEach(p=>{
    p.marcos.forEach(m=>{ if(!m.id) m.id=uid('mk'); if(!m.ate) m.ate=m.data; if(!m.est) m.est=m.ate; if(!m.resp) m.resp=liderDe(p); if(!m.ver) m.ver=1; if(m.feito&&!m.feitoEm) m.feitoEm=m.est; if(!m.origem) m.origem='manual'; delete m.data; });
    p.marcos.sort((a,b)=>a.ate.localeCompare(b.ate));
    if(!p.paaSync) p.paaSync = S.paaSync || Date.now()-38*60e3;
  });
  if(!S.paaSync) S.paaSync = Date.now()-38*60e3;
  normalizaEtapas();
  if(S.prosp.some(g=>!('agenda' in g))){ const sd=seed(); S.prosp.forEach(g=>{ if(!('agenda' in g)){ const q=sd.prosp.find(x=>x.id===g.id); g.agenda=q?q.agenda:null; } }); }
}
/* atraso em dias do marco (positivo = atrasado; negativo = antecipado) */
function atrasoMarco(m){
  if(m.feito) return diasEntre(m.ate, m.feitoEm||m.est);
  const ref = m.est > HOJE_ISO ? m.est : HOJE_ISO;
  return m.est < m.ate && m.est >= HOJE_ISO ? diasEntre(m.ate, m.est) : diasEntre(m.ate, ref);
}
function crProj(p){
  const ab = p.marcos.filter(m=>!m.feito); if(!ab.length) return 'concluído';
  const L=S.config.paaLim; const pior=Math.max(0,...ab.map(atrasoMarco));
  return pior>L.vermelho ? 'atrasado' : pior>=L.amarelo ? 'atenção' : 'em dia';
}
function cronProj(p){ const m=p.marcos.find(x=>!x.feito); if(!m) return null; return {m, d:-atrasoMarco(m)}; }
function progrProj(p){ const t=p.marcos.length||1; return {prog:Math.round(p.marcos.filter(m=>m.ate<=HOJE_ISO).length/t*100), real:Math.round(p.marcos.filter(m=>m.feito).length/t*100)}; }
function recalcProjetos(){ normalizaProjetos(); S.projetos.forEach(p=>{ p.status=crProj(p); p.avanco=progrProj(p).real; }); }
function syncPAA(p){ p.paaSync=Date.now(); S.paaSync=Date.now(); }
function haQuanto(ts){ const m=Math.round((Date.now()-ts)/60e3); return m<1?'agora':m<60?`há ${m} min`:m<1440?`há ${Math.round(m/60)} h`:`há ${Math.round(m/1440)} d`; }
const linkPAAProj = p => `${S.config.linkPAA.replace(/\/$/,'')}/?plano=${encodeURIComponent(S.config.planoPAA)}&projeto=${p.nr}`;
function cronChip(p){
  const c=cronProj(p); if(!c) return '<span class="cron ok" title="Todos os marcos concluídos">✓</span>';
  const t = `Marco atual: ${c.m.nome} (até ${dt(c.m.ate)})`;
  return c.d<0 ? `<span class="cron neg" title="${esc(t)}">${c.d}d</span>` : c.d>0 ? `<span class="cron pos" title="${esc(t)}">+${c.d}d</span>` : `<span class="cron zero" title="${esc(t)}">0d</span>`;
}
function classeMarco(m, fim){
  const L=S.config.paaLim; let c;
  if(m.feito) c='ok'; else { const a=atrasoMarco(m); c = a>L.vermelho?'late':a>=L.amarelo?'warn':a<0?'adi':'pend'; }
  return c+(fim?' fim':'');
}
function vProjetos(){
  const vv=pode('r_valores'); const ano=V.paaAno||HOJE.getFullYear(); V.paaAno=ano;
  let l = S.projetos.filter(p=>(V.projFiltro==='todos'||p.origem===V.projFiltro)).sort((a,b)=>a.nr-b.nr);
  const cont = k => k==='todos'?S.projetos.length:S.projetos.filter(p=>p.origem===k).length;
  const ativos=S.projetos.filter(p=>p.status!=='concluído');
  const mesHoje = HOJE.getFullYear()===ano ? HOJE.getMonth() : -1;
  const linha = p => {
    const pg=progrProj(p); const ab=p.marcos;
    const meses = MES3.map((_,mi)=>{
      const ini=`${ano}-${String(mi+1).padStart(2,'0')}-01`, fim=`${ano}-${String(mi+1).padStart(2,'0')}-31`;
      const dentro = p.inicio<=fim && p.fim>=ini;
      let h = ab.map((m,i)=>({m,i})).filter(x=>{const d=dataMarco(x.m);return d>=ini&&d<=fim;}).map(({m,i})=>`<span class="mk ${classeMarco(m,i===ab.length-1)}" title="${esc(m.nome)} · até ${dt(m.ate)}${m.est!==m.ate?' → '+dt(m.est):''}${m.feito?' · concluído '+dt(m.feitoEm):''}"><b>${i+1}</b></span>`).join('');
      if(mi===0){ const n=ab.filter(m=>dataMarco(m)<`${ano}-01-01`).length; if(n) h=`<span class="fora" title="${n} marco(s) antes de ${ano}">‹${n}</span>`+h; }
      if(mi===11){ const n=ab.filter(m=>dataMarco(m)>`${ano}-12-31`).length; if(n) h+=`<span class="fora" title="${n} marco(s) depois de ${ano}">${n}›</span>`; }
      return `<td class="mes ${dentro?'in':''} ${mi===mesHoje?'hoje':''}">${h}</td>`; }).join('');
    return `<tr class="click" onclick="abrirProj('${p.id}')">
      <td class="nr">${p.nr}</td><td><span class="farol" style="background:${PROJ_STATUS[p.status].cor}" title="CR: ${p.status}"></span></td><td class="num">${cronChip(p)}</td>
      <td class="pnome"><div class="one"><b>${esc(p.cliente)}</b> — ${esc(p.titulo)}</div><div class="tiny muted">${ORIGEM_PROJ[p.origem][0]} · ${p.marcos.filter(m=>m.feito).length}/${p.marcos.length} marcos</div></td>
      <td>${avM(liderDe(p),'sm')}</td><td><div class="row" style="gap:2px">${p.membros.filter(m=>m.m!==liderDe(p)).map(m=>avM(m.m,'sm')).join('')}</div></td>
      ${vv?`<td class="num small">${brlK(p.valor)}</td>`:''}
      <td class="pr"><div class="tiny muted">${pg.prog}%</div><div class="bar"><i style="width:${pg.prog}%;background:var(--ink3)"></i></div><div class="tiny" style="margin-top:3px"><b>${pg.real}%</b></div><div class="bar"><i style="width:${pg.real}%;background:${PROJ_STATUS[p.status].cor}"></i></div></td>
      ${(n=>`<td class="num"><b style="color:${corNps(n.score)}" title="${n.n} respostas">${n.score===null?'—':n.score}</b></td>`)(npsDoProj(p))}
      ${meses}</tr>`; };
  return `
  <div class="card pad paasync" style="margin-bottom:14px">
    <div class="row wrap"><span class="tag t-brass">PAA Quattrus</span><div class="grow small">Plano <b>${esc(S.config.planoPAA)}</b> · ${S.projetos.length} projetos · ${S.projetos.reduce((s,p)=>s+p.marcos.length,0)} marcos · <span style="color:var(--green)">⟳ sincronizado ${haQuanto(S.paaSync)}</span></div>
      <button class="btn sm" onclick="sincronizarTudo()">⟳ Sincronizar agora</button><a class="btn pri sm" href="${esc(S.config.linkPAA)}" target="_blank" rel="noopener">Abrir no PAA Quattrus ${ICON.ext}</a></div>
    <div class="tiny muted" style="margin-top:6px">Os marcos são extraídos da proposta ou cadastrados pelo <b>líder de cada projeto</b>. Toda alteração segue para o PAA Quattrus, e o PAA Quattrus devolve a data e a conclusão.</div></div>
  <div class="sechead"><div class="chips">${[['todos','Todos'],...Object.entries(ORIGEM_PROJ).map(([k,v])=>[k,v[0]])].map(([k,t])=>`<button class="chip ${V.projFiltro===k?'on':''}" onclick="V.projFiltro='${k}';render()">${t}<span class="n">${cont(k)}</span></button>`).join('')}</div>
    <span class="grow"></span><div class="chips">${[ano-1,ano,ano+1].map(a=>`<button class="chip ${a===ano?'on':''}" onclick="V.paaAno=${a};render()">${a}</button>`).join('')}</div></div>
  <div class="legend" style="margin-bottom:10px"><span><i style="background:var(--green);border-radius:50%"></i>CR em dia</span><span><i style="background:var(--yellow);border-radius:50%"></i>atenção (${S.config.paaLim.amarelo}–${S.config.paaLim.vermelho} d)</span><span><i style="background:var(--red);border-radius:50%"></i>atrasado (&gt; ${S.config.paaLim.vermelho} d)</span>
    <span class="muted">·</span><span><span class="mk ok"><b>1</b></span> concluído</span><span><span class="mk pend"><b>2</b></span> a vencer</span><span><span class="mk warn"><b>3</b></span> em atraso</span><span><span class="mk late"><b>4</b></span> atraso crítico</span><span><span class="mk pend fim"><b>5</b></span> marco final</span></div>
  ${vv?'':`<div class="note small" style="margin-bottom:12px">Você acompanha o andamento dos projetos. Valor, prazo e objetivo são visíveis só para associados.</div>`}
  <div class="card tblwrap"><table class="tb paa"><thead><tr><th>Nr</th><th title="Status do cronograma">CR</th><th class="num" title="Desvio do marco atual, em dias">CRON</th><th>Projeto</th><th title="Líder">L</th><th>Equipe</th>${vv?'<th class="num">R$</th>':''}<th title="Programado × realizado">Progr. / Real</th><th class="num" title="NPS do contratante (etapas concluídas)">NPS</th>${MES3.map((m,i)=>`<th class="mes ${i===mesHoje?'hoje':''}">${m}</th>`).join('')}</tr></thead>
  <tbody>${l.map(linha).join('')||`<tr><td colspan="20" class="empty">Nenhum projeto.</td></tr>`}</tbody></table></div>
  <div class="grid4" style="margin-top:14px">${['em dia','atenção','atrasado','concluído'].map(s=>`<div class="card kpi"><div class="l"><span class="farol" style="background:${PROJ_STATUS[s].cor};margin-right:6px"></span>${s}</div><div class="v">${S.projetos.filter(p=>p.status===s).length}</div>${vv&&s!=='concluído'?`<div class="d">${brlK(S.projetos.filter(p=>p.status===s).reduce((a,p)=>a+p.valor,0))}</div>`:''}</div>`).join('')}</div>`;
}
function sincronizarTudo(){ S.projetos.forEach(syncPAA); save(); render(); toast(`<div>⟳</div><div><b>PAA Quattrus sincronizado</b><br>${S.projetos.length} projetos e ${S.projetos.reduce((s,p)=>s+p.marcos.length,0)} marcos no plano "${esc(S.config.planoPAA)}".</div>`); }

/* ----- gaveta do projeto ----- */
function celulaAte(m){
  const a=atrasoMarco(m); const chip = a ? `<span class="dchip ${a>0?'mais':'menos'}">${a>0?'+':''}${a}d</span>` : '';
  if(m.feito) return `<span style="color:var(--green);font-weight:600">${dt(m.feitoEm)}</span> ${chip}<div class="tiny muted">concluído</div>`;
  if(m.est!==m.ate) return `<b>${dt(m.est)}</b> ${chip}<div class="tiny muted"><s>${dt(m.ate)}</s> · revisada</div>`;
  if(m.ate<HOJE_ISO) return `<b style="color:var(--red)">${dt(m.ate)}</b> ${chip}<div class="tiny" style="color:var(--red)">vencido</div>`;
  return `${dt(m.ate)}`;
}
function abrirProj(id){
  recalcProjetos();
  const p=S.projetos.find(x=>x.id===id); const vv=pode('r_valores'); const ed=podeEditarProj(p); const pg=progrProj(p); const lid=liderDe(p);
  const eqp = p.membros.map(m=>m.m);
  const marcos = p.marcos.map((m,i)=>{
    const fim=i===p.marcos.length-1;
    if(!ed) return `<tr><td><span class="mk ${classeMarco(m,fim)}"><b>${i+1}</b></span></td><td>${esc(m.nome)}${m.origem==='extraido'?' <span class="tag t-gray" title="Extraído da proposta">✦</span>':''}</td><td>${avM(m.resp,'sm')} <span class="small">${esc(membro(m.resp).empresa)}</span></td><td class="small">${celulaAte(m)}</td><td>${m.feito?'<span style="color:var(--green)">✓</span>':podeConcluirMarco(p,m)?`<button class="btn sm" onclick="concluirMarcoModal('${p.id}','${m.id}')">Concluir etapa</button>`:''}</td><td class="tiny muted">v${m.ver}</td></tr>${linhaRelato(p,m,5)}`;
    return `<tr><td><span class="mk ${classeMarco(m,fim)}"><b>${i+1}</b></span></td>
      <td><input class="inp cmp" value="${esc(m.nome)}" onchange="edMarco('${p.id}','${m.id}','nome',this.value)">${m.origem==='extraido'?'<div class="tiny muted">✦ extraído da proposta</div>':''}</td>
      <td><select class="inp cmp" onchange="edMarco('${p.id}','${m.id}','resp',this.value)">${eqp.map(x=>`<option value="${x}" ${x===m.resp?'selected':''}>${esc(membro(x).empresa)}</option>`).join('')}</select></td>
      <td>${m.ver===1&&!m.feito?`<input class="inp cmp" type="date" value="${m.ate}" onchange="edMarco('${p.id}','${m.id}','ate',this.value)" title="Data original — fixa depois da primeira revisão">`:`<span class="small">${dt(m.ate)}</span>`}</td>
      <td>${m.feito?celulaAte(m):`<input class="inp cmp" type="date" value="${m.est}" onchange="edMarco('${p.id}','${m.id}','est',this.value)" title="Data prevista — mudar soma uma versão">${m.est!==m.ate?`<div>${`<span class="dchip ${atrasoMarco(m)>0?'mais':'menos'}">${atrasoMarco(m)>0?'+':''}${atrasoMarco(m)}d</span>`}</div>`:m.ate<HOJE_ISO?'<div class="tiny" style="color:var(--red)">vencido</div>':''}`}</td>
      <td><input type="checkbox" ${m.feito?'checked':''} onchange="this.checked?concluirMarcoModal('${p.id}','${m.id}'):edMarco('${p.id}','${m.id}','feito',false)" title="${m.feito?'Reabrir':'Concluir etapa (status + NPS)'}" style="width:16px;height:16px;accent-color:var(--green)"></td>
      <td class="tiny muted">v${m.ver}</td><td><button class="btn ghost sm" onclick="delMarco('${p.id}','${m.id}')" title="Excluir marco">×</button></td></tr>${linhaRelato(p,m,7)}`; }).join('');
  document.getElementById('layer').innerHTML = `<div class="ovl" style="padding:0" onclick="if(event.target===this)fecharModal()"><div class="drawer" style="width:min(1060px,100%)">
    <div class="dh"><span class="nrbox">${p.nr}</span><div class="grow"><div class="h2">${esc(p.cliente)}</div><div class="small muted">${esc(p.titulo)}</div></div>
      ${(n=>`<span class="pill" style="background:color-mix(in srgb,${corNps(n.score)} 16%,transparent);color:${corNps(n.score)}" title="${n.n} respostas do contratante">NPS ${n.score===null?'—':n.score}</span>`)(npsDoProj(p))}<span class="pill ${PROJ_STATUS[p.status].cls}">CR: ${p.status}</span>${cronChip(p)}<button class="x" onclick="fecharModal()">×</button></div>
    <div class="db">
      <div class="row wrap" style="margin-bottom:12px"><span class="tag ${ORIGEM_PROJ[p.origem][1]}">${ORIGEM_PROJ[p.origem][0]}</span>${p.indicadoPor?`<span class="small muted">indicado por ${esc(membro(p.indicadoPor).empresa)}</span>`:''}
        <span class="small">${avM(lid,'sm')} <b>Líder:</b> ${esc(membro(lid).empresa)}</span>${p.contato?.nome?`<span class="small muted">· <b>Contratante:</b> ${esc(p.contato.nome)}, ${esc(p.contato.cargo)}</span>`:''}
        <span class="grow"></span><span class="tiny" style="color:var(--green)">⟳ PAA sincronizado ${haQuanto(p.paaSync)}</span><a class="btn sm" href="${esc(linkPAAProj(p))}" target="_blank" rel="noopener">Ver no PAA Quattrus ${ICON.ext}</a></div>
      ${vv?`<div class="grid4" style="margin-bottom:14px"><div class="card kpi"><div class="l">Valor negociado</div><div class="v" style="font-size:19px">${brl(p.valor)}</div></div><div class="card kpi"><div class="l">Prazo</div><div class="v" style="font-size:14px">${dt(p.inicio)} → ${dt(p.fim)}</div></div>
        <div class="card kpi" style="grid-column:span 2"><div class="l">Objetivo</div><div class="small" style="margin-top:4px">${esc(p.objetivo)}</div></div></div>`:''}
      <div class="grid2" style="gap:12px;margin-bottom:16px"><div><div class="row small"><span class="muted" style="width:90px">Programado</span><div class="bar grow"><i style="width:${pg.prog}%;background:var(--ink3)"></i></div><b>${pg.prog}%</b></div></div>
        <div><div class="row small"><span class="muted" style="width:90px">Realizado</span><div class="bar grow"><i style="width:${pg.real}%;background:${PROJ_STATUS[p.status].cor}"></i></div><b>${pg.real}%</b></div></div></div>
      <div class="sechead"><div class="h2">Marcos (${p.marcos.length})</div>${ed?`<button class="btn sm" onclick="extrairMarcos('${p.id}')">✦ Extrair da proposta</button><button class="btn pri sm" onclick="addMarco('${p.id}')">${ICON.plus} Marco</button>`:''}</div>
      ${ed?`<div class="note teal small" style="margin-bottom:10px">${nivel()==='admin'?'Como Admin, você edita no lugar do líder.':'Você é o líder deste projeto.'} A data original fica fixa depois da primeira revisão. Mudar a data prevista soma uma versão (v). Concluir ou replanejar um marco vira notícia e segue para o PAA Quattrus.</div>`
        :`<div class="note small" style="margin-bottom:10px">Quem cadastra e atualiza os marcos é o líder do projeto: <b>${esc(membro(lid).empresa)}</b>. Quem executa a etapa a conclui e posta o status.</div>`}
      <div class="tiny muted" style="margin:-4px 0 10px">Ao concluir cada etapa: a empresa que executou posta o <b>status</b> (entregáveis, resultados, positivos, pontos de atenção) e o contratante recebe uma <b>pesquisa NPS</b>.</div>
      <div class="tblwrap"><table class="tb mktb"><thead><tr><th></th><th>Marco</th><th>Resp.</th>${ed?'<th>Até (original)</th><th>Prevista</th>':'<th>Até</th>'}<th title="Concluído">✓</th><th>v</th>${ed?'<th></th>':''}</tr></thead><tbody>${marcos||`<tr><td colspan="8" class="empty">Nenhum marco ainda.${ed?' Extraia da proposta ou cadastre.':''}</td></tr>`}</tbody></table></div>
      ${blocoReportes(p)}
      <hr class="sep"><div class="h2" style="margin-bottom:8px">Atualizações</div>
      ${ed||eqp.includes(meuMembro())?`<div class="row" style="margin-bottom:10px"><input class="inp" id="pu_t" placeholder="O que avançou? (vira notícia)"><button class="btn pri sm" onclick="addUpdate('${p.id}')">Publicar</button></div>`:''}
      <div class="timeline">${[...p.updates].reverse().map((u,i)=>`<div class="tl ${i===0?'cur':'done'}"><div class="d">${dt(u.data)} · ${esc(membro(u.quem).empresa)}</div><div class="small">${esc(u.txt)}</div></div>`).join('')||'<div class="muted small">Sem atualizações.</div>'}</div>
    </div></div></div>`;
}
function edMarco(pid, mid, campo, v){
  const p=S.projetos.find(x=>x.id===pid), m=p.marcos.find(x=>x.id===mid); if(!m) return;
  if(campo==='nome'||campo==='resp') m[campo]=v;
  else if(campo==='ate'){ if(!v) return; if(m.est===m.ate) m.est=v; m.ate=v; }
  else if(campo==='est'){ if(!v||v===m.est) return; m.est=v; m.ver++;
    publicar({tipo:'projeto', titulo:`${p.cliente}: marco "${m.nome}" replanejado para ${dt(v)}`, texto:`Data original ${dt(m.ate)} · versão ${m.ver} · ${p.titulo}.`, ref:{mod:'proj',id:p.id}, silencioso:true}); }
  else if(campo==='feito'){ m.feito=v; m.feitoEm=v?HOJE_ISO:null;
    if(v) publicar({tipo:'projeto', titulo:`${p.cliente}: marco concluído — ${m.nome}`, texto:`${p.titulo} · ${p.marcos.filter(x=>x.feito).length} de ${p.marcos.length} marcos.`, ref:{mod:'proj',id:p.id}, silencioso:true}); }
  syncPAA(p); save(); render(); abrirProj(pid);
  if(campo==='feito'||campo==='est') toast(`<div>⟳</div><div>Marco atualizado, <b>sincronizado com o PAA Quattrus</b> e publicado nas Novidades.</div>`);
}
function addMarco(pid){ const p=S.projetos.find(x=>x.id===pid); p.marcos.push({id:uid('mk'),nome:'Novo marco',resp:liderDe(p),ate:p.fim,est:p.fim,ver:1,feito:false,origem:'manual'}); syncPAA(p); save(); render(); abrirProj(pid); }
function delMarco(pid,mid){ const p=S.projetos.find(x=>x.id===pid); if(!confirm('Excluir este marco?')) return; p.marcos=p.marcos.filter(x=>x.id!==mid); syncPAA(p); save(); render(); abrirProj(pid); }
function addUpdate(id){ const t=val('pu_t'); if(!t)return; const p=S.projetos.find(x=>x.id===id); p.updates.push({data:HOJE_ISO,quem:meuMembro()||liderDe(p),txt:t}); save();
  publicar({tipo:'projeto', titulo:`${p.cliente} — ${p.titulo}`, texto:t, ref:{mod:'proj',id:p.id}}); render(); abrirProj(id); }

/* ----- extração de marcos a partir do texto da proposta ----- */
const MES_IDX = {jan:0,fev:1,mar:2,abr:3,mai:4,jun:5,jul:6,ago:7,set:8,out:9,nov:10,dez:11};
function extrairDeTexto(txt, p){
  const ultimoDia=(y,m)=>new Date(y,m+1,0).getDate();
  const out=[];
  txt.split(/\n|;/).map(s=>s.trim()).filter(s=>s.length>3).forEach(lin=>{
    let d=null, resto=lin, mt;
    if((mt=lin.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))){ const y=mt[3].length===2?2000+ +mt[3]:+mt[3]; d=iso(new Date(y,+mt[2]-1,+mt[1])); resto=lin.replace(mt[0],''); }
    else if((mt=lin.match(/(\d{1,2})\/(\d{1,2})(?!\d)/))){ const y=+p.inicio.slice(0,4); let c=iso(new Date(y,+mt[2]-1,+mt[1])); if(c<p.inicio) c=iso(new Date(y+1,+mt[2]-1,+mt[1])); d=c; resto=lin.replace(mt[0],''); }
    else if((mt=lin.match(/\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?\s*(?:\/|de)?\s*(\d{2,4})?/i))){ const mi=MES_IDX[mt[1].toLowerCase()]; let y=mt[2]? (mt[2].length===2?2000+ +mt[2]:+mt[2]) : +p.inicio.slice(0,4); if(!mt[2] && `${y}-${String(mi+1).padStart(2,'0')}-28`<p.inicio) y++; d=iso(new Date(y,mi,ultimoDia(y,mi))); resto=lin.replace(mt[0],''); }
    else if((mt=lin.match(/\b(m[eê]s|semana)\s*(\d{1,2})/i))){ const n=+mt[2]; d = /sem/i.test(mt[1]) ? addDias(p.inicio, n*7) : (()=>{const x=new Date(p.inicio+'T12:00:00'); x.setMonth(x.getMonth()+n); x.setDate(0); return iso(x);})(); resto=lin.replace(mt[0],''); }
    const nome = resto.replace(/^[\s\-–•*·\d.)]+/,'').replace(/\s*[-–:|—]\s*$/,'').replace(/^\s*[-–:|—]\s*/,'').replace(/\(\s*\)/g,'').replace(/\s{2,}/g,' ').trim();
    if(nome.length<3) return;
    out.push({nome:nome[0].toUpperCase()+nome.slice(1), data:d, ok:true});
  });
  return out;
}
function extrairMarcos(pid){
  const p=S.projetos.find(x=>x.id===pid);
  const exemplo = `Cronograma da proposta\n1. Kick-off com a diretoria – ${dt(addDias(p.inicio,3))}\n2. Diagnóstico concluído e apresentado – mês 1\n3. Modelo validado com a controladoria – ${MES3[(+p.inicio.slice(5,7)+1)%12]}/${p.inicio.slice(2,4)}\n4. Treinamento das equipes: semana 10\n5. Entrega final e encerramento – ${dt(p.fim)}`;
  modal('✦ Extrair marcos da proposta — '+esc(p.cliente), `
    <div class="note teal small" style="margin-bottom:10px">Cole o cronograma da proposta ou do contrato. O app encontra as entregas e as datas: <b>dd/mm/aaaa</b>, <b>dd/mm</b>, <b>mês/ano</b> ("out/26", "outubro de 2026") ou <b>relativas ao início</b> ("mês 2", "semana 6"). Você confere antes de lançar. Na versão real, a leitura do PDF da proposta fica por conta da IA.</div>
    <textarea class="inp" id="ex_t" rows="7" placeholder="Cole aqui o cronograma…"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn sm" onclick="document.getElementById('ex_t').value=${esc(JSON.stringify(exemplo))}">Usar um exemplo</button><span class="grow"></span><button class="btn pri sm" onclick="previaExtracao('${pid}')">✦ Extrair</button></div>
    <div id="ex_prev" style="margin-top:14px"></div>`,
    `<button class="btn" onclick="abrirProj('${pid}')">Voltar ao projeto</button><button class="btn pri" id="ex_ok" disabled onclick="lancarExtraidos('${pid}')">Lançar marcos</button>`,'wide');
}
function previaExtracao(pid){
  const p=S.projetos.find(x=>x.id===pid); V.extraidos = extrairDeTexto(val('ex_t'), p);
  const l=V.extraidos;
  document.getElementById('ex_prev').innerHTML = l.length ? `<div class="h3" style="margin-bottom:6px">${l.length} marcos encontrados</div><table class="tb"><thead><tr><th></th><th>Marco</th><th>Data</th></tr></thead><tbody>${l.map((x,i)=>`<tr><td><input type="checkbox" checked onchange="V.extraidos[${i}].ok=this.checked" style="accent-color:var(--teal)"></td>
    <td><input class="inp cmp" value="${esc(x.nome)}" onchange="V.extraidos[${i}].nome=this.value"></td><td><input class="inp cmp" type="date" value="${x.data||''}" onchange="V.extraidos[${i}].data=this.value">${x.data?'':'<div class="tiny" style="color:var(--amber)">sem data no texto — defina</div>'}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nenhuma entrega encontrada no texto.</div>';
  document.getElementById('ex_ok').disabled = !l.length;
}
function lancarExtraidos(pid){
  const p=S.projetos.find(x=>x.id===pid); const l=(V.extraidos||[]).filter(x=>x.ok);
  if(l.some(x=>!x.data)){ toast('Defina a data dos marcos sem data.'); return; }
  l.forEach(x=>p.marcos.push({id:uid('mk'),nome:x.nome,resp:liderDe(p),ate:x.data,est:x.data,ver:1,feito:false,origem:'extraido'}));
  syncPAA(p); save(); render(); abrirProj(pid); toast(`<div>✦</div><div><b>${l.length} marcos lançados</b> e sincronizados com o PAA Quattrus.</div>`);
}
