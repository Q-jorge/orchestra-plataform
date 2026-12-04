
/* =====================================================================
   H — CAMPANHAS: visualização alternativa em formato PAA (linha do tempo
   com eventos de fluxo) + peças postadas com link direto.
   V.campVista = 'detalhe' | 'paa'
   ===================================================================== */
const CANAIS = {
  'LinkedIn':{cor:'#0A66C2', sig:'in'}, 'E-mail':{cor:'#6E6592', sig:'@'}, 'Site':{cor:'#1F7A80', sig:'www'}, 'Instagram':{cor:'#C13584', sig:'ig'},
  'WhatsApp':{cor:'#1E8E4E', sig:'wa'}, 'YouTube':{cor:'#C4302B', sig:'yt'}, 'Evento':{cor:'#B8661A', sig:'ev'},
};
const METRICA_NOME = {alcance:'alcance', cliques:'cliques', enviados:'enviados', aberturas:'aberturas', visitas:'visitas', inscricoes:'inscrições', downloads:'downloads', respostas:'respostas', visualizacoes:'visualizações'};
function normalizaPecas(){ if(!S.pecas) S.pecas=seedPecas(); }
function vCampanhas(){
  normalizaPecas(); const vista=V.campVista||'detalhe';
  return `<div class="agbar"><div class="segctl">${[['detalhe','Campanha a campanha'],['paa','Mapa PAA']].map(([k,t])=>`<button class="${vista===k?'on':''}" onclick="V.campVista='${k}';render()">${t}</button>`).join('')}</div>
    <span class="grow"></span><button class="btn sm" onclick="novaPeca()">${ICON.plus} Peça postada</button><button class="btn pri sm" onclick="novaCamp()">${ICON.plus} Campanha</button></div>`
    + (vista==='paa' ? vCampPAA() : vCampDetalhe());
}
/* status da campanha como no PAA: itens de produção em aberto contra hoje */
function atrasoItem(p){ return p.feito ? 0 : diasEntre(p.prazo, HOJE_ISO); }
function crCamp(c){
  if(c.status==='concluída') return 'concluído';
  const ab=c.producao.filter(p=>!p.feito); if(!ab.length) return 'em dia';
  const L=S.config.paaLim||{amarelo:1,vermelho:15}; const pior=Math.max(0,...ab.map(atrasoItem));
  return pior>L.vermelho?'atrasado':pior>=L.amarelo?'atenção':'em dia';
}
function vCampPAA(){
  const ano = V.campAno || HOJE.getFullYear(); V.campAno=ano;
  const mesHoje = HOJE.getFullYear()===ano ? HOJE.getMonth() : -1;
  const l=[...S.campanhas].sort((a,b)=>a.inicio.localeCompare(b.inicio));
  const L=S.config.paaLim||{amarelo:1,vermelho:15};
  const linha = (c,nr) => {
    const cr=crCamp(c); const t=c.producao.length||1;
    const prog=Math.round(c.producao.filter(p=>p.prazo<=HOJE_ISO).length/t*100), real=Math.round(c.producao.filter(p=>p.feito).length/t*100);
    const prox=c.producao.filter(p=>!p.feito).sort((a,b)=>a.prazo.localeCompare(b.prazo))[0];
    const cron = !prox ? '<span class="cron ok">✓</span>' : (d=>d>0?`<span class="cron neg" title="${esc(prox.item)}">-${d}d</span>`:`<span class="cron zero" title="${esc(prox.item)}">0d</span>`)(atrasoItem(prox));
    const pecas=S.pecas.filter(p=>p.camp===c.id); const evs=S.eventos.filter(v=>v.campanha===c.id);
    const meses = MES3.map((_,mi)=>{
      const mm=String(mi+1).padStart(2,'0'), ini=`${ano}-${mm}-01`, fim=`${ano}-${mm}-31`; const noMes=d=>d>=ini&&d<=fim;
      const dentro = c.inicio<=fim && c.fim>=ini;
      let h='';
      if(noMes(c.inicio)) h+=`<span class="fx ini" title="Início · ${dt(c.inicio)}">▶</span>`;
      c.producao.forEach((p,i)=>{ if(noMes(p.prazo)){ const a=atrasoItem(p); const cls=p.feito?'ok':a>L.vermelho?'late':a>=L.amarelo?'warn':'pend';
        h+=`<span class="mk ${cls}" title="Produção ${i+1}: ${esc(p.item)} · até ${dt(p.prazo)}${p.feito?' · feito':''}"><b>${i+1}</b></span>`; } });
      pecas.filter(p=>noMes(p.data)).forEach(p=>{ h+=`<a class="fx peca" style="--cc:${CANAIS[p.canal]?.cor||'#888'}" href="${esc(p.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="${esc(p.canal)} · ${esc(p.formato)} · ${dt(p.data)}\n${esc(p.titulo)}">${CANAIS[p.canal]?.sig||'•'}</a>`; });
      evs.filter(v=>noMes(v.data)).forEach(v=>{ h+=`<span class="fx evt" title="Evento: ${esc(v.nome)} · ${dt(v.data)}">◆</span>`; });
      if(noMes(c.fim)) h+=`<span class="fx fim" title="Fim · ${dt(c.fim)}">■</span>`;
      if(mi===0 && c.inicio<`${ano}-01-01` && c.fim>=`${ano}-01-01`) h=`<span class="fora">‹</span>`+h;
      if(mi===11 && c.fim>`${ano}-12-31` && c.inicio<=`${ano}-12-31`) h+=`<span class="fora">›</span>`;
      return `<td class="mes ${dentro?'in':''} ${mi===mesHoje?'hoje':''}">${h}</td>`; }).join('');
    const pr=c.metas.reunioes?Math.round(c.real.reunioes/c.metas.reunioes*100):0;
    return `<tr class="click" onclick="V.campSel='${c.id}';V.campVista='detalhe';render()">
      <td class="nr">${nr}</td><td><span class="farol" style="background:${PROJ_STATUS[cr].cor}" title="CR: ${cr}"></span></td><td class="num">${cron}</td>
      <td class="pnome"><div class="one"><b>${esc(c.nome)}</b></div><div class="tiny muted">${c.status} · ${c.canais.map(esc).join(', ')}</div></td>
      <td>${avM(c.dono,'sm')}</td>
      <td class="pr"><div class="tiny muted">${prog}%</div><div class="bar"><i style="width:${prog}%;background:var(--ink3)"></i></div><div class="tiny" style="margin-top:3px"><b>${real}%</b></div><div class="bar"><i style="width:${real}%;background:${PROJ_STATUS[cr].cor}"></i></div></td>
      <td class="small" title="Reuniões: ${c.real.reunioes}/${c.metas.reunioes} · leads ${c.real.leads}/${c.metas.leads}"><b>${c.real.reunioes}</b>/${c.metas.reunioes} reun.<div class="bar" style="margin-top:3px"><i style="width:${Math.min(100,pr)}%;background:${pr>=100?'var(--green)':pr>=70?'var(--yellow)':'var(--red)'}"></i></div><div class="tiny muted">${pecas.length} peças</div></td>
      ${meses}</tr>`; };
  return `
  <div class="sechead"><div class="h2">Mapa das campanhas</div><span class="small muted">${l.length} campanhas · ${S.pecas.length} peças postadas</span><span class="grow"></span>
    <div class="chips">${[ano-1,ano,ano+1].map(a=>`<button class="chip ${a===ano?'on':''}" onclick="V.campAno=${a};render()">${a}</button>`).join('')}</div></div>
  <div class="legend" style="margin-bottom:10px"><span><span class="fx ini">▶</span> início</span><span><span class="mk pend"><b>1</b></span> item de produção</span><span><span class="mk ok"><b>2</b></span> feito</span><span><span class="mk warn"><b>3</b></span> atrasado</span>
    <span>${Object.entries(CANAIS).map(([k,v])=>`<span class="fx peca" style="--cc:${v.cor}" title="${k}">${v.sig}</span>`).join('')} peça postada (por canal)</span><span><span class="fx evt">◆</span> evento</span><span><span class="fx fim">■</span> fim</span></div>
  <div class="card tblwrap"><table class="tb paa campmap"><thead><tr><th>Nr</th><th>CR</th><th class="num">CRON</th><th>Campanha</th><th title="Responsável">L</th><th title="Produção: programado × realizado">Produção</th><th>Resultado</th>${MES3.map((m,i)=>`<th class="mes ${i===mesHoje?'hoje':''}">${m}</th>`).join('')}</tr></thead>
  <tbody>${l.map((c,i)=>linha(c,i+1)).join('')}</tbody></table></div>
  <div class="tiny muted" style="margin-top:6px">Clique numa campanha para abrir o detalhe. Clique no ícone da peça para abrir o local onde ela foi postada.</div>
  ${blocoPecas(null)}`;
}
/* ----- peças postadas ----- */
function blocoPecas(campId){
  const fc = campId || V.pecaCamp || 'todas', fk = V.pecaCanal || 'todos';
  const l = S.pecas.filter(p=>(fc==='todas'||p.camp===fc) && (fk==='todos'||p.canal===fk)).sort((a,b)=>b.data.localeCompare(a.data));
  const base = S.pecas.filter(p=>fc==='todas'||p.camp===fc);
  const canais=[...new Set(base.map(p=>p.canal))];
  const camp=id=>S.campanhas.find(c=>c.id===id);
  return `<div class="pecas" style="margin-top:${campId?0:22}px">
    <div class="sechead"><div class="h2">Peças postadas${campId?'':' — todas as campanhas'}</div><span class="small muted">${l.length} peça${l.length===1?'':'s'}</span><span class="grow"></span>
      ${campId?`<button class="btn sm" onclick="novaPeca('${campId}')">${ICON.plus} Peça</button>`:`<select class="inp" style="width:auto" onchange="V.pecaCamp=this.value;render()"><option value="todas">Todas as campanhas</option>${S.campanhas.map(c=>`<option value="${c.id}" ${fc===c.id?'selected':''}>${esc(c.nome)}</option>`).join('')}</select>`}</div>
    <div class="chips" style="margin-bottom:12px"><button class="chip ${fk==='todos'?'on':''}" onclick="V.pecaCanal='todos';render()">Todos os canais<span class="n">${base.length}</span></button>${canais.map(k=>`<button class="chip ${fk===k?'on':''}" onclick="V.pecaCanal='${k}';render()">${k}<span class="n">${base.filter(p=>p.canal===k).length}</span></button>`).join('')}</div>
    <div class="gcanvas"><div class="bgrid three">${l.map(p=>{ const cc=CANAIS[p.canal]||{cor:'#888',sig:'•'};
      return `<article class="bx pecabx" style="--hc:${cc.cor}">
        <header class="bxh"><div class="bxk"><span class="sig">${cc.sig}</span><span>${esc(p.canal)} · ${esc(p.formato)}</span><span class="grow"></span><span>${dtc(p.data)}</span></div><h3 class="serif">${esc(p.titulo)}</h3></header>
        <div class="bxb">${campId?'':`<div class="tiny muted" style="margin-bottom:4px">Campanha: <b>${esc(camp(p.camp)?.nome||'—')}</b></div>`}
          <div class="small" style="color:var(--ink2)">${esc(p.texto)}</div>
          <div class="row wrap" style="gap:6px;margin-top:8px">${Object.entries(p.met||{}).map(([k,v])=>`<span class="pill t-gray">${Number(v).toLocaleString('pt-BR')} ${METRICA_NOME[k]||k}</span>`).join('')}</div>
          <div class="row" style="margin-top:auto;padding-top:12px">${avM(p.autor,'sm')}<span class="tiny muted grow">${esc(membro(p.autor).empresa)}</span>
            <a class="btn pri sm" href="${esc(p.link)}" target="_blank" rel="noopener" title="${esc(p.link)}">Abrir no ${esc(p.canal==='Site'?'site':p.canal)} ${ICON.ext}</a></div>
          <div class="tiny muted linkurl" title="${esc(p.link)}">${esc(p.link.replace(/^https?:\/\//,''))}</div></div></article>`; }).join('') || '<div class="bx"><div class="empty">Nenhuma peça neste filtro.</div></div>'}</div></div>
    <div class="tiny muted" style="margin-top:6px">Links de exemplo no protótipo. Na versão real, cada peça aponta para a publicação de verdade.</div></div>`;
}
function novaPeca(campId){
  modal('Registrar peça postada', `<div class="fgrid">
    <div class="full"><label class="fl">Campanha</label><select class="inp" id="pc_c">${S.campanhas.map(c=>`<option value="${c.id}" ${c.id===(campId||V.campSel)?'selected':''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="full"><label class="fl">Título da peça</label><input class="inp" id="pc_t"></div>
    <div><label class="fl">Canal</label><select class="inp" id="pc_k">${Object.keys(CANAIS).map(k=>`<option>${k}</option>`).join('')}</select></div>
    <div><label class="fl">Formato</label><input class="inp" id="pc_f" placeholder="Post, artigo, e-mail, vídeo…" value="Post"></div>
    <div><label class="fl">Data da postagem</label><input class="inp" type="date" id="pc_d" value="${HOJE_ISO}"></div>
    <div><label class="fl">Link onde está postada</label><input class="inp" id="pc_l" placeholder="https://"></div>
    <div class="full"><label class="fl">Descrição curta</label><input class="inp" id="pc_x"></div>
    <div class="full note teal small">A peça entra na linha do tempo da campanha, no mapa PAA, e vira notícia na Em sintonia, a revista da Orchestra, com o link.</div></div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="salvarPeca()">Registrar</button>`,'wide');
}
function salvarPeca(){
  const t=val('pc_t'), l=val('pc_l'); if(!t){ toast('Informe o título da peça.'); return; }
  if(!/^https?:\/\/\S+\.\S+/.test(l)){ toast('Informe o link completo (começando com https://).'); return; }
  const p={id:uid('pc'),camp:val('pc_c'),data:val('pc_d')||HOJE_ISO,canal:val('pc_k'),formato:val('pc_f')||'Post',titulo:t,texto:val('pc_x'),link:l,autor:meuMembro()||'m1',met:{}};
  S.pecas.push(p); save(); const c=S.campanhas.find(x=>x.id===p.camp);
  publicar({tipo:'campanha', publico:'associados', titulo:`Nova peça no ${p.canal}: ${t}`, texto:`Campanha "${c.nome}". Veja onde foi postada: ${l}`, ref:{mod:'camp',id:c.id}});
  fecharModal(); render();
}
