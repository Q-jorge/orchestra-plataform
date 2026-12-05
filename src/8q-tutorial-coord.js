
/* =====================================================================
   PRIMEIROS PASSOS DA COORDENAÇÃO — o plano de implantação dentro do app.
   13 passos, 1 por semana (pausa de fim de ano entre o 9 e o 10), cada um
   aprovado num check de 45 min (sexta). As tarefas se conferem sozinhas
   pelo que está cadastrado; as que dependem de algo fora do app são
   marcadas à mão.
   S.tutCoord = {flags:{tarefaId:dataISO}, checks:{passoId:[{data, participantes, demo, pendencias, decisoes, proximo, resultado}]}}
   ===================================================================== */
const _assoc = () => membrosAtivos().filter(m=>m.nivel==='associado');
const _anoQueVem = () => String(HOJE.getFullYear()+1);
const _em12m = d => d>=HOJE_ISO && d<=addDias(HOJE_ISO,365);
const okDet = (ok, det) => ({ok:!!ok, det});
const TUT_COORD = [
  {id:'base', nome:'Montagem da base', semana:'Passo 1 · Semana 1', ini:'2026-10-19', fim:'2026-10-23',
    objetivo:'Deixar os acessos e o login prontos. Nada ainda é aberto aos associados.',
    pronto:'A coordenação entra com o próprio e-mail e a matriz de acesso está confirmada.',
    tarefas:[
      {id:'e4', nome:'Matriz de acesso confirmada (associado, parceiro, indicado)', ir:"ir('config')", manual:true},
      {id:'e5', nome:'Login por pessoa e banco de dados central funcionando', manual:true, fora:true},
    ]},
  {id:'associados', nome:'Associados envolvidos', semana:'Passo 2 · Semana 2', ini:'2026-10-26', fim:'2026-10-30',
    objetivo:'Saber quem faz parte da primeira leva e deixar cada empresa pronta para entrar.',
    pronto:'Todos os associados aparecem em Expertises e o mapa de especialidades mostra as lacunas da rede.',
    tarefas:[
      {id:'a1', nome:'Associados da primeira leva cadastrados', ir:"ir('expertises')", auto:()=>{ const a=_assoc(); return okDet(a.length>=2, `${a.length}: ${a.map(m=>m.empresa).join(', ')}`); }},
      {id:'a2', nome:'Perfil completo: especialidades, logo e contato com e-mail', ir:"ir('expertises')", auto:()=>{ const f=_assoc().filter(m=>!m.logo||!m.espec.filter(e=>e!=='—').length||!(m.contatos[0]&&m.contatos[0].email)); return okDet(!f.length, f.length?`incompletos: ${f.map(m=>m.empresa+(m.logo?'':' (logo)')).join(', ')}`:'todos completos'); }},
      {id:'a3', nome:'Usuário de acesso para cada empresa', ir:"ir('expertises')", auto:()=>{ const f=_assoc().filter(m=>!S.usuarios.some(u=>u.membro===m.id)); return okDet(!f.length, f.length?'sem usuário: '+f.map(m=>m.empresa).join(', '):'todas com usuário'); }},
      {id:'a4', nome:'Termo de adesão e regra de uso dos dados (LGPD) revisados pelo Jurídico', manual:true, fora:true},
    ]},
  {id:'calendario', nome:'Calendário de encontros', semana:'Passo 3 · Semana 3', ini:'2026-11-02', fim:'2026-11-06',
    objetivo:'Colocar o ano inteiro de encontros na agenda, com a confirmação de presença aberta.',
    pronto:'A agenda do ano está na plataforma e o próximo encontro já recebe confirmações.',
    tarefas:[
      {id:'c1', nome:'Planejamento Estratégico do próximo ano marcado', ir:"ir('agenda')", auto:()=>{ const e=S.encontros.find(x=>x.tipo==='pe'&&x.data.startsWith(_anoQueVem())); return okDet(e, e?`${dt(e.data)} · ${e.local}`:'não marcado'); }},
      {id:'c2', nome:'6 happy hours nos próximos 12 meses (3 SP, 3 POA)', ir:"ir('agenda')", auto:()=>{ const h=S.encontros.filter(x=>x.tipo==='hh'&&_em12m(x.data)); const sp=h.filter(x=>/paulo|sp/i.test(x.cidade+x.titulo)).length; return okDet(h.length>=6, `${h.length} marcados (${sp} SP, ${h.length-sp} POA)`); }},
      {id:'c3', nome:'12 encontros mensais nos próximos 12 meses', ir:"ir('agenda')", gerar:true, auto:()=>{ const n=S.encontros.filter(x=>x.tipo==='vi'&&_em12m(x.data)).length; return okDet(n>=12, `${n} de 12`); }},
      {id:'c4', nome:'Pauta padrão do encontro mensal revisada', ir:"ir('config')", manual:true},
      {id:'c5', nome:'Confirmação de presença aberta no próximo encontro', ir:"ir('agenda')", auto:()=>{ const e=S.encontros.filter(x=>TEM_RSVP(x)&&x.data>=HOJE_ISO).sort((a,b)=>a.data.localeCompare(b.data))[0]; return okDet(e, e?`${e.titulo} (${dt(e.data)}): ${statusRsvp(e).vou.length} confirmados`:'sem encontro futuro'); }},
    ]},
  {id:'noticias', nome:'Montagem que permite consumir as notícias', semana:'Passo 4 · Semana 4', ini:'2026-11-09', fim:'2026-11-13',
    objetivo:'A Em sintonia no ar, com cada notícia indo por e-mail e WhatsApp. Ao fim deste passo, os associados entram.',
    pronto:'Os associados entram com o próprio e-mail, leem a revista e recebem as notícias no e-mail e no WhatsApp.',
    tarefas:[
      {id:'n1', nome:'Grupo de WhatsApp e lista de e-mail configurados', ir:"ir('config')", auto:()=>okDet(S.config.whatsGrupo&&S.config.emailLista, `${S.config.whatsGrupo||'—'} · ${S.config.emailLista||'—'}`)},
      {id:'n2', nome:'Disparador de e-mail ativo', ir:"ir('config')", auto:()=>{ const d=S.config.disparador||{}; return okDet(d.ativo, d.ativo?`${d.provedor} · ${d.remetente}`:'não cadastrado'); }},
      {id:'n3', nome:'Primeiras notícias da coordenação: boas-vindas, estrutura e calendário', ir:"ir('novidades');setTimeout(novaNews,50)", auto:()=>{ const n=S.news.filter(x=>x.autor==='u0'&&x.data>=TUT_COORD[0].ini).length; return okDet(n>=3, `${n} de 3 publicadas desde o início da implantação`); }},
      {id:'n4', nome:'Acesso liberado aos associados (convite com o link)', manual:true, fora:true},
    ]},
  {id:'carteira', nome:'Carteira de clientes', semana:'Passo 5 · Semana 5', ini:'2026-11-16', fim:'2026-11-20',
    objetivo:'Cada associado compartilha a carteira de clientes ativos (nome, CNPJ, tipo).', pronto:'Todos os associados com a carteira de clientes ativos.',
    tarefas:[
      {id:'k1', nome:'Modelo de planilha enviado aos associados', manual:true, fora:true},
      {id:'k2', nome:'Associados com carteira de clientes ativos', ir:"ir('clientes')", auto:()=>{ const a=_assoc(), f=a.filter(m=>!S.clientes.some(c=>c.membro===m.id&&c.situacao==='ativo')); return okDet(!f.length, `${a.length-f.length} de ${a.length}${f.length?' · faltam: '+f.map(m=>m.empresa).join(', '):''}`); }},
    ]},
  {id:'oportunidades', nome:'Oportunidades', semana:'Passo 6 · Semana 6', ini:'2026-11-23', fim:'2026-11-27',
    objetivo:'Os associados passam a registrar e encaminhar oportunidades entre si.', pronto:'Ao menos uma oportunidade registrada por associado.',
    tarefas:[
      {id:'o1', nome:'Ao menos uma oportunidade por associado', ir:"ir('novidades')", auto:()=>{ const a=_assoc(), f=a.filter(m=>!S.ops.some(o=>o.autor===m.id)); return okDet(!f.length, `${a.length-f.length} de ${a.length}${f.length?' · faltam: '+f.map(m=>m.empresa).join(', '):''}`); }},
    ]},
  {id:'prospeccao', nome:'Prospecção e networking', semana:'Passo 7 · Semana 7', ini:'2026-11-30', fim:'2026-12-04',
    objetivo:'O funil de prospecção da Orchestra com os relatos de evolução de cada lead.', pronto:'Prospecções em curso cadastradas, cada uma com relato.',
    tarefas:[
      {id:'g1', nome:'Prospecções em curso cadastradas', ir:"ir('prospeccao')", auto:()=>{ const n=S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa)).length; return okDet(n>0, `${n} abertas`); }},
      {id:'g2', nome:'Todas as prospecções abertas com relato de evolução', ir:"ir('prospeccao')", auto:()=>{ const l=S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa)), f=l.filter(p=>!(p.relatos||[]).length); return okDet(!f.length, f.length?'sem relato: '+f.map(p=>p.empresa).join(', '):'todas com relato'); }},
    ]},
  {id:'projetos', nome:'Projetos e contratos', semana:'Passo 8 · Semana 8', ini:'2026-12-07', fim:'2026-12-11',
    objetivo:'Os projetos da órbita Orchestra no PAA, com líder, marcos e o contato do contratante para o NPS.', pronto:'Projetos vigentes com marcos e líder.',
    tarefas:[
      {id:'j1', nome:'Projetos ativos com líder e marcos', ir:"ir('projetos')", auto:()=>{ const a=S.projetos.filter(p=>p.status!=='concluído'), f=a.filter(p=>!p.marcos.length); return okDet(a.length&&!f.length, `${a.length} ativos${f.length?' · sem marcos: '+f.map(p=>p.cliente).join(', '):''}`); }},
      {id:'j2', nome:'Contato do contratante cadastrado (pesquisa NPS)', ir:"ir('projetos')", auto:()=>{ const a=S.projetos.filter(p=>p.status!=='concluído'), f=a.filter(p=>!(p.contato&&p.contato.email)); return okDet(!f.length, f.length?'sem contato: '+f.map(p=>p.cliente).join(', '):'todos com contato'); }},
    ]},
  {id:'mensal', nome:'Atualização mensal', semana:'Passo 9 · Semana 9', ini:'2026-12-14', fim:'2026-12-18',
    objetivo:'O formulário mensal por tipo de membro, com os avisos dos dias 1 e 5 e as pendências ao entrar.', pronto:'Encontro de dezembro conduzido pela plataforma.',
    tarefas:[
      {id:'m1', nome:'Dias de envio e de corte definidos', ir:"ir('mensalAdm')", auto:()=>okDet(cfgM().diaEnvio&&cfgM().diaCorte, `envio dia ${cfgM().diaEnvio} · corte dia ${cfgM().diaCorte}`)},
      {id:'m2', nome:'Encontro mensal conduzido pela plataforma (pauta, presença e avaliação)', ir:"ir('agenda')", manual:true},
    ]},
  {id:'estrutura', nome:'Estrutura da Orchestra', semana:'Passo 10 · Semana 10', ini:'2027-01-11', fim:'2027-01-15',
    objetivo:'Definir quem conduz a Orchestra: Maestro, áreas e os indicadores de cada área.',
    pronto:'A Estrutura da Orchestra aparece na plataforma com os nomes de verdade.',
    tarefas:[
      {id:'e1', nome:'Maestro com responsável definido', ir:"ir('estrutura')", auto:()=>{ const m=S.estrutura.nos.find(n=>n.maestro); return okDet(m&&m.resp, m&&m.resp?usuario(m.resp)?.nome:'sem responsável'); }},
      {id:'e2', nome:'Áreas com responsável (ou assumidas como vagas)', ir:"ir('estrutura')", vagaFlag:true, auto:()=>{ const a=S.estrutura.nos.filter(n=>!n.maestro), v=a.filter(n=>!n.resp); return okDet(!v.length||S.tutCoord.flags.e2_vagas, `${a.length-v.length} de ${a.length} com responsável${v.length?' · vaga: '+v.map(n=>n.nome).join(', '):''}`); }},
      {id:'e3', nome:'Indicadores com meta em todas as áreas (até 5 por área)', ir:"ir('estrutura')", auto:()=>{ const f=S.estrutura.nos.filter(n=>!n.inds.length||n.inds.some(i=>i.meta==null||i.meta==='')); return okDet(!f.length, f.length?'faltam: '+f.map(n=>n.nome).join(', '):'todas as áreas com meta'); }},
    ]},
  {id:'parceiros', nome:'Parceiros e indicados', semana:'Passo 11 · Semana 11', ini:'2027-01-18', fim:'2027-01-22',
    objetivo:'Parceiros e indicados entram, com as prospecções e os projetos de que participam.', pronto:'Parceiros e indicados com acesso e primeiros passos concluídos.',
    tarefas:[
      {id:'pi1', nome:'Parceiros e indicados com primeiros passos concluídos', ir:"ir('config')", auto:()=>{ const l=membrosAtivos().filter(m=>m.nivel!=='associado'), f=l.filter(m=>!onbCompleto(m)); return okDet(!f.length, `${l.length-f.length} de ${l.length}${f.length?' · em integração: '+f.map(m=>m.empresa).join(', '):''}`); }},
    ]},
  {id:'campanhas', nome:'Campanhas e eventos', semana:'Passo 12 · Semana 12', ini:'2027-01-25', fim:'2027-01-29',
    objetivo:'As campanhas e os eventos do ano cadastrados, com as peças postadas.', pronto:'Campanhas e eventos do ano na plataforma.',
    tarefas:[
      {id:'h1', nome:'Campanhas do ano cadastradas', ir:"ir('campanhas')", auto:()=>{ const n=S.campanhas.filter(c=>c.fim>=HOJE_ISO).length; return okDet(n>0, `${n} em curso ou planejadas`); }},
      {id:'h2', nome:'Eventos futuros com timeline', ir:"ir('eventos')", auto:()=>{ const n=S.eventos.filter(v=>v.data>=HOJE_ISO).length; return okDet(n>0, `${n} marcados`); }},
    ]},
  {id:'resultados', nome:'Resultados e painéis', semana:'Passo 13 · Semana 13', ini:'2027-02-01', fim:'2027-02-05',
    objetivo:'Os resultados da rede e o painel particular de cada associado com dados reais.', pronto:'Cada associado vê o seu painel.',
    tarefas:[
      {id:'r1', nome:'Indicadores das áreas com dado (nenhum em branco)', ir:"ir('estrutura')", auto:()=>{ const f=S.estrutura.nos.flatMap(n=>n.inds.map(valorInd).filter(v=>v.real==null).map(()=>n.nome)); return okDet(!f.length, f.length?`${f.length} sem dado em: ${[...new Set(f)].join(', ')}`:'todos com dado'); }},
      {id:'r2', nome:'Cada associado conferiu o seu painel', manual:true},
    ]},
];
function normalizaTutCoord(){ if(!S.tutCoord) S.tutCoord={flags:{},checks:{}};
  // ordem de 13 passos: o check da antiga 'Montagem da estrutura' (semana 1) passa a valer para a Montagem da base
  if(!S.tutCoord.ordem13){ const c=S.tutCoord.checks; if(c.estrutura&&!c.base){ c.base=c.estrutura; delete c.estrutura; } S.tutCoord.ordem13=true; } }
