
/* =====================================================================
   F — RESULTADOS
   ===================================================================== */
function barsV(dados, cor, fmt=(v)=>v){
  const W=520,H=210,pl=10,pr=10,pt=22,pb=30; const max=Math.max(1,...dados.map(d=>d.v));
  const bw=(W-pl-pr)/dados.length;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">
    <line x1="${pl}" x2="${W-pr}" y1="${H-pb}" y2="${H-pb}" stroke="var(--line2)"/>
    ${dados.map((d,i)=>{ const h=(H-pt-pb)*d.v/max; const x=pl+i*bw+bw*.18, w=bw*.64, y=H-pb-h;
      return `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(h,d.v?2:0)}" rx="4" fill="${cor}"><title>${esc(d.l)}: ${fmt(d.v)}</title></rect>
      ${d.v?`<text class="lbl" x="${x+w/2}" y="${y-6}" text-anchor="middle">${fmt(d.v)}</text>`:''}
      <text x="${x+w/2}" y="${H-pb+15}" text-anchor="middle">${esc(d.l)}</text>`; }).join('')}
  </svg></div>`;
}
function hbars(dados, fmt=v=>v){ const max=Math.max(1,...dados.map(d=>d.v)); return dados.map(d=>`<div class="hbar"><span class="small">${esc(d.l)}</span><div class="tr"><i style="width:${d.v/max*100}%;background:${d.cor}"></i></div><span class="small num"><b>${fmt(d.v)}</b>${d.x?` <span class="muted">${d.x}</span>`:''}</span></div>`).join(''); }
function indicadoresProcesso(){
  const mesAtual = HOJE_ISO.slice(0,7); const d30=addDias(HOJE_ISO,-30), d15=addDias(HOJE_ISO,-15);
  const opsAbertas = S.ops.filter(o=>!['Ganha','Perdida'].includes(o.status));
  const evol30 = opsAbertas.filter(o=>o.hist[o.hist.length-1].data>=d30).length;
  const tempos = S.ops.map(o=>{ const a=o.hist.find(h=>h.status==='Compartilhada'), b=o.hist.find(h=>h.status==='Em contato'); return a&&b? diasEntre(a.data,b.data):null; }).filter(x=>x!==null);
  const ganhas=S.ops.filter(o=>o.status==='Ganha').length, perd=S.ops.filter(o=>o.status==='Perdida').length;
  const assoc=membrosAtivos().filter(m=>m.nivel==='associado'); const compart=assoc.filter(m=>S.clientes.some(c=>c.membro===m.id&&c.situacao==='ativo')).length;
  const vis=S.encontros.filter(e=>e.tipo==='vi'&&e.realizado); const presMed = vis.length? vis.reduce((s,e)=>s+e.presenca.length,0)/vis.length/membrosAtivos().length*100 : 0;
  const av = vis.flatMap(e=>e.avaliacoes); const avMed = av.length? av.reduce((s,a)=>s+(a.encontro+a.processo)/2,0)/av.length : 0;
  const prospAbertas = S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa)); const mov15 = prospAbertas.filter(p=>p.hist[p.hist.length-1].data>=d15).length;
  const netAno = S.networking.filter(c=>c.data.startsWith(String(HOJE.getFullYear()))).length;
  const evs = S.eventos.filter(v=>v.etapaAtual<v.timeline.length); const evDia = evs.filter(v=>!v.timeline[v.etapaAtual] || v.timeline[v.etapaAtual].prazo>=HOJE_ISO).length;
  const pr = S.projetos.filter(p=>p.status!=='concluído'); const prDia = pr.filter(p=>p.status==='em dia').length;
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  return [
    {proc:'Novidades',     nome:'Novidades publicadas no mês',                 meta:8,  real:S.news.filter(n=>n.data.startsWith(mesAtual)).length, un:'', maior:true},
    {proc:'Oportunidades', nome:'Oportunidades levantadas no mês',             meta:4,  real:S.ops.filter(o=>o.data.startsWith(mesAtual)).length, un:'', maior:true},
    {proc:'Oportunidades', nome:'Abertas com evolução nos últimos 30 dias',    meta:80, real:pct(evol30,opsAbertas.length), un:'%', maior:true},
    {proc:'Oportunidades', nome:'Dias entre compartilhar e 1º contato',        meta:10, real:tempos.length?Math.round(tempos.reduce((a,b)=>a+b,0)/tempos.length):0, un:' d', maior:false},
    {proc:'Oportunidades', nome:'Conversão (ganhas ÷ encerradas)',             meta:40, real:pct(ganhas,ganhas+perd), un:'%', maior:true},
    {proc:'Banco de dados',nome:'Associados com carteira compartilhada',       meta:100,real:pct(compart,assoc.length), un:'%', maior:true},
    {proc:'Agenda',        nome:'Presença média nos encontros mensais',        meta:75, real:Math.round(presMed), un:'%', maior:true},
    {proc:'Agenda',        nome:'Avaliação média dos encontros (cartões)',     meta:4,  real:+avMed.toFixed(1), un:'', maior:true},
    {proc:'Prospecção',    nome:'Cartões movimentados nos últimos 15 dias',    meta:70, real:pct(mov15,prospAbertas.length), un:'%', maior:true},
    {proc:'Networking',    nome:'Contatos novos no ano',                       meta:40, real:netAno, un:'', maior:true},
    {proc:'Eventos',       nome:'Eventos com a timeline no prazo',             meta:100,real:pct(evDia,evs.length), un:'%', maior:true},
    {proc:'Projetos',      nome:'NPS dos contratantes (por etapa)',           meta:50, real:(npsCalc(S.nps||[]).score??0), un:'', maior:true},
    {proc:'Projetos',      nome:'Etapas concluídas com status postado',        meta:100,real:pct(S.projetos.flatMap(p=>p.marcos).filter(m=>m.feito&&m.relato).length, S.projetos.flatMap(p=>p.marcos).filter(m=>m.feito).length), un:'%', maior:true},
    {proc:'Projetos',      nome:'Projetos ativos em dia',                      meta:80, real:pct(prDia,pr.length), un:'%', maior:true},
  ].map(i=>{ const ok = i.maior? i.real>=i.meta : i.real<=i.meta; const perto = i.maior? i.real>=i.meta*.8 : i.real<=i.meta*1.2; i.farol = ok?'var(--green)':perto?'var(--yellow)':'var(--red)'; return i; });
}
function vResultadosOrq(){
  const aba=V.resAba||'geral';
  const tabs = `<div class="sechead"><div class="tabs" style="margin:0;border:0">${[['geral','Visão geral'],['f2','F2 · Resultados'],['f1','F1 · Indicadores dos processos']].map(([k,t])=>`<button class="${aba===k?'on':''}" onclick="V.resAba='${k}';render()">${t}</button>`).join('')}</div><span class="grow"></span><a class="btn" href="${esc(S.config.linkGestiona)}" target="_blank" rel="noopener">Gestiona da Orchestra ${ICON.ext}</a></div>`;
  if(aba==='geral') return tabs + vGeralOrq();
  if(aba==='f1'){
    const ind = indicadoresProcesso();
    return tabs + `<div class="card"><div class="tblwrap"><table class="tb"><thead><tr><th></th><th>Processo</th><th>Indicador</th><th class="num">Meta</th><th class="num">Realizado</th></tr></thead><tbody>
      ${ind.map(i=>`<tr><td style="width:28px"><span class="farol" style="background:${i.farol}"></span></td><td><span class="tag t-gray">${i.proc}</span></td><td>${i.nome}</td><td class="num muted">${i.maior?'≥':'≤'} ${i.meta}${i.un}</td><td class="num"><b>${i.real}${i.un}</b></td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="note teal small" style="margin-top:12px">Todos os números são calculados a partir do que acontece na própria plataforma. As metas ficam aqui como sugestão; no dia a dia, o acompanhamento oficial pode ir para o Gestiona da Orchestra.</div>`;
  }
  const ativos = S.projetos.filter(p=>p.status!=='concluído');
  const receita = ativos.reduce((s,p)=>s+p.valor,0);
  const ganhas = S.ops.filter(o=>o.status==='Ganha'), perd=S.ops.filter(o=>o.status==='Perdida');
  const faixas = [[0,50e3,'até 50 mil'],[50e3,100e3,'50–100 mil'],[100e3,150e3,'100–150 mil'],[150e3,200e3,'150–200 mil'],[200e3,1e12,'> 200 mil']];
  const histP = faixas.map(([a,b,l])=>({l, v:ativos.filter(p=>p.valor>=a&&p.valor<b).length}));
  const histO = faixas.map(([a,b,l])=>({l, v:S.ops.filter(o=>o.valor>=a&&o.valor<b).length}));
  const ano = String(HOJE.getFullYear()); const mAte = HOJE.getMonth();
  const porMes = MES3.slice(0,mAte+1).map((m,i)=>({l:m, v:S.ops.filter(o=>o.data.startsWith(ano+'-'+String(i+1).padStart(2,'0'))).length}));
  const stP = ['em dia','atenção','atrasado'].map(s=>({l:s[0].toUpperCase()+s.slice(1), v:ativos.filter(p=>p.status===s).length, cor:PROJ_STATUS[s].cor, x:brlK(ativos.filter(p=>p.status===s).reduce((a,p)=>a+p.valor,0))}));
  const stO = OP_ETAPAS.concat(['Perdida']).map(s=>({l:s, v:S.ops.filter(o=>o.status===s).length, cor:{'Ganha':'var(--green)','Perdida':'var(--red)'}[s]||'var(--plum)', x:brlK(S.ops.filter(o=>o.status===s).reduce((a,o)=>a+o.valor,0))}));
  return tabs + `
  <div class="grid4" style="margin-bottom:16px">
    <div class="card kpi"><div class="l">Receita dos projetos ativos</div><div class="v">${brlK(receita)}</div><div class="d">${ativos.length} projetos em curso</div></div>
    <div class="card kpi"><div class="l">Projetos ativos</div><div class="v">${ativos.length}</div><div class="d">${ativos.filter(p=>p.origem==='orchestra').length} negociados pela Orchestra</div></div>
    <div class="card kpi"><div class="l">Oportunidades levantadas</div><div class="v">${S.ops.length}</div><div class="d">${brlK(S.ops.reduce((s,o)=>s+o.valor,0))} em potencial</div></div>
    <div class="card kpi"><div class="l">Conversão</div><div class="v">${ganhas.length+perd.length?Math.round(ganhas.length/(ganhas.length+perd.length)*100):0}%</div><div class="d">${ganhas.length} ganhas · ${perd.length} perdidas · ${brlK(ganhas.reduce((s,o)=>s+o.valor,0))} ganhos</div></div>
  </div>
  <div class="grid2" style="margin-bottom:18px">
    <div class="card pad"><div class="h2">Status dos projetos em curso</div><div class="tiny muted" style="margin-bottom:10px">quantidade e valor por farol</div>${hbars(stP)}
      <hr class="sep">${ativos.sort((a,b)=>a.fim.localeCompare(b.fim)).map(p=>`<div class="row small" style="padding:4px 0;cursor:pointer" onclick="ir('projetos');abrirProj('${p.id}')"><span class="farol" style="background:${PROJ_STATUS[p.status].cor}"></span><span class="grow">${esc(p.cliente)} — ${esc(p.titulo)}</span><span class="muted">${p.avanco}%</span></div>`).join('')}</div>
    <div class="card pad"><div class="h2">Histograma dos projetos ativos</div><div class="tiny muted">quantidade de projetos por faixa de valor</div>${barsV(histP,'var(--teal)')}</div>
  </div>
  <div class="grid2">
    <div class="card pad"><div class="h2">Status da evolução das oportunidades</div><div class="tiny muted" style="margin-bottom:10px">onde está cada oportunidade levantada</div>${hbars(stO)}</div>
    <div class="card pad"><div class="h2">Histograma das oportunidades levantadas</div><div class="tiny muted">por mês de ${ano}</div>${barsV(porMes,'var(--plum)')}
      <div class="tiny muted" style="margin-top:6px">e por faixa de valor</div>${barsV(histO,'var(--brass)')}</div>
  </div>`;
}

/* =====================================================================
   G — PROSPECÇÃO (kanban)
   ===================================================================== */
function vProspeccao(soMinhas){
  const me=meuMembro(), adm=nivel()==='admin', total=pode('prospeccao')&&liberado('prospeccao');
  const vista = soMinhas || !total ? 'minhas' : (V.prospVista||'todas');
  const alvo = adm ? (V.prospMembro||'m1') : me;
  const lista = vista==='minhas' ? S.prosp.filter(p=>p.membros.includes(alvo)) : S.prosp;
  const vv = pode('r_valores'); const mexe = p => adm || ehAssociado() || p.membros.includes(me);
  const abertas = lista.filter(p=>!['fechada','perdida'].includes(p.etapa));
  const sw = total ? `<div class="segctl">${[['todas','Todas da Orchestra'],['minhas',adm?'Só de uma empresa':'Só as da minha empresa']].map(([k,t])=>`<button class="${vista===k?'on':''}" onclick="V.prospVista='${k}';render()">${t}${k==='minhas'?` <span class="muted">${S.prosp.filter(p=>p.membros.includes(alvo)).length}</span>`:''}</button>`).join('')}</div>
    ${adm&&vista==='minhas'?`<select class="inp" style="width:auto" onchange="V.prospMembro=this.value;render()">${membrosAtivos().map(m=>`<option value="${m.id}" ${alvo===m.id?'selected':''}>${esc(m.empresa)}</option>`).join('')}</select>`:''}` : '';
  const titulo = vista==='minhas' ? `Prospecções ${adm?'de '+esc(membro(alvo).empresa):'da '+esc(membro(me).empresa)}` : 'Funil de prospecção da Orchestra';
  return `<div class="sechead"><div class="h2">${titulo}</div><span class="small muted">${abertas.length} aberta${abertas.length===1?'':'s'}${vv?' · '+brlK(abertas.reduce((s,p)=>s+p.valor,0))+' em negociação':''}</span>
    <span class="grow"></span>${sw}<button class="btn pri sm" onclick="novaProsp()">${ICON.plus} Nova prospecção</button></div>
  <div class="note teal small" style="margin-bottom:14px">${vista==='minhas'?`Aqui aparecem só os cartões em que <b>${esc(membro(alvo).empresa)}</b> faz parte da frente. `:''}Arraste o cartão (ou use ◀ ▶). <b>Cada movimento vira notícia</b> para os associados, por e-mail e WhatsApp. O contato do cartão entra sozinho no Networking.</div>
  ${vista==='minhas'&&!lista.length?`<div class="card empty">Sua empresa ainda não está em nenhuma frente de prospecção.<br><br><button class="btn pri sm" onclick="novaProsp()">${ICON.plus} Abrir uma prospecção</button></div>`:
  `<div class="kanban">${PROSP_ETAPAS.map((et,ei)=>{ const l=lista.filter(p=>p.etapa===et.id);
    return `<div class="kcol" data-etapa="${et.id}"><div class="kh"><span class="farol" style="background:${et.cor}"></span>${et.nome}<span class="muted" style="margin-left:auto;font-weight:600">${l.length}</span></div>
      <div class="kb">${l.map(p=>`<div class="kcard ${vista==='todas'&&p.membros.includes(me)?'minha':''}" ${mexe(p)?'draggable="true"':''} data-id="${p.id}" onclick="abrirProsp('${p.id}')">
        <div class="kt">${esc(p.empresa)}</div><div class="tiny muted">${esc(p.frente)}</div>
        <div class="small" style="margin-top:5px">${esc(p.contato.nome)} <span class="muted">· ${esc(p.contato.cargo)}</span></div>
        ${linhaRelatoCard(p)}
        ${p.agenda&&p.agenda.data>=HOJE_ISO?`<div class="tiny" style="margin-top:4px;color:var(--teal)">◷ ${dtc(p.agenda.data)}${p.agenda.hora?' '+p.agenda.hora:''} · ${esc(p.agenda.oque)}</div>`:''}
        <div class="kf">${p.membros.map(m=>avM(m,'sm')).join('')}${vv?`<b class="small">${brlK(p.valor)}</b>`:''}<span class="tiny muted">${diasEntre(p.hist[p.hist.length-1].data,HOJE_ISO)}d</span>
          ${mexe(p)?`<span class="mv"><button onclick="event.stopPropagation();moverProsp('${p.id}',${ei-1})" ${ei===0?'disabled':''} aria-label="Voltar">◀</button><button onclick="event.stopPropagation();moverProsp('${p.id}',${ei+1})" ${ei===PROSP_ETAPAS.length-1?'disabled':''} aria-label="Avançar">▶</button></span>`:''}</div></div>`).join('')}</div></div>`; }).join('')}</div>`}`;
}
function vMinhasProsp(){ return vProspeccao(true); }
function normalizaProsp(){
  if(!S.acesso.minhasprosp) S.acesso.minhasprosp={associado:1,parceiro:1,indicado:1};
  S.migr=S.migr||{};
  if(!S.migr.prosp2){ S.migr.prosp2=true;
    if(!S.prosp.some(p=>p.id==='g9')){ const g=PROSP_G9(); g.hist=[{data:g.desde,etapa:g.etapa,quem:'u0'}]; g.agenda={data:'2026-10-01',hora:'15:00',oque:'Diagnóstico comercial com a diretoria'}; S.prosp.push(g);
      S.networking.push({id:uid('n'),...g.contato,empresa:g.empresa,origem:'prospeccao',ref:g.id,data:g.desde,dono:'m7',ultima:g.desde}); }
    const g3=S.prosp.find(p=>p.id==='g3'); if(g3 && !g3.membros.includes('m8')) g3.membros.push('m8');
  }
}
function ligarDnD(){
  document.querySelectorAll('.kcard').forEach(c=>c.addEventListener('dragstart',e=>{ e.dataTransfer.setData('text/plain',c.dataset.id); e.dataTransfer.effectAllowed='move'; }));
  document.querySelectorAll('.kcol').forEach(col=>{
    col.addEventListener('dragover',e=>{ e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave',()=>col.classList.remove('over'));
    col.addEventListener('drop',e=>{ e.preventDefault(); col.classList.remove('over'); const id=e.dataTransfer.getData('text/plain'); moverProsp(id, PROSP_ETAPAS.findIndex(x=>x.id===col.dataset.etapa)); });
  });
}
function moverProsp(id, idx){
  const p=S.prosp.find(x=>x.id===id); const et=PROSP_ETAPAS[idx]; if(!et||et.id===p.etapa) return;
  const de = PROSP_ETAPAS.find(x=>x.id===p.etapa).nome; p.etapa=et.id; p.hist.push({data:HOJE_ISO,etapa:et.id,quem:S.me}); save();
  publicar({tipo: et.id==='fechada'?'contrato':'prospeccao', publico:'associados', titulo: et.id==='fechada'?`${p.empresa}: prospecção fechada!`:et.id==='perdida'?`${p.empresa}: prospecção perdida`:`${p.empresa} avançou para ${et.nome}`,
    texto:`${de} → ${et.nome}. ${p.frente} · ${p.membros.map(m=>membro(m).empresa).join(' + ')} · contato: ${p.contato.nome} (${p.contato.cargo}).`, ref:{mod:'prosp',id:p.id}});
  render();
  if(et.id==='fechada') setTimeout(()=>toast(`<div>✓</div><div><b>Prospecção fechada.</b> Registre o contrato em <a href="#" style="color:#E8C27E" onclick="novoContrato(null,'${p.id}');return false">J · Contratos</a>.</div>`,7000),400);
}
function salvarCompromisso(id){ const p=S.prosp.find(x=>x.id===id); const d=val('pa_d'); p.agenda = d? {data:d,hora:val('pa_h'),oque:val('pa_o')||'Compromisso de prospecção'} : null; save(); toast(d?'Compromisso salvo na Agenda.':'Compromisso removido.'); abrirProsp(id); }
function novaProsp(){
  modal('Nova prospecção', `<div class="fgrid">
    <div><label class="fl">Empresa</label><input class="inp" id="np_e"></div><div><label class="fl">CNPJ</label><input class="inp" id="np_j" oninput="this.value=mascaraCnpj(this.value)"></div>
    <div><label class="fl">Frente / solução</label><input class="inp" id="np_f" placeholder="Ex.: Governança + sucessão"></div><div><label class="fl">Valor estimado (R$)</label><input class="inp" id="np_v" type="number" step="1000"></div>
    <div><label class="fl">Contato — nome</label><input class="inp" id="np_cn"></div><div><label class="fl">Cargo</label><input class="inp" id="np_cc"></div>
    <div><label class="fl">E-mail</label><input class="inp" id="np_cm"></div><div><label class="fl">Telefone</label><input class="inp" id="np_cf"></div>
    <div class="full"><label class="fl">Origem</label><input class="inp" id="np_o" placeholder="Evento, campanha, indicação…"></div>
    <div class="full"><label class="fl">Membros na frente</label><div class="grid3" style="gap:0 12px">${membrosAtivos().map(m=>`<label class="check" style="border:0;padding:3px 0"><input type="checkbox" class="np_m" value="${m.id}" ${m.id===meuMembro()?'checked':''}><span class="tx small">${esc(m.empresa)}</span></label>`).join('')}</div></div></div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="salvarProsp()">Criar cartão</button>`,'wide');
}
function salvarProsp(){ const e=val('np_e'); if(!e||!val('np_cn')){toast('Informe a empresa e o contato.');return;}
  const ms=[...document.querySelectorAll('.np_m:checked')].map(x=>x.value); if(!ehAssociado() && meuMembro() && !ms.includes(meuMembro())) ms.unshift(meuMembro()); if(!ms.length){toast('Escolha ao menos um membro.');return;}
  const p={id:uid('g'),empresa:e,cnpj:val('np_j'),contato:{nome:val('np_cn'),cargo:val('np_cc'),email:val('np_cm'),fone:val('np_cf')},etapa:'mapeada',valor:+val('np_v')||0,frente:val('np_f')||'—',membros:ms,desde:HOJE_ISO,origem:val('np_o'),hist:[{data:HOJE_ISO,etapa:'mapeada',quem:S.me}]};
  S.prosp.push(p); S.networking.push({id:uid('n'),...p.contato,empresa:e,origem:'prospeccao',ref:p.id,data:HOJE_ISO,dono:ms[0],ultima:HOJE_ISO}); save();
  publicar({tipo:'prospeccao', publico:'associados', titulo:`Nova prospecção: ${e}`, texto:`${p.frente} · ${ms.map(m=>membro(m).empresa).join(' + ')}. Contato ${p.contato.nome} adicionado ao Networking.`, ref:{mod:'prosp',id:p.id}});
  fecharModal(); render(); }

/* =====================================================================
   H — CAMPANHAS
   ===================================================================== */
function vCampDetalhe(){
  const c = S.campanhas.find(x=>x.id===V.campSel) || S.campanhas[0]; if(c) V.campSel=c.id;
  const lista = `<div class="card mlist"><div class="halfhead"><div class="h2">Campanhas</div><button class="btn pri sm" onclick="novaCamp()">${ICON.plus}</button></div>
    ${S.campanhas.map(k=>{ const pr=k.producao.filter(x=>x.feito).length/Math.max(1,k.producao.length);
      return `<div class="mi ${k.id===V.campSel?'on':''}" onclick="V.campSel='${k.id}';render()"><div class="row"><b class="small grow">${esc(k.nome)}</b><span class="pill ${k.status==='concluída'?'t-gray':k.status==='em curso'?'t-green':'t-amber'}">${k.status}</span></div>
      <div class="tiny muted" style="margin:3px 0 6px">${dtc(k.inicio)} – ${dtc(k.fim)} · ${esc(membro(k.dono).empresa)}</div><div class="bar"><i style="width:${pr*100}%"></i></div></div>`; }).join('')}</div>`;
  if(!c) return `<div class="md">${lista}<div class="card empty">Crie a primeira campanha.</div></div>`;
  const ed = ehAssociado();
  const met = [['alcance','Alcance'],['leads','Leads'],['reunioes','Reuniões'],['oportunidades','Oportunidades']];
  return `<div class="md">${lista}<div class="col" style="gap:16px">
    <div class="card pad"><div class="row wrap"><div class="grow"><div class="h2" style="font-size:17px">${esc(c.nome)}</div><div class="small muted">${dt(c.inicio)} a ${dt(c.fim)} · responsável ${esc(membro(c.dono).empresa)}</div></div>
      ${ed?`<select class="inp" style="width:auto" onchange="S.campanhas.find(x=>x.id==='${c.id}').status=this.value;save();render()">${['planejada','em curso','concluída'].map(s=>`<option ${c.status===s?'selected':''}>${s}</option>`).join('')}</select>`:''}</div></div>
    <div class="grid3" style="align-items:start">
      <div class="card pad"><div class="row" style="margin-bottom:10px"><span class="lt tag t-navy">1</span><div class="h3">Diretrizes</div></div>
        <div class="small col" style="gap:8px"><div><div class="tiny muted">Objetivo</div>${esc(c.objetivo)}</div><div><div class="tiny muted">Público</div>${esc(c.publico)}</div><div><div class="tiny muted">Mensagem central</div><i>${esc(c.mensagem)}</i></div>
        <div><div class="tiny muted">Canais</div><div class="chips" style="margin-top:3px">${c.canais.map(x=>`<span class="pill t-gray">${esc(x)}</span>`).join('')}</div></div></div></div>
      <div class="card pad"><div class="row" style="margin-bottom:6px"><span class="tag t-amber">2</span><div class="h3 grow">Produção</div><span class="tiny muted">${c.producao.filter(x=>x.feito).length}/${c.producao.length}</span></div>
        ${c.producao.map((p,i)=>`<label class="check ${p.feito?'done':''}"><input type="checkbox" ${p.feito?'checked':''} ${ed?'':'disabled'} onchange="S.campanhas.find(x=>x.id==='${c.id}').producao[${i}].feito=this.checked;save();render()"><span class="tx grow">${esc(p.item)}<div class="tiny muted">${esc(membro(p.resp).empresa)} · até ${dtc(p.prazo)}${!p.feito&&p.prazo<HOJE_ISO?' · <b style="color:var(--red)">atrasado</b>':''}</div></span></label>`).join('')}
        ${ed?`<div class="row" style="margin-top:8px"><input class="inp" id="cp_i" placeholder="Novo item de produção" style="padding:6px 8px"><button class="btn sm" onclick="addProd('${c.id}')">${ICON.plus}</button></div>`:''}</div>
      <div class="card pad"><div class="row" style="margin-bottom:10px"><span class="tag t-green">3</span><div class="h3">Resultados</div></div>
        ${met.map(([k,t])=>{ const p=c.metas[k]?c.real[k]/c.metas[k]:0; return `<div style="margin-bottom:10px"><div class="row small"><span class="grow">${t}</span>${ed?`<input class="inp" type="number" value="${c.real[k]}" style="width:80px;padding:3px 6px;text-align:right" onchange="S.campanhas.find(x=>x.id==='${c.id}').real.${k}=+this.value;save();render()">`:`<b>${c.real[k].toLocaleString('pt-BR')}</b>`}<span class="muted tiny">/ ${c.metas[k].toLocaleString('pt-BR')}</span></div>
          <div class="bar" style="margin-top:4px"><i style="width:${Math.min(100,p*100)}%;background:${p>=1?'var(--green)':p>=.7?'var(--yellow)':'var(--red)'}"></i></div></div>`; }).join('')}</div>
    </div>${blocoPecas(c.id)}</div></div>`;
}
function addProd(id){ const t=val('cp_i'); if(!t)return; S.campanhas.find(x=>x.id===id).producao.push({item:t,resp:meuMembro()||'m1',prazo:addDias(HOJE_ISO,14),feito:false}); save(); render(); }
function novaCamp(){
  modal('Nova campanha', `<div class="fgrid"><div class="full"><label class="fl">Nome</label><input class="inp" id="kc_n"></div>
    <div><label class="fl">Início</label><input class="inp" type="date" id="kc_i" value="${HOJE_ISO}"></div><div><label class="fl">Fim</label><input class="inp" type="date" id="kc_f" value="${addDias(HOJE_ISO,90)}"></div>
    <div class="full"><label class="fl">Objetivo</label><input class="inp" id="kc_o"></div><div class="full"><label class="fl">Público</label><input class="inp" id="kc_p"></div>
    <div class="full"><label class="fl">Mensagem central</label><input class="inp" id="kc_m"></div><div class="full"><label class="fl">Canais (vírgula)</label><input class="inp" id="kc_c" value="LinkedIn, E-mail"></div>
    <div><label class="fl">Meta de leads</label><input class="inp" type="number" id="kc_l" value="20"></div><div><label class="fl">Meta de reuniões</label><input class="inp" type="number" id="kc_r" value="5"></div></div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="salvarCamp()">Criar</button>`);
}
function salvarCamp(){ const n=val('kc_n'); if(!n){toast('Informe o nome.');return;}
  const k={id:uid('k'),nome:n,status:'planejada',inicio:val('kc_i'),fim:val('kc_f'),dono:meuMembro()||'m1',objetivo:val('kc_o'),publico:val('kc_p'),mensagem:val('kc_m'),canais:val('kc_c').split(',').map(s=>s.trim()).filter(Boolean),
    producao:[{item:'Diretrizes aprovadas',resp:meuMembro()||'m1',prazo:addDias(HOJE_ISO,7),feito:false}],metas:{alcance:5000,leads:+val('kc_l')||0,reunioes:+val('kc_r')||0,oportunidades:2},real:{alcance:0,leads:0,reunioes:0,oportunidades:0}};
  S.campanhas.unshift(k); V.campSel=k.id; save(); publicar({tipo:'campanha', publico:'associados', titulo:`Nova campanha: ${n}`, texto:k.objetivo, ref:{mod:'camp',id:k.id}}); fecharModal(); render(); }

/* =====================================================================
   I — EVENTOS
   ===================================================================== */
function vEventos(){
  const v = S.eventos.find(x=>x.id===V.evSel) || S.eventos[0]; if(v) V.evSel=v.id;
  const lista = `<div class="card mlist"><div class="halfhead"><div class="h2">Eventos</div><button class="btn pri sm" onclick="novoEvento()">${ICON.plus}</button></div>
    ${[...S.eventos].sort((a,b)=>b.data.localeCompare(a.data)).map(e=>{ const atras = e.etapaAtual<e.timeline.length && e.timeline[e.etapaAtual].prazo<HOJE_ISO;
      return `<div class="mi ${e.id===V.evSel?'on':''}" onclick="V.evSel='${e.id}';render()"><div class="row"><b class="small grow">${esc(e.nome)}</b>${atras?'<span class="pill t-red">atrasado</span>':e.etapaAtual>=e.timeline.length?'<span class="pill t-gray">concluído</span>':'<span class="pill t-green">no prazo</span>'}</div>
      <div class="tiny muted" style="margin:3px 0 6px">${dt(e.data)} · ${esc(e.local)}</div><div class="bar"><i style="width:${e.etapaAtual/e.timeline.length*100}%;background:var(--plum)"></i></div></div>`; }).join('')}</div>`;
  if(!v) return `<div class="md">${lista}<div class="card empty">Crie o primeiro evento.</div></div>`;
  const ed=ehAssociado(); const fim = v.etapaAtual>=v.timeline.length;
  return `<div class="md">${lista}<div class="col" style="gap:16px">
    <div class="card pad"><div class="row wrap"><div class="grow"><div class="h2" style="font-size:17px">${esc(v.nome)}</div><div class="small muted">${dt(v.data)} · ${esc(v.local)} · responsável ${esc(membro(v.dono).empresa)}</div><div class="small" style="margin-top:4px">${esc(v.objetivo)}</div></div>
      ${ed&&!fim?`<button class="btn brass" onclick="avancarEvento('${v.id}')">Concluir: ${esc(v.timeline[v.etapaAtual].nome)} ${ICON.arrow}</button>`:''}</div>
      ${ed&&!fim?`<div class="tiny muted" style="margin-top:8px;text-align:right">Cada avanço da timeline gera uma notícia para a comunidade.</div>`:''}</div>
    <div class="grid2" style="grid-template-columns:1.3fr 1fr;align-items:start">
      <div class="card pad"><div class="h3" style="margin-bottom:12px">Timeline</div><div class="timeline">${v.timeline.map((t,i)=>{ const st=i<v.etapaAtual?'done':i===v.etapaAtual?'cur':''; const atr = i>=v.etapaAtual && t.prazo<HOJE_ISO;
        return `<div class="tl ${st}"><div class="row small"><b class="${i>v.etapaAtual?'muted':''}">${esc(t.nome)}</b><span class="d">até ${dt(t.prazo)}</span>${atr?'<span class="pill t-red" style="font-size:10px">atrasado</span>':''}${t.feitoEm?`<span class="d">· feito ${dtc(t.feitoEm)}</span>`:''}</div></div>`; }).join('')}</div></div>
      <div class="col" style="gap:16px">
        <div class="card pad"><div class="row" style="margin-bottom:6px"><div class="h3 grow">Checklist</div><span class="tiny muted">${v.checklist.filter(x=>x.feito).length}/${v.checklist.length}</span></div>
          ${v.checklist.map((c,i)=>`<label class="check ${c.feito?'done':''}"><input type="checkbox" ${c.feito?'checked':''} ${ed?'':'disabled'} onchange="S.eventos.find(x=>x.id==='${v.id}').checklist[${i}].feito=this.checked;save();render()"><span class="tx">${esc(c.item)}</span></label>`).join('')}
          ${ed?`<div class="row" style="margin-top:8px"><input class="inp" id="ev_i" placeholder="Novo item" style="padding:6px 8px"><button class="btn sm" onclick="const t=val('ev_i');if(t){S.eventos.find(x=>x.id==='${v.id}').checklist.push({item:t,feito:false});save();render()}">${ICON.plus}</button></div>`:''}</div>
        <div class="card pad"><div class="h3" style="margin-bottom:8px">Resultado</div><div class="grid2" style="gap:8px"><div><div class="tiny muted">Presentes</div><div style="font-size:20px;font-weight:700">${v.presentes}</div></div><div><div class="tiny muted">Oportunidades</div><div style="font-size:20px;font-weight:700">${v.oportunidades}</div></div></div></div>
      </div></div></div></div>`;
}
function avancarEvento(id){ const v=S.eventos.find(x=>x.id===id); const t=v.timeline[v.etapaAtual]; t.feitoEm=HOJE_ISO; v.etapaAtual++; save();
  const prox=v.timeline[v.etapaAtual];
  publicar({tipo:'evento', titulo:`${v.nome}: ${t.nome.charAt(0).toLowerCase()+t.nome.slice(1)} ✓`, texto: prox?`Próximo passo: ${prox.nome} (até ${dt(prox.prazo)}).`:'Timeline do evento concluída.', ref:{mod:'evento',id:v.id}}); render(); }
function novoEvento(){
  modal('Novo evento', `<div class="fgrid"><div class="full"><label class="fl">Nome</label><input class="inp" id="ve_n"></div>
    <div><label class="fl">Data</label><input class="inp" type="date" id="ve_d" value="${addDias(HOJE_ISO,60)}"></div><div><label class="fl">Local</label><input class="inp" id="ve_l"></div>
    <div class="full"><label class="fl">Objetivo</label><input class="inp" id="ve_o"></div>
    <div class="full note teal small">A timeline padrão (7 passos com prazos contados para trás a partir da data) e o checklist básico são criados automaticamente — dá para ajustar depois.</div></div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="salvarEvento()">Criar</button>`);
}
function salvarEvento(){ const n=val('ve_n'), d=val('ve_d'); if(!n){toast('Informe o nome.');return;}
  const tl=[['Tema e formato definidos',-60],['Local e data confirmados',-50],['Lista de convidados fechada',-40],['Convites enviados',-30],['Confirmações',-5],['Evento realizado',0],['Follow-up e oportunidades registradas',10]].map(([nm,o])=>({nome:nm,prazo:addDias(d,o)}));
  const v={id:uid('v'),nome:n,data:d,local:val('ve_l')||'A definir',objetivo:val('ve_o'),dono:meuMembro()||'m1',etapaAtual:0,timeline:tl,checklist:['Reservar espaço','Material','Lista de presença','Registrar contatos no Networking'].map(i=>({item:i,feito:false})),presentes:0,oportunidades:0};
  S.eventos.push(v); V.evSel=v.id; save(); publicar({tipo:'evento', titulo:`Novo evento: ${n}`, texto:`${dt(d)} · ${v.local}. ${v.objetivo}`, ref:{mod:'evento',id:v.id}}); fecharModal(); render(); }

/* =====================================================================
   J — CONTRATOS  /  K — STATUS DOS PROJETOS
   ===================================================================== */
function vContratos(){
  const l = S.projetos.filter(p=>p.origem==='orchestra').sort((a,b)=>(b.assinatura||'').localeCompare(a.assinatura||''));
  const vv = pode('r_valores'); const tot=l.reduce((s,p)=>s+p.valor,0); const exec=l.filter(p=>p.status!=='concluído');
  return `<div class="grid4" style="margin-bottom:16px">
    <div class="card kpi"><div class="l">Contratos</div><div class="v">${l.length}</div><div class="d">${exec.length} em execução</div></div>
    <div class="card kpi"><div class="l">Valor negociado</div><div class="v">${vv?brlK(tot):'—'}</div></div>
    <div class="card kpi"><div class="l">Ticket médio</div><div class="v">${vv&&l.length?brlK(tot/l.length):'—'}</div></div>
    <div class="card kpi"><div class="l">Membros envolvidos</div><div class="v">${new Set(l.flatMap(p=>p.membros.map(m=>m.m))).size}</div></div></div>
  <div class="card"><div class="halfhead"><div class="h2">Projetos negociados pela Orchestra</div>${ehAssociado()?`<button class="btn pri sm" onclick="novoContrato()">${ICON.plus} Novo contrato</button>`:''}</div>
  <div class="tblwrap"><table class="tb"><thead><tr><th>Cliente · projeto</th><th>Executores</th><th>Assinatura</th><th>Prazo</th><th class="num">Valor</th><th>Status</th></tr></thead><tbody>
  ${l.map(p=>`<tr class="click" onclick="abrirProj('${p.id}')"><td><b>${esc(p.cliente)}</b><div class="small muted">${esc(p.titulo)}</div></td>
    <td><div class="row" style="gap:4px">${p.membros.map(m=>avM(m.m,'sm')).join('')}<span class="tiny muted">${p.membros.map(m=>esc(membro(m.m).empresa)).join(' + ')}</span></div></td>
    <td class="small">${dt(p.assinatura)}</td><td class="small">${dtc(p.inicio)} → ${dt(p.fim)}</td><td class="num"><b>${vv?brl(p.valor):'—'}</b></td>
    <td><span class="pill ${PROJ_STATUS[p.status].cls}">${p.status}</span></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nenhum contrato.</td></tr>'}
  </tbody></table></div></div>`;
}
function novoContrato(opId, prospId){
  const o = opId? S.ops.find(x=>x.id===opId) : null; const g = prospId? S.prosp.find(x=>x.id===prospId):null;
  const base = o? {cliente:o.cliente,cnpj:o.cnpj,titulo:o.titulo,valor:o.valor,membros:Array.isArray(o.para)?o.para:[]} : g? {cliente:g.empresa,cnpj:g.cnpj,titulo:g.frente,valor:g.valor,membros:g.membros} : {cliente:'',cnpj:'',titulo:'',valor:'',membros:[]};
  modal('Novo contrato', `<div class="fgrid">
    <div><label class="fl">Cliente</label><input class="inp" id="ct_c" value="${esc(base.cliente)}"></div><div><label class="fl">CNPJ</label><input class="inp" id="ct_j" value="${esc(base.cnpj)}"></div>
    <div class="full"><label class="fl">Projeto</label><input class="inp" id="ct_t" value="${esc(base.titulo)}"></div>
    <div class="full"><label class="fl">Objetivo (breve)</label><input class="inp" id="ct_o"></div>
    <div><label class="fl">Valor negociado (R$)</label><input class="inp" type="number" id="ct_v" value="${base.valor}"></div><div><label class="fl">Assinatura</label><input class="inp" type="date" id="ct_a" value="${HOJE_ISO}"></div>
    <div><label class="fl">Início</label><input class="inp" type="date" id="ct_i" value="${addDias(HOJE_ISO,14)}"></div><div><label class="fl">Fim previsto</label><input class="inp" type="date" id="ct_f" value="${addDias(HOJE_ISO,180)}"></div>
    <div class="full"><label class="fl">Membros executores (o primeiro marcado é o líder)</label><div class="grid3" style="gap:0 12px">${membrosAtivos().map(m=>`<label class="check" style="border:0;padding:3px 0"><input type="checkbox" class="ct_m" value="${m.id}" ${base.membros.includes(m.id)?'checked':''}><span class="tx small">${esc(m.empresa)}</span></label>`).join('')}</div></div></div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="salvarContrato('${opId||''}')">Registrar contrato</button>`,'wide');
}
function salvarContrato(opId){ const c=val('ct_c'); const ms=[...document.querySelectorAll('.ct_m:checked')].map(x=>x.value); if(!c||!ms.length){toast('Informe o cliente e ao menos um executor.');return;}
  const p={id:uid('p'),cliente:c,cnpj:val('ct_j'),titulo:val('ct_t')||'Projeto',objetivo:val('ct_o'),valor:+val('ct_v')||0,inicio:val('ct_i'),fim:val('ct_f'),assinatura:val('ct_a'),origem:'orchestra',oportunidade:opId||null,
    membros:ms.map((m,i)=>({m,papel:i===0?'Líder':'Execução'})),status:'em dia',avanco:0,marcos:[{nome:'Kick-off',data:val('ct_i'),feito:false},{nome:'Entrega final',data:val('ct_f'),feito:false}],updates:[]};
  S.projetos.push(p); save(); publicar({tipo:'contrato', titulo:`Contrato assinado: ${p.titulo} — ${c}`, texto:`${ms.map(m=>membro(m).empresa).join(' + ')}. ${p.objetivo}`, ref:{mod:'proj',id:p.id}});
  fecharModal(); if(pode('contratos')) ir('contratos'); }
/* =====================================================================
   CONFIGURAÇÃO (Admin)
   ===================================================================== */
function vConfig(){
  const linhas = MODULOS.map(m=>({id:m.id, nome:`<span class="tag t-gray">${m.lt}</span> ${m.curto}`})).concat(RECURSOS.map(r=>({id:r.id, nome:`<span class="muted">↳</span> ${r.nome}`})));
  return `<div class="grid2" style="grid-template-columns:1.2fr 1fr;align-items:start">
  <div class="card"><div class="halfhead"><div class="h2">Acesso por nível</div><button class="btn sm" onclick="S.acesso=JSON.parse(JSON.stringify(ACESSO_PADRAO));save();render()">Restaurar padrão</button></div>
    <div class="tblwrap"><table class="tb matrix"><thead><tr><th>Módulo / recurso</th><th>Admin</th><th>Associado</th><th>Parceiro</th><th>Indicado</th></tr></thead><tbody>
    ${linhas.map(l=>`<tr><td class="small">${l.nome}</td><td><input type="checkbox" checked disabled></td>${['associado','parceiro','indicado'].map(n=>`<td><input type="checkbox" ${S.acesso[l.id][n]?'checked':''} onchange="S.acesso['${l.id}']['${n}']=this.checked?1:0;save();renderSide()"></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="note small" style="margin:0 16px 16px">Padrão sugerido a partir da especificação: <b>associados</b> veem tudo, incluindo oportunidades e valores; <b>parceiros</b> veem a carteira de clientes (ativos, inativos, em prospecção), a rede, as novidades e o andamento dos projetos, sem valores; <b>indicados</b> veem apenas a rede e os encontros abertos a eles. Troque o perfil no topo para conferir.</div></div>
  <div class="col" style="gap:18px">
    <div class="card pad"><div class="h2" style="margin-bottom:12px">Compartilhamento automático</div><div class="fgrid">
      <div class="full"><label class="fl">Grupo de WhatsApp</label><input class="inp" value="${esc(S.config.whatsGrupo)}" onchange="S.config.whatsGrupo=this.value;save()"></div>
      <div class="full"><label class="fl">Lista de e-mail</label><input class="inp" value="${esc(S.config.emailLista)}" onchange="S.config.emailLista=this.value;save()"></div>
      <div class="full tiny muted">No protótipo os disparos são simulados e ficam na Central de disparos (sino no topo). Na versão real: e-mail transacional + API do WhatsApp Business.</div></div></div>
    ${cardAlertas()}
    ${cardPadroesConfig()}
    ${cardDisparador()}
    <div class="card pad"><div class="h2" style="margin-bottom:12px">Integrações</div><div class="fgrid">
      <div class="full"><label class="fl">Studio (estratégia do Planejamento anual)</label><input class="inp" value="${esc(S.config.linkStudio)}" onchange="S.config.linkStudio=this.value;save()"></div>
      <div class="full"><label class="fl">Gestiona da Orchestra (Resultados)</label><input class="inp" value="${esc(S.config.linkGestiona)}" onchange="S.config.linkGestiona=this.value;save()"></div></div></div>
    <div class="card pad"><div class="h2" style="margin-bottom:12px">PAA Quattrus (K · Status dos projetos)</div><div class="fgrid">
      <div class="full"><label class="fl">Endereço do PAA Quattrus</label><input class="inp" value="${esc(S.config.linkPAA)}" onchange="S.config.linkPAA=this.value;save()"></div>
      <div class="full"><label class="fl">Plano sincronizado</label><input class="inp" value="${esc(S.config.planoPAA)}" onchange="S.config.planoPAA=this.value;save()"></div>
      <div><label class="fl">CR amarelo a partir de (dias de atraso)</label><input class="inp" type="number" min="0" value="${S.config.paaLim.amarelo}" onchange="S.config.paaLim.amarelo=+this.value;save()"></div>
      <div><label class="fl">CR vermelho acima de (dias)</label><input class="inp" type="number" min="1" value="${S.config.paaLim.vermelho}" onchange="S.config.paaLim.vermelho=+this.value;save()"></div></div></div>
    <div class="card pad"><div class="row" style="margin-bottom:10px"><div class="h2 grow">Pauta padrão do encontro mensal</div><button class="btn sm" onclick="S.config.pauta=JSON.parse(JSON.stringify(PAUTA_PADRAO));save();render()">Restaurar</button></div>
      ${S.config.pauta.map((s,si)=>`<div style="margin-bottom:10px"><div class="row"><span class="tag t-teal">${s.lt}</span><input class="inp" style="font-weight:700;padding:5px 8px" value="${esc(s.nome)}" onchange="S.config.pauta[${si}].nome=this.value;save()"></div>
        ${s.itens.map((it,ii)=>`<div class="row" style="margin:4px 0 0 30px"><span class="tiny" style="width:22px;font-weight:700;color:var(--teal)">${it.cod}</span><input class="inp" style="padding:4px 8px;font-size:12px" value="${esc(it.txt)}" onchange="S.config.pauta[${si}].itens[${ii}].txt=this.value;save()"><input class="inp" type="number" min="0" step="5" title="Duração em minutos" placeholder="0" style="padding:4px 6px;font-size:12px;width:62px;flex:none" value="${it.min||''}" onchange="cfgMinPauta(${si},${ii},this.value)"><span class="tiny muted">min</span>${it.auto?'<span class="tag t-gray" title="Preenchido automaticamente pela plataforma">auto</span>':''}</div>`).join('')}</div>`).join('')}<div class="small" id="cfg_pt">${totalPautaCfg()}</div></div>
    <div class="card pad"><div class="h2" style="margin-bottom:8px">Dados do protótipo</div><button class="btn" onclick="resetar()">Restaurar dados iniciais</button></div>
  </div></div>
  <div style="margin-top:18px">${cardIntegracao()}</div>`;
}

