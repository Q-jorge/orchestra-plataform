
/* =====================================================================
   K — FECHAMENTO DE ETAPA: ao concluir cada marco, quem executa posta o
   status da etapa (entregáveis, resultados, positivos, pontos de atenção)
   e uma pesquisa NPS vai para o contratante.
   m.relato = {entregaveis, resultados, positivos, atencao, por, em}
   S.nps = [{id, proj, marco, para:{nome,cargo,email}, status:'a enviar'|'enviada'|'respondida', enviadoEm, nota, comentario, respEm}]
   ===================================================================== */
const CONTRATANTES = {
  p1:{nome:'Renato Kuhn', cargo:'Diretor financeiro', email:'renato@campobom.example'},
  p2:{nome:'Paulo Becker', cargo:'Sócio-diretor', email:'paulo@alvorada.example'},
  p3:{nome:'Ana Paula Ritter', cargo:'Controller', email:'anapaula@sulcred.example'},
  p4:{nome:'Cláudia Moraes', cargo:'Diretora de enfermagem', email:'claudia@santaclara.example'},
  p5:{nome:'Rogério Lima', cargo:'Diretor comercial', email:'rogerio@farmavida.example'},
  p6:{nome:'Sandra Vogel', cargo:'Gerente da qualidade', email:'sandra@unimetal.example'},
  p7:{nome:'Élio Schmidt', cargo:'Presidente', email:'elio@valeverde.example'},
  p8:{nome:'Márcio Tanaka', cargo:'Gerente industrial', email:'marcio@eletrodelta.example'},
};
function normalizaEtapas(){
  S.projetos.forEach(p=>{ if(!p.contato) p.contato = CONTRATANTES[p.id] ? {...CONTRATANTES[p.id]} : {nome:'',cargo:'',email:''}; });
  if(S.nps) return;
  S.nps=[]; const notas=[10,9,8,10,9,7,9,10,6,9,8,10]; let k=0;
  S.projetos.forEach(p=>p.marcos.filter(m=>m.feito).forEach(m=>{
    const q=m.feitoEm||m.est;
    if(!m.relato) m.relato={entregaveis:`${m.nome}: entregue e validado com o cliente.`, resultados:'Etapa concluída dentro do escopo combinado.', positivos:'Boa participação da equipe do cliente.', atencao: k%3===0?'Agenda da diretoria para as validações está apertada.':'', por:m.resp, em:q};
    const recente = diasEntre(q,HOJE_ISO) < 12;
    S.nps.push(recente ? {id:uid('np'),proj:p.id,marco:m.id,para:{...p.contato},status:'enviada',enviadoEm:q}
      : {id:uid('np'),proj:p.id,marco:m.id,para:{...p.contato},status:'respondida',enviadoEm:q,nota:notas[k%notas.length],comentario:['Equipe muito preparada.','Cumpriu o combinado.','Poderia ter comunicado antes o ajuste de prazo.','Excelente condução.','Material muito claro.'][k%5],respEm:addDias(q,2)});
    k++;
  }));
}
function npsCalc(lista){ const r=lista.filter(x=>x.status==='respondida'); if(!r.length) return {score:null,n:0};
  const pro=r.filter(x=>x.nota>=9).length, det=r.filter(x=>x.nota<=6).length; return {score:Math.round((pro-det)/r.length*100), n:r.length, pro, det}; }
