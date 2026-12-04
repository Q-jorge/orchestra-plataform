
/* =====================================================================
   ATUALIZAÇÃO MENSAL — formulário por tipo de membro, enviado todo dia 1
   (1º aviso), com data de corte no dia 5 (último aviso). Quem não enviou
   fica só com o que um indicado acompanha, até enviar.
   S.mensal = {resp:{ciclo:{membroId:{em,por,dados,obs}}}, avisos:[{ciclo,tipo,em,qtd}], excecao:{membroId:dataISO}}
   ===================================================================== */
const MENSAL_CAMPOS = {
  associado:['op_cli','op_mer','op_rec','st_rec','rec_contr','rec_encam','op_perd','leads','proj','carteira'],
  parceiro: ['op_cli','op_mer','op_rec','st_rec','rec_contr','op_perd','leads','proj','carteira'],
  indicado: ['perfil','indic','leads','contatos','encontros'],
};
const CAMPO_NOME = {op_cli:'Oportunidades identificadas nos seus clientes', op_mer:'Oportunidades identificadas no mercado', op_rec:'Oportunidades recebidas',
  st_rec:'Status das oportunidades recebidas (etapas do funil)', rec_contr:'Receita contratada de oportunidades recebidas (até agora)', rec_encam:'Receita encaminhada para a rede (contratos fechados)',
  op_perd:'Oportunidades perdidas', leads:'Evolução dos leads em que você participa (prospecção)', proj:'Status dos projetos conduzidos (marcos)', carteira:'Carteira de clientes atualizada',
  perfil:'Perfil e especialidades', indic:'Indicações de oportunidades para a rede', contatos:'Novos contatos relevantes', encontros:'Participação nos encontros'};