const passoAprovado = p => (S.tutCoord.checks[p.id]||[]).some(c=>c.resultado==='aprovado');
const passoAtual = () => TUT_COORD.find(p=>!passoAprovado(p));
function tarefaOk(t){ if(t.manual) return okDet(S.tutCoord.flags[t.id], S.tutCoord.flags[t.id]?`marcado em ${dt(S.tutCoord.flags[t.id])}`:(t.fora?'feito fora do app: marque quando estiver pronto':'marque quando estiver conferido')); try{ return t.auto(); }catch(e){ return okDet(false,'—'); } }
const tarefasAbertas = p => p.tarefas.filter(t=>!tarefaOk(t).ok);
/* manual em PDF (docs/manual_coord.py): uma página por passo; o mapa vem do gerador */
const DOC_MANUAL_COORD = 'manual/Manual-Coordenacao-Orchestra.pdf';
const MANUAL_COORD_PAG = {base:3, associados:4, calendario:5, noticias:6, carteira:7, oportunidades:8, prospeccao:9, projetos:10, mensal:11, estrutura:12, parceiros:13, campanhas:14, resultados:15};
function abrirManualCoord(pid){ const p=pid&&MANUAL_COORD_PAG[pid]; window.open(DOC_MANUAL_COORD+(p?'#page='+p:''),'_blank','noopener'); }
function vTutCoord(){
  normalizaTutCoord();
  const feitos=TUT_COORD.filter(passoAprovado).length, total=TUT_COORD.length, atual=passoAtual();
  const aberto = V.tcAberto || (atual&&atual.id);
  const card=(p,i)=>{ const ok=passoAprovado(p), cur=atual&&atual.id===p.id, futuro=!ok&&!cur, ab=aberto===p.id; const chk=S.tutCoord.checks[p.id]||[]; const abertas=tarefasAbertas(p);
    const atras = cur && HOJE_ISO>p.fim;
    return `<div class="card tstep ${ok?'ok':''} ${cur?'cur':''} ${futuro?'fut':''}">
      <div class="tsh" onclick="V.tcAberto=${ab?'null':`'${p.id}'`};render()"><span class="tnum">${ok?'✓':i+1}</span><div class="grow"><div class="h3">${esc(p.nome)}</div>
        <div class="tiny muted">${p.semana} · ${dt(p.ini)} a ${dt(p.fim)} · ${ok?`aprovado no check de ${dt(chk.find(c=>c.resultado==='aprovado').data)}`:cur?`passo atual · ${p.tarefas.length-abertas.length} de ${p.tarefas.length} tarefas · check em ${dt(p.fim)}${atras?' <b style="color:var(--red)">(atrasado)</b>':''}`:'abre depois do check do passo anterior'}</div></div>
        <span class="muted small">${ab?'▴':'▾'}</span></div>
      ${ab?`<div class="tsb"><div class="row" style="gap:10px;align-items:flex-start;margin-bottom:10px"><div class="small grow" style="color:var(--ink2)">${esc(p.objetivo)}</div><button class="btn ghost sm" title="Abre o manual da coordenação na página deste passo" onclick="event.stopPropagation();abrirManualCoord('${p.id}')">📘 Instrução completa</button></div>
        <div class="tclist">${p.tarefas.map(t=>{ const r=tarefaOk(t);
          return `<div class="tcitem ${r.ok?'ok':''}"><span class="tcck">${t.manual?`<input type="checkbox" ${r.ok?'checked':''} onchange="marcarTarefaCoord('${t.id}',this.checked)" title="Marcar">`:(r.ok?'✓':'○')}</span>
            <div class="grow"><div class="small"><b>${esc(t.nome)}</b> ${t.manual?'<span class="tag t-gray">manual</span>':'<span class="tag t-teal">automático</span>'}</div><div class="tiny muted">${esc(r.det||'')}</div>
            ${t.vagaFlag&&S.estrutura.nos.some(n=>!n.maestro&&!n.resp)?`<label class="tiny" style="display:inline-flex;gap:5px;margin-top:3px"><input type="checkbox" ${S.tutCoord.flags.e2_vagas?'checked':''} onchange="marcarTarefaCoord('e2_vagas',this.checked)"> manter as áreas vagas por enquanto</label>`:''}</div>
            ${t.gerar&&!r.ok?`<button class="btn sm" onclick="gerarCalendarioProx()">Gerar sugestão do calendário</button>`:''}${t.ir?`<button class="btn ghost sm" onclick="${t.ir}">Abrir ${ICON.arrow}</button>`:''}</div>`; }).join('')}</div>
        <div class="tiny" style="margin-top:10px"><b>Pronto quando:</b> ${esc(p.pronto)}</div>
        ${chk.length?`<div class="tchist"><div class="tiny muted" style="margin-bottom:4px">Checks registrados</div>${chk.map((c,ci)=>`<div class="small tchk" onclick="verCheck('${p.id}',${ci})" title="Abrir o registro completo"><span class="pill ${c.resultado==='aprovado'?'t-green':'t-amber'}">${c.resultado==='aprovado'?'aprovado':'não fechou'}</span> <b>${dt(c.data)}</b>${c.decisoes?' · decisões: '+esc(resumo(c.decisoes,120)):''}${c.pendencias?' · pendências: '+esc(resumo(c.pendencias,90)):''} <span class="muted">· abrir ${ICON.arrow}</span></div>`).join('')}</div>`:''}
        ${cur?`<div class="tfoot"><span class="tiny muted grow">${abertas.length?`${abertas.length} tarefa${abertas.length>1?'s':''} em aberto.`:'Todas as tarefas prontas.'}</span><button class="btn pri" onclick="registrarCheck('${p.id}')">Registrar o check de 45 min</button></div>`:''}</div>`:''}</div>`; };
  return `<div class="tut" style="max-width:920px">
    <div class="card pad thero"><div class="row wrap" style="gap:16px">
      <div class="ring" style="--p:${feitos/total*100}"><span>${feitos}/${total}</span></div>
      <div class="grow"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.75">Primeiros passos · Coordenação</div>
        <div style="font-size:21px;font-weight:700;margin:2px 0 4px">${atual?`Agora: ${esc(atual.nome)}`:'Implantação concluída'}</div>
        <div class="small" style="opacity:.85">${atual?`${atual.semana}. Um passo por semana, aprovado no check de 45 minutos de sexta. O próximo check é em <b>${dt(atual.fim)}</b>.`:'Todos os passos aprovados. Em fevereiro, a rede fecha o primeiro ciclo completo sozinha.'}</div></div></div>
      <div class="small" style="margin-top:12px;opacity:.85"><button class="btn sm" style="float:right;margin-left:10px" onclick="abrirManualCoord()">📘 Manual da coordenação</button>Pauta fixa do check: demonstração do passo (15 min) · pendências do anterior (10) · decisões (10) · próximo passo (10).</div></div>
    ${TUT_COORD.map(card).join('')}</div>`;
}
function marcarTarefaCoord(id,v){ if(v) S.tutCoord.flags[id]=HOJE_ISO; else delete S.tutCoord.flags[id]; save(); render(); }
function verCheck(pid, ci){
  const p=TUT_COORD.find(x=>x.id===pid), c=S.tutCoord.checks[pid][ci], prox=TUT_COORD[TUT_COORD.indexOf(p)+1];
  const bl=(t,v)=>`<div style="margin-bottom:12px"><div class="fl">${t}</div><div class="small" style="white-space:pre-wrap">${v?esc(v):'<span class="muted">—</span>'}</div></div>`;
  modal(`Check de 45 min — ${esc(p.nome)}`, `
    <div class="row wrap" style="gap:8px;margin-bottom:14px"><span class="pill ${c.resultado==='aprovado'?'t-green':'t-amber'}">${c.resultado==='aprovado'?'aprovado':'não fechou'}</span><b>${dt(c.data)}</b><span class="muted small">${p.semana}</span>${c.editado?`<span class="tiny muted">· corrigido em ${dt(c.editado)}</span>`:''}</div>
    ${bl('Participantes',c.participantes)}${bl('1 · O que foi demonstrado',c.demo)}${bl('2 · Pendências do passo anterior',c.pendencias)}${bl('3 · Decisões',c.decisoes)}${bl(`4 · Próximo passo${prox?': '+esc(prox.nome):''}`,c.proximo)}
    ${(c.abertas||[]).length?bl('Tarefas em aberto no dia do check',c.abertas.join('; ')):''}`,
    `<button class="btn" onclick="fecharModal()">Fechar</button><button class="btn pri" onclick="registrarCheck('${pid}',${ci})">Corrigir o registro</button>`,'wide');
}
function registrarCheck(pid, ci){
  const p=TUT_COORD.find(x=>x.id===pid); const ed=ci!=null?S.tutCoord.checks[pid][ci]:null; const v=k=>ed?esc(ed[k]||''):''; const ab=tarefasAbertas(p); const prox=TUT_COORD[TUT_COORD.indexOf(p)+1];
  modal(`Check de 45 min — ${esc(p.nome)}`, `
    <div class="note ${ab.length?'':'teal'} small" style="margin-bottom:12px">${ab.length?`<b>${ab.length} tarefa${ab.length>1?'s':''} em aberto:</b> ${ab.map(t=>esc(t.nome)).join('; ')}. Se não fechar, registre "não fechou" e o passo continua na semana seguinte.`:'Todas as tarefas do passo estão prontas.'}</div>
    <div class="fgrid">
      <div><label class="fl">Data do check</label><input class="inp" type="date" id="ck_d" value="${ed?ed.data:(HOJE_ISO<p.fim?HOJE_ISO:p.fim)}"></div>
      <div><label class="fl">Participantes</label><input class="inp" id="ck_p" value="${v('participantes')}" placeholder="Maestro, responsável da área, quem constrói"></div>
      <div class="full"><label class="fl">1 · O que foi demonstrado (15 min)</label><textarea class="inp" id="ck_demo" rows="2">${v('demo')}</textarea></div>
      <div class="full"><label class="fl">2 · Pendências do passo anterior (10 min)</label><textarea class="inp" id="ck_pend" rows="2">${v('pendencias')}</textarea></div>
      <div class="full"><label class="fl">3 · Decisões (10 min)</label><textarea class="inp" id="ck_dec" rows="2">${v('decisoes')}</textarea></div>
      <div class="full"><label class="fl">4 · Próximo passo${prox?`: ${esc(prox.nome)}`:''} (10 min) — o que a coordenação e os associados trazem</label><textarea class="inp" id="ck_prox" rows="2">${v('proximo')}</textarea></div></div>`,
    ed?`<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="corrigirCheck('${pid}',${ci})">Salvar correção</button>`:`<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="salvarCheck('${pid}','nao')">Não fechou</button><button class="btn pri" onclick="salvarCheck('${pid}','aprovado')">Aprovar o passo</button>`,'wide');
}
function corrigirCheck(pid, ci){
  Object.assign(S.tutCoord.checks[pid][ci], {data:val('ck_d')||S.tutCoord.checks[pid][ci].data, participantes:val('ck_p'), demo:val('ck_demo'), pendencias:val('ck_pend'), decisoes:val('ck_dec'), proximo:val('ck_prox'), editado:HOJE_ISO});
  save(); render(); verCheck(pid, ci); toast('Registro do check corrigido.');
}
function salvarCheck(pid, res){
  const p=TUT_COORD.find(x=>x.id===pid); const ab=tarefasAbertas(p);
  if(res==='aprovado' && ab.length && !confirm(`Ainda há ${ab.length} tarefa(s) em aberto. Aprovar o passo mesmo assim?`)) return;
  const c={data:val('ck_d')||HOJE_ISO, participantes:val('ck_p'), demo:val('ck_demo'), pendencias:val('ck_pend'), decisoes:val('ck_dec'), proximo:val('ck_prox'), resultado:res==='aprovado'?'aprovado':'não fechou', abertas:ab.map(t=>t.nome)};
  (S.tutCoord.checks[pid]=S.tutCoord.checks[pid]||[]).push(c); save();
  const i=TUT_COORD.indexOf(p);
  if(res==='aprovado' && i>=3) publicar({tipo:'comunidade', titulo:`Construção da plataforma: ${p.nome} concluído`, texto:`${p.semana}. ${c.decisoes?'Decisões: '+resumo(c.decisoes,140)+' ':''}${TUT_COORD[i+1]?'Próximo passo: '+TUT_COORD[i+1].nome+'.':''}`, silencioso:true});
  fecharModal(); V.tcAberto=null; render();
  toast(res==='aprovado'?`<div>✓</div><div><b>${esc(p.nome)}</b> aprovado.${TUT_COORD[i+1]?`<br>Próximo passo: ${esc(TUT_COORD[i+1].nome)}.`:''}</div>`:'Check registrado. O passo continua na semana seguinte.',5000);
}
/* sugestão de calendário para os próximos 12 meses: encontros mensais (última terça), happy hours (SP/POA alternados) e o PE */
function gerarCalendarioProx(){
  normalizaPadroes(); let n=0;
  padroes().filter(p=>p.tipo!=='rg').forEach(p=>{ n+=aplicarPadrao(p.id,true).criados; });
  save(); render(); toast(`${n} encontro${n===1?'':'s'} gerado${n===1?'':'s'} pelo padrão na Agenda Orchestra. Ajuste o padrão em Agenda Orchestra › ⚙ Padrões.`);
}