const npsDoProj = p => npsCalc(S.nps.filter(x=>x.proj===p.id));
const npsDoMarco = m => S.nps.filter(x=>x.marco===m.id).slice(-1)[0];
const corNps = s => s===null?'var(--ink3)':s>=75?'var(--green)':s>=50?'var(--teal)':s>=0?'var(--yellow)':'var(--red)';
const podeConcluirMarco = (p,m) => podeEditarProj(p) || m.resp===meuMembro();
function chipNps(r){
  if(!r) return '';
  if(r.status==='respondida'){ const c=r.nota>=9?'t-green':r.nota>=7?'t-yellow':'t-red'; return `<span class="pill ${c}" title="${esc(r.comentario||'')}">NPS ${r.nota} · ${r.nota>=9?'promotor':r.nota>=7?'neutro':'detrator'}</span>`; }
  if(r.status==='enviada') return `<span class="pill t-gray" title="Enviada em ${dt(r.enviadoEm)} para ${esc(r.para.email)}">NPS enviada · aguardando</span> <a href="#" class="tiny" onclick="responderNps('${r.id}');return false">ver como o cliente</a>`;
  return `<span class="pill t-amber">NPS a enviar</span> <a href="#" class="tiny" onclick="copiarNps('${r.id}');return false">copiar e-mail</a> · <a href="#" class="tiny" onclick="marcarNpsEnviada('${r.id}');return false">marcar como enviada</a>`;
}
function linhaRelato(p,m,cols){
  const r=m.relato, n=npsDoMarco(m); const pode=podeConcluirMarco(p,m);
  if(!m.feito) return '';
  if(!r) return `<tr class="relrow"><td></td><td colspan="${cols}"><div class="relpend">Status da etapa ainda não postado.${pode?` <button class="btn sm" onclick="concluirMarcoModal('${p.id}','${m.id}',true)">Postar status da etapa</button>`:''} ${chipNps(n)}</div></td></tr>`;
  const blk=(t,v,c)=>v?`<div class="relb ${c}"><b>${t}</b>${esc(v)}</div>`:'';
  return `<tr class="relrow"><td></td><td colspan="${cols}"><div class="relato">
    <div class="relh"><span class="tiny muted">Status da etapa · ${esc(membro(r.por).empresa)} · ${dt(r.em)}</span><span class="grow"></span>${chipNps(n)}${pode?`<button class="btn ghost sm" onclick="concluirMarcoModal('${p.id}','${m.id}',true)">editar</button>`:''}</div>
    <div class="relg">${blk('Entregáveis',r.entregaveis,'')}${blk('Resultados',r.resultados,'')}${blk('Pontos positivos',r.positivos,'pos')}${blk('Pontos de atenção',r.atencao,'aten')}</div></div></td></tr>`;
}
function concluirMarcoModal(pid, mid, soStatus){
  const p=S.projetos.find(x=>x.id===pid), m=p.marcos.find(x=>x.id===mid); const r=m.relato||{}; const d=S.config.disparador||{};
  modal(`${soStatus?'Status da etapa':'Concluir etapa'} — ${esc(m.nome)}`, `
    <div class="small muted" style="margin-bottom:12px">${esc(p.cliente)} · ${esc(p.titulo)} · executada por <b>${esc(membro(m.resp).empresa)}</b></div>
    <div class="fgrid">
      <div class="full"><label class="fl">Entregáveis <span class="muted">(o que foi entregue)</span></label><textarea class="inp" id="rl_e" rows="2">${esc(r.entregaveis||'')}</textarea></div>
      <div class="full"><label class="fl">Resultados <span class="muted">(o que mudou para o cliente)</span></label><textarea class="inp" id="rl_r" rows="2">${esc(r.resultados||'')}</textarea></div>
      <div><label class="fl">Pontos positivos</label><textarea class="inp" id="rl_p" rows="3">${esc(r.positivos||'')}</textarea></div>
      <div><label class="fl">Pontos de atenção</label><textarea class="inp" id="rl_a" rows="3">${esc(r.atencao||'')}</textarea></div></div>
    ${soStatus?'':`<hr class="sep"><div class="h3" style="margin-bottom:8px">Pesquisa NPS para o contratante</div>
    <div class="fgrid"><div><label class="fl">Nome</label><input class="inp" id="np_n" value="${esc(p.contato.nome)}"></div><div><label class="fl">E-mail</label><input class="inp" id="np_e" value="${esc(p.contato.email)}"></div></div>
    <div class="note ${d.ativo?'teal':''} small" style="margin-top:10px">Pergunta: <i>"De 0 a 10, quanto você recomendaria o trabalho desta etapa (${esc(m.nome)}) a um colega?"</i> + comentário opcional.<br>
      ${d.ativo?`Vai automaticamente por e-mail via <b>${esc(d.provedor)}</b> ao concluir.`:'Sem disparador de e-mail cadastrado: a pesquisa fica <b>a enviar</b>, com o e-mail pronto para copiar.'}</div>`}`,
    `<button class="btn" onclick="abrirProj('${pid}')">Cancelar</button><button class="btn pri" onclick="salvarConclusao('${pid}','${mid}',${soStatus?1:0})">${soStatus?'Postar status':'Concluir etapa e enviar NPS'}</button>`,'wide');
}
function salvarConclusao(pid, mid, soStatus){
  const p=S.projetos.find(x=>x.id===pid), m=p.marcos.find(x=>x.id===mid);
  if(!val('rl_e')||!val('rl_r')){ toast('Preencha ao menos os entregáveis e os resultados da etapa.'); return; }
  const primeiraVez = !m.relato;
  m.relato={entregaveis:val('rl_e'),resultados:val('rl_r'),positivos:val('rl_p'),atencao:val('rl_a'),por:meuMembro()||m.resp,em:HOJE_ISO};
  if(!soStatus){
    const email=val('np_e'); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ toast('Informe o e-mail do contratante para a pesquisa NPS.'); return; }
    p.contato.nome=val('np_n')||p.contato.nome; p.contato.email=email;
    m.feito=true; m.feitoEm=HOJE_ISO;
    const d=S.config.disparador||{}; const rec={id:uid('np'),proj:p.id,marco:m.id,para:{...p.contato},status:d.ativo?'enviada':'a enviar',enviadoEm:d.ativo?HOJE_ISO:null};
    S.nps.push(rec);
    if(d.ativo) S.disparos.unshift({id:uid('d'),ts:Date.now(),data:HOJE_ISO,canal:'email',para:`${p.contato.nome} <${p.contato.email}> · pesquisa NPS`,assunto:`${p.cliente}: como foi a etapa "${m.nome}"?`,corpo:textoNps(rec).corpo});
  }
  syncPAA(p); save();
  if(!soStatus || primeiraVez) publicar({tipo:'projeto', titulo:`${p.cliente}: etapa concluída — ${m.nome}`, texto:`Entregáveis: ${m.relato.entregaveis} Resultados: ${m.relato.resultados}${m.relato.atencao?' Atenção: '+m.relato.atencao:''}`, ref:{mod:'proj',id:p.id}, silencioso:true});
  render(); abrirProj(pid);
  toast(soStatus?'Status da etapa postado.':`<div>✓</div><div><b>Etapa concluída.</b> Status publicado nas Novidades, PAA Quattrus sincronizado e pesquisa NPS ${S.config.disparador?.ativo?'enviada ao contratante':'pronta para enviar'}.</div>`,6000);
}
function textoNps(r){
  const p=S.projetos.find(x=>x.id===r.proj), m=p.marcos.find(x=>x.id===r.marco);
  return {assunto:`${p.cliente}: como foi a etapa "${m.nome}"?`, corpo:`Olá, ${r.para.nome.split(' ')[0]},\n\nConcluímos a etapa "${m.nome}" do projeto ${p.titulo}.\n\nDe 0 a 10, quanto você recomendaria o trabalho desta etapa a um colega?\nResponda em 1 minuto: https://orchestra-exemplo.com.br/nps/${r.id}\n\nObrigado!\n${membro(liderDe(p)).empresa} · rede Orchestra`};
}
async function copiarNps(id){ const r=S.nps.find(x=>x.id===id); const t=textoNps(r); const txt=`Para: ${r.para.nome} <${r.para.email}>\nAssunto: ${t.assunto}\n\n${t.corpo}`;
  try{ await navigator.clipboard.writeText(txt); toast('E-mail da pesquisa copiado.'); }catch(e){ toast('Não consegui copiar automaticamente.'); } }
