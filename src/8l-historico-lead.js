
/* =====================================================================
   G — HISTÓRICO DO LEAD: em cada cartão, quem participa da frente registra
   a evolução (relato). Cada relato vira notícia para toda a rede, e a
   atualização mensal cobra um relato de cada lead aberto em que a empresa
   participa (campo obrigatório).
   p.relatos = [{id, data, ts, quem, membro, tipo, texto}]
   ===================================================================== */
const TIPOS_RELATO = ['Ligação','Reunião','E-mail','Visita','Proposta','Negociação','Outro'];
const RELATOS_SEED = {
  g1:[{data:'2026-09-10',quem:'u1',membro:'m1',tipo:'Reunião',texto:'Primeira conversa com o Rafael: a dor principal é o custo de produção sem visibilidade por linha. Pediu uma proposta de diagnóstico.'},
      {data:'2026-09-18',quem:'u5',membro:'m5',tipo:'E-mail',texto:'Enviamos o caso do Laticínios Campo Bom. Reunião de diagnóstico marcada para 01/10.'}],
  g2:[{data:'2026-09-16',quem:'u3',membro:'m3',tipo:'Proposta',texto:'Proposta conjunta Pulsar + Brisa enviada: diagnóstico de cultura e plano de endomarketing em 6 meses.'}],
  g4:[{data:'2026-09-12',quem:'u6',membro:'m6',tipo:'Visita',texto:'Visita ao armazém: o fluxo de expedição tem 3 retrabalhos por pedido. Boa porta de entrada para o Lean.'},
      {data:'2026-09-22',quem:'u4',membro:'m4',tipo:'Negociação',texto:'A CEO pediu 10% de desconto para fechar até outubro. Avaliando um escopo reduzido na primeira fase.'}],
  g9:[{data:'2026-09-17',quem:'u7',membro:'m7',tipo:'Ligação',texto:'A Vanessa confirmou o interesse e quer entender o impacto da reforma tributária nas margens por canal.'}],
};
function normalizaRelatos(){
  S.prosp.forEach(p=>{ if(!p.relatos) p.relatos=[]; });
  S.migr=S.migr||{};
  if(!S.migr.relatos){ S.migr.relatos=true;
    Object.entries(RELATOS_SEED).forEach(([id,l])=>{ const p=S.prosp.find(x=>x.id===id); if(p && !p.relatos.length) p.relatos=l.map(r=>({id:uid('rl'),ts:new Date(r.data+'T10:00:00').getTime(),...r})); }); }
}
const participaLead = (p, mid) => !!mid && p.membros.includes(mid);
const podeRelatar = p => nivel()==='admin' || ehAssociado() || participaLead(p, meuMembro());
function addRelatoProsp(id, texto, tipo, silencioso){
  const p=S.prosp.find(x=>x.id===id); const me=meuMembro()||p.membros[0];
  const r={id:uid('rl'), data:HOJE_ISO, ts:Date.now(), quem:S.me, membro:me, tipo:tipo||'Outro', texto};
  p.relatos.push(r); save();
  publicar({tipo:'prospeccao', publico:'rede', titulo:`${p.empresa}: ${r.tipo.toLowerCase()} — ${membro(me).empresa}`, texto, ref:{mod:'prosp',id:p.id}, silencioso});
  return r;
}
function abrirProsp(id){
  normalizaRelatos();
  const p=S.prosp.find(x=>x.id===id); const et=PROSP_ETAPAS.find(x=>x.id===p.etapa);
  const dentro = nivel()==='admin' || ehAssociado() || participaLead(p, meuMembro());
  /* linha do tempo única: relatos + movimentos do cartão, do mais recente para o mais antigo */
  const itens = p.relatos.map(r=>({ts:r.ts||new Date(r.data+'T10:00:00').getTime(), data:r.data, html:`<div class="tl relato-tl"><div class="row small" style="gap:6px"><span class="tag t-teal">${esc(r.tipo)}</span><b>${esc(membro(r.membro).empresa)}</b><span class="d">${dt(r.data)} · ${esc(usuario(r.quem)?.nome||'')}</span></div><div class="small" style="margin-top:3px">${esc(r.texto)}</div></div>`}))
    .concat(p.hist.map(h=>({ts:new Date(h.data+'T09:00:00').getTime(), data:h.data, html:`<div class="tl done"><div class="small muted">↳ cartão movido para <b>${PROSP_ETAPAS.find(x=>x.id===h.etapa).nome}</b> <span class="d">${dt(h.data)} · ${esc(nomeU(h.quem))}</span></div></div>`})))
    .sort((a,b)=>b.ts-a.ts);
  modal(esc(p.empresa), `<div class="row wrap" style="margin-bottom:12px"><span class="pill" style="background:${et.cor};color:#fff">${et.nome}</span><span class="small muted">${esc(p.cnpj||'')}</span>${pode('r_valores')?`<b style="margin-left:auto">${brl(p.valor)}</b>`:''}</div>
    <div class="grid2" style="gap:10px 18px;font-size:12.8px">
      <div><div class="tiny muted">Frente</div><b>${esc(p.frente)}</b></div><div><div class="tiny muted">Origem</div>${esc(p.origem||'—')}</div>
      <div><div class="tiny muted">Contato</div><b>${esc(p.contato.nome)}</b> · ${esc(p.contato.cargo)}${dentro?`<div class="small"><a href="mailto:${esc(p.contato.email)}">${esc(p.contato.email)}</a> · ${esc(p.contato.fone)}</div>`:''}</div>
      <div><div class="tiny muted">Membros na frente</div>${p.membros.map(m=>`<div class="row" style="gap:6px;margin-top:3px">${avM(m,'sm')}<span>${esc(membro(m).empresa)}</span></div>`).join('')}</div></div>
    ${dentro?`<hr class="sep"><div class="h3" style="margin-bottom:8px">Próximo compromisso <span class="tiny muted">(aparece na Agenda)</span></div>
    <div class="fgrid" style="grid-template-columns:1fr 1fr 2fr auto;align-items:end"><div><label class="fl">Data</label><input class="inp" type="date" id="pa_d" value="${p.agenda?.data||''}"></div><div><label class="fl">Hora</label><input class="inp" type="time" id="pa_h" value="${p.agenda?.hora||''}"></div>
      <div><label class="fl">O quê</label><input class="inp" id="pa_o" value="${esc(p.agenda?.oque||'')}" placeholder="Ex.: reunião de apresentação com a diretoria"></div><button class="btn pri" onclick="salvarCompromisso('${p.id}')">Salvar</button></div>`:''}
    <hr class="sep"><div class="row" style="margin-bottom:8px"><div class="h3 grow">Evolução do lead</div><span class="tiny muted">${p.relatos.length} relato${p.relatos.length===1?'':'s'}</span></div>
    ${podeRelatar(p)?`<div class="relbox"><div class="row wrap" style="gap:8px;margin-bottom:6px"><select class="inp cmp" id="rl_tp" style="width:150px">${TIPOS_RELATO.map(t=>`<option>${t}</option>`).join('')}</select><span class="tiny muted">como ${esc(membro(meuMembro()||p.membros[0]).empresa)}</span></div>
      <textarea class="inp" id="rl_tx" rows="3" placeholder="O que aconteceu? Com quem você falou, o que ficou combinado, qual o próximo passo."></textarea>
      <div class="row" style="margin-top:6px"><span class="tiny muted grow">${ICON.news} O relato vira notícia para toda a rede (e-mail + WhatsApp).</span><button class="btn pri sm" onclick="salvarRelatoModal('${p.id}')">Registrar e divulgar</button></div></div>`:''}
    <div class="timeline" style="margin-top:12px">${itens.map(x=>x.html).join('')||'<div class="small muted">Nenhum registro ainda.</div>'}</div>`,
    `<button class="btn" onclick="fecharModal()">Fechar</button>`,'wide');
}
function salvarRelatoModal(id){
  const t=val('rl_tx'); if(t.length<10){ toast('Descreva a evolução em pelo menos uma frase.'); return; }
  addRelatoProsp(id, t, val('rl_tp')); render(); abrirProsp(id);
}
/* ---- apoio para os cartões do kanban e para a atualização mensal ---- */
function ultimoRelato(p){ return (p.relatos||[]).slice().sort((a,b)=>(b.ts||0)-(a.ts||0))[0]; }
function linhaRelatoCard(p){
  const r=ultimoRelato(p); const n=(p.relatos||[]).length;
  return r ? `<div class="krel" title="${esc(r.texto)}"><b>✎ ${n}</b> ${dtc(r.data)} · ${esc(r.texto.slice(0,70))}${r.texto.length>70?'…':''}</div>` : `<div class="krel vazio">✎ sem relatos ainda</div>`;
}
/* desde quando a atualização mensal considera o relato "do mês": a última atualização enviada pela empresa */
function inicioRelatoMensal(mid){
  const ult=Object.keys(S.mensal.resp||{}).filter(c=>c<cicloAberto()).sort().reverse().map(c=>respMensal(mid,c)).find(Boolean);
  return ult ? addDias(ult.em,1) : envioDe(addMes(cicloAberto(),-1));
}
const leadsDoMembro = mid => S.prosp.filter(p=>participaLead(p,mid) && !['fechada','perdida'].includes(p.etapa));
function relatoNoCiclo(p, mid){ const ini=inicioRelatoMensal(mid); return (p.relatos||[]).filter(r=>r.membro===mid && r.data>=ini).sort((a,b)=>(b.ts||0)-(a.ts||0))[0]; }
function secaoLeadsMensal(m){
  const l=leadsDoMembro(m.id); V.fm.leads=V.fm.leads||{}; V.fm.leadsTp=V.fm.leadsTp||{};
  if(!l.length) return '<div class="small muted">Sua empresa não participa de nenhum lead aberto na prospecção. Nada a relatar este mês.</div>';
  const ini=inicioRelatoMensal(m.id);
  return `<div class="tiny muted" style="margin-bottom:8px">Obrigatório: um relato de cada lead em que ${esc(m.empresa)} participa, com o que aconteceu desde ${dt(ini)}. Relatos já feitos no cartão contam. Os novos viram notícia para a rede.</div>
  <div class="mlist">${l.map(p=>{ const r=relatoNoCiclo(p,m.id);
    return `<div class="mli wrap leadm ${r?'ok':'pend'}"><div class="grow"><b class="small">${esc(p.empresa)}</b> <span class="tiny muted">· ${PROSP_ETAPAS.find(x=>x.id===p.etapa).nome} · ${esc(p.frente)}</span>
      ${r?`<div class="tiny" style="color:var(--green);margin-top:3px">✓ relatado em ${dt(r.data)}: ${esc(r.texto.slice(0,110))}${r.texto.length>110?'…':''}</div>`
        :`<div class="row" style="gap:6px;margin-top:6px"><select class="inp cmp" style="width:130px" onchange="V.fm.leadsTp['${p.id}']=this.value">${TIPOS_RELATO.map(t=>`<option ${V.fm.leadsTp[p.id]===t?'selected':''}>${t}</option>`).join('')}</select>
          <input class="inp cmp grow" id="lm_${p.id}" placeholder="Evolução do lead neste mês (obrigatório)" value="${esc(V.fm.leads[p.id]||'')}" oninput="V.fm.leads['${p.id}']=this.value"></div>`}</div>
      ${r?'':'<span class="pill t-red" style="font-size:10px">falta relato</span>'}</div>`; }).join('')}</div>`;
}
function validarLeadsMensal(m){
  const falta=leadsDoMembro(m.id).filter(p=>!relatoNoCiclo(p,m.id) && (V.fm.leads?.[p.id]||'').trim().length<10);
  return falta;
}
function gravarLeadsMensal(m){
  let n=0; leadsDoMembro(m.id).forEach(p=>{ const t=(V.fm.leads?.[p.id]||'').trim(); if(!relatoNoCiclo(p,m.id) && t.length>=10){ addRelatoProsp(p.id, t, V.fm.leadsTp?.[p.id]||TIPOS_RELATO[0], true); n++; } });
  return n;
}