const cfgM = () => S.config.mensal || (S.config.mensal={diaEnvio:1, diaCorte:5});
const addMes = (c,n) => { const [y,m]=c.split('-').map(Number); const d=new Date(y,m-1+n,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };
const envioDe = c => c+'-'+String(cfgM().diaEnvio).padStart(2,'0');
const corteDe = c => c+'-'+String(cfgM().diaCorte).padStart(2,'0');
const nomeCiclo = c => MESES[+c.slice(5)-1]+'/'+c.slice(0,4);
const cicloAberto = () => HOJE_ISO.slice(0,7);
const cicloExigido = () => { const c=cicloAberto(); return HOJE_ISO>corteDe(c) ? c : addMes(c,-1); };
const respMensal = (mid,c) => ((S.mensal.resp||{})[c]||{})[mid];
function isentoMensal(m){ return !m || m.desligado || !onbCompleto(m) || m.desde > envioDe(cicloExigido()); }
function situacaoMensal(m){
  if(isentoMensal(m)) return 'isento';
  if(!respMensal(m.id,cicloExigido())) return 'atrasada';
  const ca=cicloAberto(); if(!respMensal(m.id,ca)) return HOJE_ISO>corteDe(ca)?'atrasada':'pendente';
  return 'em dia';
}
const bloqueadoMensal = m => situacaoMensal(m)==='atrasada' && !((S.mensal.excecao||{})[m.id]>=HOJE_ISO);
const SIT_M = {'em dia':['Em dia','t-green'], pendente:['Pendente','t-amber'], atrasada:['Atrasada · acesso restrito','t-red'], isento:['Isento','t-gray']};

function snapshotMensal(mid){
  const rec=S.ops.filter(o=>Array.isArray(o.para)&&o.para.includes(mid)), env=S.ops.filter(o=>o.autor===mid);
  return {identCli:env.filter(o=>o.origem!=='mercado').length, identMer:env.filter(o=>o.origem==='mercado').length, recebidas:rec.length,
    recGanhas:rec.filter(o=>o.status==='Ganha').reduce((s,o)=>s+o.valor,0), encGanhas:env.filter(o=>o.status==='Ganha').reduce((s,o)=>s+o.valor,0),
    perdidas:rec.concat(env).filter(o=>o.status==='Perdida').length,
    porEtapa:Object.fromEntries(OP_ETAPAS.concat(['Perdida']).map(e=>[e,rec.filter(o=>o.status===e).length]))};
}
function normalizaMensal(){
  if(S.mensal) return rodarAvisos();
  S.mensal={resp:{},avisos:[],excecao:{}};
  const ce=cicloExigido(), ant=addMes(ce,-1);
  [ant,ce].forEach((c,ci)=>{ S.mensal.resp[c]={};
    S.membros.filter(m=>!m.desligado && !EM_INTEGRACAO[m.id] && m.desde<=envioDe(c)).forEach((m,i)=>{
      if(ci===1 && ['m4','m8'].includes(m.id)) return;
      const u=S.usuarios.find(x=>x.membro===m.id);
      const sn=snapshotMensal(m.id); S.mensal.resp[c][m.id]={em:addDias(envioDe(c),1+(i%4)), por:u?u.id:'u0', dados:{...sn, rec_contr:sn.recGanhas, rec_encam:sn.encGanhas, carteiraOk:true, perfilOk:true, participou:'sim', interesse:true}, obs:''}; }); });
  rodarAvisos(true);
}
/* dia 1: 1º aviso para todos; dia de corte: último aviso para quem não enviou (idempotente) */
function rodarAvisos(seed){
  if(MODO_REAL && nivel()!=='admin') return;   // na rede real só a coordenação registra os avisos (evita duplicar)
  const ca=cicloAberto(); const lista=[addMes(ca,-1),ca];
  lista.forEach(c=>{
    const alvos=S.membros.filter(m=>!isentoMensalCiclo(m,c));
    if(HOJE_ISO>=envioDe(c) && !S.mensal.avisos.some(a=>a.ciclo===c&&a.tipo==='envio')) registrarAviso(c,'envio',alvos,seed);
    if(HOJE_ISO>=corteDe(c) && !S.mensal.avisos.some(a=>a.ciclo===c&&a.tipo==='corte')) registrarAviso(c,'corte',alvos.filter(m=>!respMensal(m.id,c)||seed&&respMensal(m.id,c).em>corteDe(c)),seed);
  });
}
function isentoMensalCiclo(m,c){ return m.desligado || EM_INTEGRACAO[m.id]&&!onbCompleto(m) || m.desde>envioDe(c); }
function registrarAviso(c,tipo,alvos,seed){
  const em = tipo==='envio'?envioDe(c):corteDe(c);
  S.mensal.avisos.push({ciclo:c,tipo,em,qtd:alvos.length,membros:alvos.map(m=>m.id)});
  if(!alvos.length) return;
  const ts=new Date(em+'T08:00:00').getTime();
  const tit = tipo==='envio' ? `Atualização mensal de ${nomeCiclo(c)} disponível — prazo ${dt(corteDe(c))}` : `Último dia: atualização mensal de ${nomeCiclo(c)}`;
  const txt = tipo==='envio' ? `O formulário do mês já está na plataforma. Envie até ${dt(corteDe(c))}; depois disso o acesso aos dados fica restrito até o envio.` : `Hoje é a data de corte. Quem não enviar a atualização de ${nomeCiclo(c)} fica com o acesso restrito a partir de amanhã.`;
  S.disparos.push({id:uid('d'),ts,data:em,canal:'email',para:`${alvos.length} membro${alvos.length===1?'':'s'} (${tipo==='envio'?'1º aviso':'último aviso'})`,assunto:'[Orchestra] '+tit,corpo:txt});
  S.disparos.push({id:uid('d'),ts,data:em,canal:'whats',para:`Grupo "${S.config.whatsGrupo}"`,assunto:'*'+tit+'*',corpo:txt});
  S.disparos.sort((a,b)=>b.ts-a.ts);
  if(!seed){ save(); }
}

/* ---------- visão do membro ---------- */
function vMensal(){
  const m=membro(meuMembro()); const tipo=m.nivel; const ca=cicloAberto(); const sit=situacaoMensal(m); const r=respMensal(m.id,ca);
  const ult = Object.keys(S.mensal.resp).sort().reverse().map(c=>({c,r:respMensal(m.id,c)})).filter(x=>x.r);
  const editando = !r || V.fmEditar===ca;
  if(!V.fm || V.fm.mid!==m.id || V.fm.ciclo!==ca) V.fm = iniciarFm(m, r);
  const avE=S.mensal.avisos.find(a=>a.ciclo===ca&&a.tipo==='envio'), avC=S.mensal.avisos.find(a=>a.ciclo===ca&&a.tipo==='corte');
  const bloq=bloqueadoMensal(m);
  const cab = `<div class="card pad mhero ${bloq?'bloq':''}"><div class="row wrap" style="gap:14px">
      <div class="grow"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.8">Atualização mensal · ${NIVEIS[tipo].nome}</div>
        <div style="font-size:21px;font-weight:700;margin:3px 0">${esc(m.empresa)} — ${nomeCiclo(ca)}</div>
        <div class="small" style="opacity:.9">${bloq?`<b>Seu acesso aos dados está restrito</b>: a atualização de ${nomeCiclo(cicloExigido())} não foi enviada até ${dt(corteDe(cicloExigido()))}. Envie abaixo e o acesso volta na hora.`
          : r?`Enviada em ${dt(r.em)}. Você pode revisar até a data de corte.` : `Prazo: <b>${dt(corteDe(ca))}</b>. Depois disso, o acesso aos dados fica restrito até o envio (continua o que um indicado acompanha).`}</div></div>
      <span class="pill ${SIT_M[sit][1]}" style="font-size:12.5px">${SIT_M[sit][0]}</span></div>
    <div class="mtl"><span class="${avE?'ok':''}">${avE?'✓':'○'} ${dt(envioDe(ca))} · 1º aviso</span><span class="ln"></span><span class="${r?'ok':''}">${r?'✓':'○'} envio da empresa${r?' · '+dt(r.em):''}</span><span class="ln"></span><span class="${avC?'ok':''}">${avC?'✓':'○'} ${dt(corteDe(ca))} · corte e último aviso</span></div></div>`;
  const hist = ult.length ? `<div class="card" style="margin-top:14px"><div class="halfhead"><div class="h3 grow">Envios anteriores</div></div><div class="tblwrap"><table class="tb"><thead><tr><th>Ciclo</th><th>Enviado em</th><th>Por</th><th class="num">Identificadas</th><th class="num">Recebidas</th>${tipo==='indicado'?'':'<th class="num">Receita contratada</th>'}</tr></thead><tbody>
    ${ult.map(x=>`<tr><td><b>${nomeCiclo(x.c)}</b></td><td class="small">${dt(x.r.em)}${x.r.em>corteDe(x.c)?' <span class="pill t-red" style="font-size:10px">após o corte</span>':''}</td><td class="small">${esc(usuario(x.r.por)?.nome||'—')}</td><td class="num">${(x.r.dados.identCli||0)+(x.r.dados.identMer||0)}</td><td class="num">${x.r.dados.recebidas||0}</td>${tipo==='indicado'?'':`<td class="num">${brlK(x.r.dados.rec_contr??x.r.dados.recGanhas)}</td>`}</tr>`).join('')}</tbody></table></div></div>` : '';
  if(!editando) return cab + `<div class="card pad" style="margin-top:14px"><div class="row"><div class="h2 grow">Atualização de ${nomeCiclo(ca)} enviada ✓</div><button class="btn" onclick="V.fmEditar='${ca}';V.fm=null;render()">Revisar resposta</button></div>
    <div class="grid4" style="margin-top:12px">${resumoResposta(r,tipo)}</div></div>` + hist;
  const secoes = MENSAL_CAMPOS[tipo].map((k,i)=>`<section class="card msec"><div class="msh"><span class="mnum">${i+1}</span><div class="h3 grow">${CAMPO_NOME[k]}</div></div><div class="msb">${SECAO_M[k](m)}</div></section>`).join('');
  return cab + `<div class="note teal small" style="margin:14px 0">O formulário já vem preenchido com o que a plataforma sabe. Confira, complete o que falta e envie. As alterações de status e as oportunidades novas entram direto no sistema.</div>
    <div class="mform">${secoes}
    <section class="card msec"><div class="msh"><span class="mnum">✎</span><div class="h3 grow">Observações para a coordenação</div></div><div class="msb"><textarea class="inp" rows="3" onchange="V.fm.obs=this.value">${esc(V.fm.obs||'')}</textarea></div></section></div>
    <div class="tfoot" style="position:sticky;bottom:0;background:var(--ground);padding:12px 0">${r?`<button class="btn" onclick="V.fmEditar=null;V.fm=null;render()">Cancelar revisão</button>`:''}<button class="btn pri" onclick="enviarMensal()">Enviar atualização de ${nomeCiclo(ca)}</button></div>` + hist;
}
function iniciarFm(m, r){
  const d=r?r.dados:{}; const s=snapshotMensal(m.id);
  return {mid:m.id, ciclo:cicloAberto(), rec_contr:d.rec_contr??s.recGanhas, rec_encam:d.rec_encam??s.encGanhas, proj:{...(d.proj||{})}, carteiraOk:!!d.carteiraOk, perfilOk:!!d.perfilOk, participou:d.participou||'', interesse:d.interesse??true, obs:r?r.obs:''};
}
function resumoResposta(r,tipo){
  const d=r.dados; const k=(l,v,x)=>`<div class="card kpi"><div class="l">${l}</div><div class="v" style="font-size:20px">${v}</div>${x?`<div class="d">${x}</div>`:''}</div>`;
  if(tipo==='indicado') return k('Indicações',d.identCli+d.identMer)+k('Novos contatos',d.contatosNovos||0)+k('Participou do último encontro',d.participou||'—')+k('Perfil confirmado',d.perfilOk?'sim':'não');
  return k('Oportunidades identificadas',d.identCli+d.identMer,`${d.identCli} em clientes · ${d.identMer} no mercado`)+k('Recebidas',d.recebidas,`${d.perdidas} perdidas`)+k('Receita contratada',brlK(d.rec_contr??d.recGanhas))+(tipo==='associado'?k('Receita encaminhada',brlK(d.rec_encam??d.encGanhas)):k('Carteira',d.carteiraOk?'confirmada':'—'));
}
const opsRecebidas = mid => S.ops.filter(o=>Array.isArray(o.para)&&o.para.includes(mid));
function linhaQuickOp(origem){
  const clis = origem==='cliente' ? S.clientes.filter(c=>c.membro===meuMembro()) : [];
  return `<div class="qop">
    <div class="qop1"><div><label class="fl">Empresa</label><input class="inp cmp" id="qo_c_${origem}" placeholder="${origem==='cliente'?'Cliente da sua carteira':'Empresa (ainda não é cliente)'}" ${origem==='cliente'?`list="dl_qc"`:''}>${origem==='cliente'?`<datalist id="dl_qc">${clis.map(c=>`<option value="${esc(c.nome)}">`).join('')}</datalist>`:''}</div>
      <div><label class="fl">Necessidade</label><input class="inp cmp" id="qo_e_${origem}" placeholder="Ex.: custos, governança, CRM" list="dl_qe"><datalist id="dl_qe">${[...new Set(membrosAtivos().flatMap(x=>x.espec))].map(e=>`<option value="${esc(e)}">`).join('')}</datalist></div>
      <div><label class="fl">Valor estimado (R$)</label><input class="inp cmp" id="qo_v_${origem}" type="number" step="1000" placeholder="0"></div></div>
    <div class="qop2"><label class="fl">O que foi identificado</label><textarea class="inp" id="qo_t_${origem}" rows="3" placeholder="Contexto: como surgiu, com quem você falou, qual a dor do cliente e por que outro membro pode atender."></textarea></div>
    <div class="row"><span class="tiny muted grow">${ICON.news} Um resumo (empresa, necessidade, valor e o que foi identificado) sai nas notícias.</span><button class="btn pri sm" onclick="addOpMensal('${origem}')">${ICON.plus} Adicionar oportunidade</button></div></div>`;
}
const resumo = (t,n=140) => { t=String(t||'').replace(/\s+/g,' ').trim(); return t.length>n ? t.slice(0,n).replace(/\s+\S*$/,'')+'…' : t; };
function listaOps(l, vazio){ return l.length? `<div class="mlist">${l.map(o=>`<div class="mli"><span class="pill ${OP_STATUS_CLS[o.status]}">${o.status}</span><b class="small grow">${esc(o.cliente)} — ${esc(o.titulo)}</b>${ehAssociado()?`<span class="small">${brlK(o.valor)}</span>`:''}<span class="tiny muted">${dtc(o.data)}</span></div>`).join('')}</div>` : `<div class="small muted">${vazio}</div>`; }
const SECAO_M = {
  leads: m => secaoLeadsMensal(m),
  op_cli: m => listaOps(S.ops.filter(o=>o.autor===m.id&&o.origem!=='mercado').slice(0,6),'Nenhuma ainda.') + linhaQuickOp('cliente'),
  op_mer: m => listaOps(S.ops.filter(o=>o.autor===m.id&&o.origem==='mercado'),'Nenhuma oportunidade de mercado registrada.') + linhaQuickOp('mercado'),
  op_rec: m => { const l=opsRecebidas(m.id); const s=snapshotMensal(m.id); return `<div class="row wrap" style="gap:8px"><span class="pill t-plum">${l.length} recebida${l.length===1?'':'s'} no total</span>${Object.entries(s.porEtapa).filter(([,n])=>n).map(([e,n])=>`<span class="pill ${OP_STATUS_CLS[e]}">${n} ${e.toLowerCase()}</span>`).join('')}</div>`; },
  st_rec: m => { const l=opsRecebidas(m.id).filter(o=>!['Ganha','Perdida'].includes(o.status)); V.fm.stRec=V.fm.stRec||{};
    return l.length? `<div class="tiny muted" style="margin-bottom:6px">Atualize a etapa e descreva o que aconteceu. Ao mudar a etapa, a descrição é obrigatória. No envio, quem encaminhou vê a evolução e um resumo sai nas notícias.</div><div class="mlist">${l.map(o=>{ const f=V.fm.stRec[o.id]||{};
      return `<div class="mli wrap strec"><div class="grow"><b class="small">${esc(o.cliente)} — ${esc(o.titulo)}</b><div class="tiny muted">de ${esc(membro(o.autor).empresa)} · desde ${dtc(o.data)} · hoje: ${o.status}</div></div>
      <select class="inp cmp" style="width:150px" onchange="(V.fm.stRec['${o.id}']=V.fm.stRec['${o.id}']||{}).status=this.value">${OP_ETAPAS.concat(['Perdida']).map(e=>`<option ${(f.status||o.status)===e?'selected':''}>${e}</option>`).join('')}</select>
      <textarea class="inp" rows="2" id="sr_${o.id}" placeholder="O que aconteceu com esta oportunidade neste mês?" oninput="(V.fm.stRec['${o.id}']=V.fm.stRec['${o.id}']||{}).nota=this.value">${esc(f.nota||'')}</textarea></div>`; }).join('')}</div>` : '<div class="small muted">Nenhuma oportunidade recebida em aberto.</div>'; },
  rec_contr: m => { const s=snapshotMensal(m.id); const l=opsRecebidas(m.id).filter(o=>o.status==='Ganha');
    return `<div class="row wrap" style="gap:12px;align-items:flex-end"><div><div class="tiny muted">Pela plataforma (oportunidades ganhas)</div><div style="font-size:20px;font-weight:700">${brl(s.recGanhas)}</div></div>
      <div style="width:220px"><label class="fl">Valor efetivamente contratado (R$)</label><input class="inp" type="number" step="1000" value="${V.fm.rec_contr}" onchange="V.fm.rec_contr=+this.value"></div></div>${l.length?`<div class="tiny muted" style="margin-top:6px">${l.map(o=>esc(o.cliente)+' '+brlK(o.valor)).join(' · ')}</div>`:''}`; },
  rec_encam: m => { const s=snapshotMensal(m.id); const l=S.ops.filter(o=>o.autor===m.id&&o.status==='Ganha');
    return `<div class="row wrap" style="gap:12px;align-items:flex-end"><div><div class="tiny muted">Oportunidades que você encaminhou e viraram contrato</div><div style="font-size:20px;font-weight:700">${brl(s.encGanhas)}</div></div>
      <div style="width:220px"><label class="fl">Valor confirmado (R$)</label><input class="inp" type="number" step="1000" value="${V.fm.rec_encam}" onchange="V.fm.rec_encam=+this.value"></div></div>${l.length?`<div class="tiny muted" style="margin-top:6px">${l.map(o=>esc(o.cliente)+' → '+esc(o.para.map?o.para.map(x=>membro(x).empresa).join(', '):'')+' · '+brlK(o.valor)).join(' | ')}</div>`:''}`; },
  op_perd: m => { const l=opsRecebidas(m.id).concat(S.ops.filter(o=>o.autor===m.id)).filter((o,i,a)=>o.status==='Perdida'&&a.indexOf(o)===i);
    return l.length? `<div class="mlist">${l.map(o=>`<div class="mli"><b class="small grow">${esc(o.cliente)} — ${esc(o.titulo)}</b><input class="inp cmp" style="width:260px" placeholder="Motivo da perda" value="${esc(o.motivoPerda||'')}" onchange="S.ops.find(x=>x.id==='${o.id}').motivoPerda=this.value;save()"></div>`).join('')}</div>` : '<div class="small muted">Nenhuma oportunidade perdida.</div>'; },
  proj: m => { const l=S.projetos.filter(p=>p.status!=='concluído'&&p.membros.some(x=>x.m===m.id));
    return l.length? `<div class="mlist">${l.map(p=>{ const px=p.marcos.find(x=>!x.feito); const f=V.fm.proj[p.id]||{};
      return `<div class="mli wrap"><span class="farol" style="background:${PROJ_STATUS[p.status].cor}" title="CR calculado: ${p.status}"></span><b class="small grow">${esc(p.cliente)} — ${esc(p.titulo)}<div class="tiny muted">${px?`próximo marco: ${esc(px.nome)} · ${dt(px.est)}`:'todos os marcos concluídos'} · ${p.marcos.filter(x=>x.feito).length}/${p.marcos.length} marcos</div></b>
        <select class="inp cmp" style="width:130px" onchange="(V.fm.proj['${p.id}']=V.fm.proj['${p.id}']||{}).sit=this.value">${['','no prazo','atenção','atrasado'].map(o=>`<option value="${o}" ${f.sit===o?'selected':''}>${o||'situação…'}</option>`).join('')}</select>
        <button class="btn sm" onclick="abrirProj('${p.id}')">Marcos</button>
        <textarea class="inp projcom" rows="4" placeholder="Comentário sobre o andamento: o que foi entregue no mês, o que está travando, próximos passos e riscos. Um resumo sai nas notícias." oninput="(V.fm.proj['${p.id}']=V.fm.proj['${p.id}']||{}).obs=this.value">${esc(f.obs||'')}</textarea></div>`; }).join('')}</div>` : '<div class="small muted">Nenhum projeto em andamento com a sua empresa.</div>'; },
  carteira: m => { const l=S.clientes.filter(c=>c.membro===m.id); const n=k=>l.filter(c=>c.situacao===k).length;
    return `<div class="row wrap" style="gap:8px"><span class="pill t-green">${n('ativo')} ativos</span><span class="pill t-gray">${n('inativo')} inativos</span><span class="pill t-teal">${n('prospeccao')} em prospecção</span><button class="btn sm" onclick="minhaCarteira()">Abrir minha carteira</button></div>
      <label class="check" style="border:0;margin-top:8px"><input type="checkbox" ${V.fm.carteiraOk?'checked':''} onchange="V.fm.carteiraOk=this.checked"><span class="tx">Confirmo que a minha carteira está atualizada</span></label>`; },
  perfil: m => `<div class="small">${esc(m.resumo)}</div><div class="spec" style="margin:6px 0">${m.espec.map(s=>`<span class="pill t-gray">${esc(s)}</span>`).join(' ')}</div>
      <div class="qadd"><input class="inp cmp" id="pf_e" value="${esc(m.espec.join(', '))}" placeholder="Especialidades (vírgula)"><button class="btn sm" onclick="const mm=membro(meuMembro());mm.espec=val('pf_e').split(',').map(s=>s.trim()).filter(Boolean);save();render()">Salvar especialidades</button></div>
      <label class="check" style="border:0"><input type="checkbox" ${V.fm.perfilOk?'checked':''} onchange="V.fm.perfilOk=this.checked"><span class="tx">Perfil e especialidades conferidos</span></label>`,
  indic: m => listaOps(S.ops.filter(o=>o.autor===m.id),'Nenhuma indicação ainda.') + linhaQuickOp('mercado'),
  contatos: m => { const l=S.networking.filter(c=>c.dono===m.id);
    return `${l.length?`<div class="small muted" style="margin-bottom:6px">${l.length} contato(s) já registrados.</div>`:''}<div class="qadd"><input class="inp cmp" id="ct_n" placeholder="Nome"><input class="inp cmp" id="ct_e" placeholder="Empresa"><input class="inp cmp" id="ct_c" placeholder="Cargo"><input class="inp cmp" id="ct_m" placeholder="E-mail"><button class="btn sm" onclick="addContatoMensal()">${ICON.plus} Adicionar</button></div>`; },
  encontros: m => { const e=S.encontros.filter(x=>['vi','hh'].includes(x.tipo)&&x.data<HOJE_ISO).sort((a,b)=>b.data.localeCompare(a.data))[0];
    return `${e?`<div class="small" style="margin-bottom:6px">Último encontro: <b>${esc(e.titulo)}</b> (${dt(e.data)})</div>`:''}<div class="row wrap" style="gap:14px">${['sim','não'].map(o=>`<label class="check" style="border:0"><input type="radio" name="fm_part" ${V.fm.participou===o?'checked':''} onchange="V.fm.participou='${o}'"><span class="tx">${o==='sim'?'Participei':'Não participei'}</span></label>`).join('')}
      <label class="check" style="border:0"><input type="checkbox" ${V.fm.interesse?'checked':''} onchange="V.fm.interesse=this.checked"><span class="tx">Quero receber os convites dos próximos encontros</span></label></div>`; },
};
function addOpMensal(origem){
  const c=val('qo_c_'+origem), nec=val('qo_e_'+origem), t=val('qo_t_'+origem), v=+val('qo_v_'+origem)||0;
  if(!c||!nec||t.length<15){ toast('Preencha a empresa, a necessidade e o que foi identificado (uma frase ao menos).'); return; }
  const me=meuMembro(); const cli=S.clientes.find(x=>x.nome===c);
  const o={id:uid('o'),titulo:`${nec}: ${resumo(t,70)}`,cliente:c,cnpj:cli?.cnpj||'',especialidade:nec,descricao:t,valor:v,autor:me,para:'associados',data:HOJE_ISO,status:'Identificada',origem,hist:[{data:HOJE_ISO,quem:me,status:'Identificada',nota:'Registrada na atualização mensal.'}]};
  S.ops.unshift(o); save();
  publicar({tipo:'oportunidade', publico:'associados', titulo:`Oportunidade ${origem==='mercado'?'no mercado':'em cliente'}: ${c} · ${nec}${v?' · '+brlK(v):''}`, texto:`${resumo(t,160)} — identificada por ${membro(me).empresa}.`, ref:{mod:'op',id:o.id}, silencioso:true});
  toast('Oportunidade registrada e publicada nas notícias.'); render();
}
function addContatoMensal(){ if(!val('ct_n')){ toast('Informe o nome.'); return; } S.networking.push({id:uid('n'),nome:val('ct_n'),empresa:val('ct_e'),cargo:val('ct_c'),email:val('ct_m'),fone:'',origem:'indicacao',data:HOJE_ISO,dono:meuMembro(),ultima:HOJE_ISO}); save(); toast('Contato registrado.'); render(); }
function enviarMensal(){
  const m=membro(meuMembro()); const tipo=m.nivel; const f=V.fm;
  if(MENSAL_CAMPOS[tipo].includes('carteira') && !f.carteiraOk){ toast('Confirme que a sua carteira está atualizada (item "Carteira").'); return; }
  if(tipo==='indicado' && !f.perfilOk){ toast('Confira o seu perfil e marque a confirmação.'); return; }
  const faltaLead=validarLeadsMensal(m);
  if(faltaLead.length){ toast(`Falta o relato da evolução de ${faltaLead.length} lead${faltaLead.length>1?'s':''}: ${faltaLead.map(p=>esc(p.empresa)).join(', ')}.`,6000); const el=document.getElementById('lm_'+faltaLead[0].id); if(el){ el.scrollIntoView({block:'center'}); el.focus(); } return; }
  const stR=Object.entries(f.stRec||{}).map(([id,x])=>({o:S.ops.find(o=>o.id===id),...x})).filter(x=>x.o);
  const semNota=stR.filter(x=>x.status && x.status!==x.o.status && (x.nota||'').trim().length<10);
  if(semNota.length){ toast(`Descreva o que aconteceu com ${semNota.map(x=>esc(x.o.cliente)).join(', ')} (mudou de etapa).`,6000); const el=document.getElementById('sr_'+semNota[0].o.id); if(el){ el.scrollIntoView({block:'center'}); el.focus(); } return; }
  const novosRel=gravarLeadsMensal(m);
  /* oportunidades recebidas: aplica etapa + nota e publica um resumo */
  const linhasOp=[]; stR.forEach(x=>{ const mudou=x.status&&x.status!==x.o.status, nota=(x.nota||'').trim(); if(!mudou&&!nota) return;
    if(mudou) x.o.status=x.status; x.o.hist.push({data:HOJE_ISO,quem:m.id,status:x.o.status,nota:nota||'Atualizado na atualização mensal.'});
    linhasOp.push(`${x.o.cliente} (${mudou?'→ ':''}${x.o.status})${nota?': '+resumo(nota,110):''}`); });
  if(linhasOp.length) publicar({tipo:'oportunidade', publico:'associados', titulo:`${m.empresa} atualizou ${linhasOp.length} oportunidade${linhasOp.length>1?'s':''} recebida${linhasOp.length>1?'s':''}`, texto:linhasOp.join(' · '), silencioso:true});
  /* projetos: publica um resumo dos comentários */
  const linhasPj=Object.entries(f.proj||{}).filter(([,v])=>(v.obs||'').trim()||v.sit).map(([pid,v])=>{ const p=S.projetos.find(x=>x.id===pid); return p?`${p.cliente}${v.sit?' ('+v.sit+')':''}${v.obs?': '+resumo(v.obs,120):''}`:''; }).filter(Boolean);
  if(linhasPj.length) publicar({tipo:'projeto', titulo:`${m.empresa}: status dos projetos em ${nomeCiclo(cicloAberto())}`, texto:linhasPj.join(' · '), silencioso:true});
  const antes=bloqueadoMensal(m);
  const dados={...snapshotMensal(m.id), rec_contr:f.rec_contr, rec_encam:f.rec_encam, proj:f.proj, carteiraOk:f.carteiraOk, perfilOk:f.perfilOk, participou:f.participou, interesse:f.interesse, contatosNovos:S.networking.filter(c=>c.dono===m.id&&c.data>=envioDe(cicloAberto())).length, leads:leadsDoMembro(m.id).length, leadsRelatados:novosRel};
  const reg={em:HOJE_ISO, por:S.me, dados, obs:f.obs||''};
  [cicloExigido(), cicloAberto()].forEach(c=>{ S.mensal.resp[c]=S.mensal.resp[c]||{}; if(c===cicloAberto() || !respMensal(m.id,c)) S.mensal.resp[c][m.id]=reg; });
  V.fmEditar=null; V.fm=null; save(); render();
  toast(antes?`<div>✓</div><div><b>Atualização enviada. Acesso liberado!</b><br>O menu completo voltou.</div>`:'<div>✓</div><div><b>Atualização enviada.</b> Obrigado!</div>',6000);
}

/* ---------- painel da coordenação ---------- */
function vMensalAdm(){
  const ciclos=Object.keys(S.mensal.resp).concat([cicloAberto()]).filter((c,i,a)=>a.indexOf(c)===i).sort().reverse();
  const c = V.mAdmCiclo && ciclos.includes(V.mAdmCiclo) ? V.mAdmCiclo : ciclos[0]; V.mAdmCiclo=c;
  const ms=membrosAtivos().sort((a,b)=>['associado','parceiro','indicado'].indexOf(a.nivel)-['associado','parceiro','indicado'].indexOf(b.nivel)||a.empresa.localeCompare(b.empresa));
  const st = m => { if(isentoMensalCiclo(m,c)) return 'isento'; const r=respMensal(m.id,c); if(r) return 'em dia'; return HOJE_ISO>corteDe(c)?'atrasada':'pendente'; };
  const cont=k=>ms.filter(m=>st(m)===k).length; const rs=ms.map(m=>respMensal(m.id,c)).filter(Boolean);
  const soma=k=>rs.reduce((s,r)=>s+(r.dados[k]??r.dados[k==='rec_contr'?'recGanhas':'encGanhas']??0),0);
  const avE=S.mensal.avisos.find(a=>a.ciclo===c&&a.tipo==='envio'), avC=S.mensal.avisos.find(a=>a.ciclo===c&&a.tipo==='corte');
  return `${meuMembro()?`<div class="note teal small row" style="margin-bottom:12px;gap:10px"><span class="grow">A coordenação também responde pela <b>${esc(membro(meuMembro()).empresa)}</b>: a atualização mensal dela é preenchida por você.</span><button class="btn sm" onclick="ir('mensal')">Preencher a da ${esc(membro(meuMembro()).empresa)}</button></div>`:''}<div class="sechead"><div class="h2">Atualização mensal dos membros</div><div class="chips">${ciclos.map(x=>`<button class="chip ${x===c?'on':''}" onclick="V.mAdmCiclo='${x}';render()">${nomeCiclo(x)}</button>`).join('')}</div></div>
  <div class="card pad" style="margin-bottom:14px"><div class="mtl" style="margin:0"><span class="${avE?'ok':''}">${avE?'✓':'○'} ${dt(envioDe(c))} · formulário enviado + 1º aviso${avE?` (${avE.qtd})`:''}</span><span class="ln"></span><span class="${avC?'ok':''}">${avC?'✓':'○'} ${dt(corteDe(c))} · data de corte + último aviso${avC?` (${avC.qtd} pendente${avC.qtd===1?'':'s'})`:''}</span><span class="ln"></span><span>${HOJE_ISO>corteDe(c)?'acesso restrito para quem não enviou':'após o corte: acesso restrito para quem não enviou'}</span></div></div>
  <div class="grid4" style="margin-bottom:14px">
    <div class="card kpi"><div class="l">Enviaram</div><div class="v" style="color:var(--green)">${cont('em dia')}</div><div class="d">de ${ms.length-cont('isento')} obrigados</div></div>
    <div class="card kpi"><div class="l">${HOJE_ISO>corteDe(c)?'Atrasados (acesso restrito)':'Pendentes'}</div><div class="v" style="color:${HOJE_ISO>corteDe(c)?'var(--red)':'var(--amber)'}">${cont('atrasada')+cont('pendente')}</div><div class="d">${cont('isento')} isentos (em integração)</div></div>
    <div class="card kpi"><div class="l">Receita contratada informada</div><div class="v">${brlK(soma('rec_contr'))}</div><div class="d">de oportunidades recebidas</div></div>
    <div class="card kpi"><div class="l">Receita encaminhada à rede</div><div class="v">${brlK(soma('rec_encam'))}</div><div class="d">contratos fechados</div></div></div>
  <div class="card"><div class="tblwrap"><table class="tb"><thead><tr><th>Membro</th><th>Formulário</th><th>Situação</th><th>Enviado em</th><th class="num">Identificadas</th><th class="num">Recebidas</th><th class="num">Receita contratada</th><th></th></tr></thead><tbody>
    ${ms.map(m=>{ const s=st(m), r=respMensal(m.id,c); const exc=(S.mensal.excecao||{})[m.id];
      return `<tr><td><div class="row" style="gap:6px">${avM(m.id,'sm')}<b class="small">${esc(m.empresa)}</b></div></td><td>${tagNivel(m.nivel)}</td>
        <td><span class="pill ${SIT_M[s][1]}">${s==='atrasada'&&exc>=HOJE_ISO?'Atrasada · exceção até '+dtc(exc):SIT_M[s][0]}</span></td><td class="small">${r?dt(r.em):'—'}</td>
        <td class="num">${r?r.dados.identCli+r.dados.identMer:'—'}</td><td class="num">${r?r.dados.recebidas:'—'}</td><td class="num">${r&&m.nivel!=='indicado'?brlK(r.dados.rec_contr??r.dados.recGanhas):'—'}</td>
        <td style="white-space:nowrap">${r?`<button class="btn ghost sm" onclick="verRespostaMensal('${m.id}','${c}')">Ver</button>`:''}${!r&&s!=='isento'?`<button class="btn ghost sm" onclick="lembreteMensal('${m.id}','${c}')">Lembrete</button>`:''}${s==='atrasada'&&c===cicloExigido()&&!(exc>=HOJE_ISO)?`<button class="btn ghost sm" onclick="excecaoMensal('${m.id}')" title="Libera o acesso por 5 dias">Liberar 5 dias</button>`:''}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  <div class="grid2" style="margin-top:16px;align-items:start">
    <div class="card pad"><div class="h2" style="margin-bottom:10px">Formulário por tipo</div>${Object.entries(MENSAL_CAMPOS).map(([t,l])=>`<div style="margin-bottom:10px">${tagNivel(t)}<ol class="small" style="margin:6px 0 0;padding-left:20px">${l.map(k=>`<li>${CAMPO_NOME[k]}</li>`).join('')}</ol></div>`).join('')}</div>
    <div class="card pad"><div class="h2" style="margin-bottom:10px">Regras do ciclo</div><div class="fgrid">
      <div><label class="fl">Dia do envio e do 1º aviso</label><input class="inp" type="number" min="1" max="28" value="${cfgM().diaEnvio}" onchange="cfgM().diaEnvio=+this.value;save();render()"></div>
      <div><label class="fl">Dia de corte e do último aviso</label><input class="inp" type="number" min="1" max="28" value="${cfgM().diaCorte}" onchange="cfgM().diaCorte=+this.value;save();render()"></div>
      <div class="full small muted">Quem não enviar até o dia de corte fica, a partir do dia seguinte, só com o que um <b>indicado</b> acompanha (${MODULOS.filter(x=>S.acesso[x.id]?.indicado).map(x=>x.curto).join(', ')}), mais o próprio formulário. O acesso volta assim que a atualização é enviada. Membros em integração ficam isentos até concluírem os primeiros passos.</div></div>
      <hr class="sep"><div class="h3" style="margin-bottom:6px">Avisos disparados</div>${S.mensal.avisos.slice().reverse().map(a=>`<div class="small" style="padding:3px 0">${ICON.mail} ${dt(a.em)} · ${a.tipo==='envio'?'1º aviso':'último aviso'} de ${nomeCiclo(a.ciclo)} · ${a.qtd} membro${a.qtd===1?'':'s'} + grupo de WhatsApp</div>`).join('')||'<div class="small muted">Nenhum ainda.</div>'}</div></div>`;
}
function verRespostaMensal(mid,c){ const m=membro(mid), r=respMensal(mid,c);
  const pj=Object.entries(r.dados.proj||{}).filter(([,v])=>v.sit||v.obs);
  modal(`${esc(m.empresa)} · ${nomeCiclo(c)}`, `<div class="small muted" style="margin-bottom:10px">Enviado em ${dt(r.em)} por ${esc(usuario(r.por)?.nome||'—')}</div><div class="grid2" style="gap:10px">${resumoResposta(r,m.nivel)}</div>
    ${pj.length?`<hr class="sep"><div class="h3" style="margin-bottom:6px">Projetos</div>${pj.map(([pid,v])=>{const p=S.projetos.find(x=>x.id===pid);return `<div class="small">• <b>${esc(p?.cliente||'')}</b>: ${esc(v.sit||'')} ${v.obs?'— '+esc(v.obs):''}</div>`;}).join('')}`:''}
    ${r.obs?`<hr class="sep"><div class="h3">Observações</div><div class="small">${esc(r.obs)}</div>`:''}`, `<button class="btn pri" onclick="fecharModal()">Fechar</button>`); }
function lembreteMensal(mid,c){ const m=membro(mid); S.disparos.unshift({id:uid('d'),ts:Date.now(),data:HOJE_ISO,canal:'email',para:m.contatos.map(x=>`${x.nome} <${x.email}>`).join(', '),assunto:`[Orchestra] Lembrete: atualização mensal de ${nomeCiclo(c)}`,corpo:`Olá! Ainda não recebemos a atualização mensal de ${nomeCiclo(c)} da ${m.empresa}. Prazo: ${dt(corteDe(c))}. Depois do corte, o acesso aos dados fica restrito até o envio.`}); save(); toast(`Lembrete enviado para ${esc(m.empresa)}.`); }
function excecaoMensal(mid){ (S.mensal.excecao=S.mensal.excecao||{})[mid]=addDias(HOJE_ISO,5); save(); render(); toast(`Acesso de ${esc(membro(mid).empresa)} liberado por 5 dias.`); }