function marcarNpsEnviada(id){ const r=S.nps.find(x=>x.id===id); r.status='enviada'; r.enviadoEm=HOJE_ISO; save(); abrirProj(r.proj); }
/* simulação: a tela que o contratante vê */
function responderNps(id){
  const r=S.nps.find(x=>x.id===id); const p=S.projetos.find(x=>x.id===r.proj), m=p.marcos.find(x=>x.id===r.marco); V.npsNota=V.npsNota??null;
  modal('Pesquisa NPS · visão do contratante', `<div class="npsbox">
    <div class="tiny muted" style="text-transform:uppercase;letter-spacing:.1em">Rede Orchestra · ${esc(membro(liderDe(p)).empresa)}</div>
    <h3 class="serif" style="font-size:22px;margin:6px 0 4px">Olá, ${esc(r.para.nome.split(' ')[0])}! Como foi a etapa "${esc(m.nome)}"?</h3>
    <div class="small muted" style="margin-bottom:14px">${esc(p.titulo)}</div>
    <div class="small" style="margin-bottom:8px"><b>De 0 a 10, quanto você recomendaria o trabalho desta etapa a um colega?</b></div>
    <div class="npsscale">${[0,1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="${V.npsNota===n?'on':''} ${n<=6?'d':n<=8?'n':'p'}" onclick="V.npsNota=${n};responderNps('${id}')">${n}</button>`).join('')}</div>
    <div class="row between tiny muted" style="margin:4px 2px 12px"><span>nada provável</span><span>muito provável</span></div>
    <label class="fl">Quer comentar algo? (opcional)</label><textarea class="inp" id="np_c" rows="3"></textarea></div>`,
    `<button class="btn" onclick="V.npsNota=null;abrirProj('${p.id}')">Voltar</button><button class="btn pri" ${V.npsNota===null?'disabled':''} onclick="salvarNps('${id}')">Enviar resposta</button>`);
}
function salvarNps(id){ const r=S.nps.find(x=>x.id===id); Object.assign(r,{status:'respondida',nota:V.npsNota,comentario:val('np_c'),respEm:HOJE_ISO}); V.npsNota=null; save();
  const p=S.projetos.find(x=>x.id===r.proj); toast(`NPS registrado: nota ${r.nota}. NPS do projeto agora: ${npsDoProj(p).score}.`); render(); abrirProj(p.id); }
