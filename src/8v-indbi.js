
/* =====================================================================
   INDICADORES E BI — kit único (indbi.js, fonte em ../kit-indicadores-bi)
   Na Estrutura da Orchestra cada área tem responsável, apoio e até 5
   indicadores. A aba Indicadores mostra a quem vê só as áreas pelas quais
   responde (responsável ou apoio); a coordenação (Admin) escolhe a área.
   Os indicadores automáticos são calculados da plataforma; os que têm data
   (oportunidades, peças, contratos) são reconstituídos "como eram" em cada
   dia; os demais e os manuais valem o número de hoje nos dias passados, e o
   kit guarda o valor de cada dia daqui em diante. Indicadores em R$ só
   aparecem para quem tem acesso aos valores (r_valores).
   ===================================================================== */
const COMO_ERA = {
  opsMes:       D=>S.ops.filter(o=>o.data.slice(0,7)===D.slice(0,7)&&o.data<=D).length,
  pecasAno:     D=>(S.pecas||[]).filter(p=>p.data.slice(0,4)===D.slice(0,4)&&p.data<=D).length,
  contratadoAno:D=>S.projetos.filter(p=>p.origem==='orchestra'&&(p.assinatura||'').slice(0,4)===D.slice(0,4)&&p.assinatura<=D).reduce((s,p)=>s+p.valor,0),
  contratosAno: D=>S.projetos.filter(p=>p.origem==='orchestra'&&(p.assinatura||'').slice(0,4)===D.slice(0,4)&&p.assinatura<=D).length,
};
const minhasAreas = () => S.estrutura.nos.filter(n=>n.resp===S.me || (n.apoio||[]).includes(S.me));
function areaInd(){ const adm=nivel()==='admin', minhas=minhasAreas();
  const pode = adm ? S.estrutura.nos : minhas;
  let a = pode.find(n=>n.id===V.indArea) || minhas[0] || (adm ? S.estrutura.nos.find(n=>n.maestro) : null);
  return {a, pode}; }
function listaIndArea(a){ return a.inds.slice(0,MAX_IND).filter(i=>pode('r_valores')||valorInd(i).un!=='R$').map((i)=>{ const ix=a.inds.indexOf(i); const v=valorInd(i), id=i.manual?'m'+ix:i.ref, datado=!i.manual&&COMO_ERA[i.ref];
  return {id, n:v.nome, un:v.un==='R$'?'R$':v.un==='%'?'%':'', menor:v.maior===false, maior:v.maior!==false,
    d:(i.manual?'Manual, lançado pela coordenação':'Automático, calculado da plataforma')+(v.meta!=null&&v.meta!==''?' · meta '+fmtInd(v.meta,v):'')+'. '+(datado?'Reconstituído dia a dia pelas datas da plataforma.':'Nos dias passados vale o número de hoje; o histórico se forma a partir de agora.'), _i:i}; }); }
function optsIndOrq(a){ const L=listaIndArea(a);
  return {app:'orchestra', escopo:'area:'+a.id, lista:L.map(({_i,...x})=>x), hoje:HOJE_ISO, dias:30, meses:12,
    calcular:D=>Object.fromEntries(L.map(x=>{ let v=null; try{ v = (D<HOJE_ISO && !x._i.manual && COMO_ERA[x._i.ref]) ? COMO_ERA[x._i.ref](D) : valorInd(x._i).real; }catch(e){ console.error(e); } return [x.id, v]; }))}; }
function vIndicadoresOrq(){ const {a, pode:areas} = areaInd();
  if(!a) return `<div class="card pad"><div class="h2">Você não responde por nenhuma área</div><div class="small muted" style="margin-top:6px">Os indicadores mostram só o que é da sua responsabilidade. Quando a coordenação indicar você como responsável ou apoio de uma área da Orchestra, os indicadores dela aparecem aqui.</div></div>`;
  const chips = areas.length>1 ? `<div class="ibi-sets">${areas.map(n=>`<button class="${n.id===a.id?'on':''}" onclick="V.indArea='${n.id}';render()">${esc(n.nome)}</button>`).join('')}</div>` : '';
  return chips + IndBI.indicadores({...optsIndOrq(a), titulo:'Indicadores — '+a.nome, sub:((a.resp===S.me||(a.apoio||[]).includes(S.me))?'a área pela qual você responde':'visão da coordenação'), aoMudar:render});
}
/* BI: todos os dados da plataforma ao longo do tempo, dentro do que o nível de acesso enxerga */
function biDadosOrq(){ const {a} = areaInd(), val=pode('r_valores'), mbn=id=>membro(id).empresa, V$=v=>val?v:'';
  const ops = S.ops.map(o=>({mes:o.data.slice(0,7), data:o.data, titulo:o.titulo, cliente:o.cliente, especialidade:o.especialidade||'', valor:V$(o.valor), autor:mbn(o.autor), para:[].concat(o.para||[]).map(mbn).join(', '), status:o.status}));
  const prosp = S.prosp.map(p=>({mes:(p.desde||'').slice(0,7), desde:p.desde||'', empresa:p.empresa, etapa:p.etapa, valor:V$(p.valor), frente:p.frente||'', membros:[].concat(p.membros||[]).map(x=>mbn(x&&x.m||x)).join(', '), origem:p.origem||'', ultima:(p.hist&&p.hist.length?p.hist[p.hist.length-1].data:'')}));
  const projetos = S.projetos.map(p=>({mes:(p.inicio||'').slice(0,7), cliente:p.cliente, titulo:p.titulo, origem:p.origem==='orchestra'?'Orchestra':'membro', assinatura:p.assinatura||'', inicio:p.inicio||'', fim:p.fim||'', valor:V$(p.valor), status:p.status, avanco:p.avanco, lider:mbn((p.membros||[]).find(x=>x.papel==='Líder')?.m)}));
  const marcos = S.projetos.flatMap(p=>(p.marcos||[]).map(m=>({mes:(m.data||'').slice(0,7), data:m.data||'', projeto:p.cliente+' — '+p.titulo, marco:m.nome, situacao:m.feito?'concluído':(m.data<HOJE_ISO?'atrasado':'previsto'), status:m.relato?'postado':''})));
  const encontros = S.encontros.map(e=>({mes:(e.data||'').slice(0,7), data:e.data||'', titulo:e.titulo||'', tipo:e.tipo, modo:e.modo||'', realizado:e.realizado?'sim':'não', presenca:(e.presenca||[]).length, avaliacao:(e.avaliacoes||[]).length?+((e.avaliacoes.reduce((s,x)=>s+(x.encontro+x.processo)/2,0)/e.avaliacoes.length).toFixed(1)):''}));
  const campanhas = S.campanhas.map(c=>({inicio:c.inicio||'', fim:c.fim||'', campanha:c.nome, status:c.status, dono:mbn(c.dono), leads:(c.real||{}).leads||0, reunioes:(c.real||{}).reunioes||0, alcance:(c.real||{}).alcance||0}));
  const membros = S.membros.map(m=>({empresa:m.empresa, nivel:(NIVEIS[m.nivel]||{nome:m.nivel}).nome, cidade:m.cidade||'', especialidades:(m.espec||[]).join(', '), situacao:m.desligado?'desligado':'ativo'}));
  const areas = S.estrutura.nos.flatMap(n=>n.inds.slice(0,MAX_IND).map(valorInd).map(v=>({area:n.nome, responsavel:usuario(n.resp)?.nome||'a definir', indicador:v.nome, fonte:v.fonte==='auto'?'automático':'manual', meta:v.un==='R$'&&!val?'':v.meta, realizado:v.un==='R$'&&!val?'':v.real, unidade:v.un})));
  return {ops, prosp, projetos, marcos, encontros, campanhas, membros, areas, indicadores:a?IndBI.historicoMensal(optsIndOrq(a)):[]}; }
const BI_ORQ = {
  ops:['Oportunidades','novidades',[['mes','Mês','fech'],['data','Data','data'],['titulo','Oportunidade','txt'],['cliente','Cliente','fech'],['especialidade','Especialidade','fech'],['valor','Valor','moeda',1],['autor','Quem levantou','fech'],['para','Para','txt'],['status','Situação','fech']]],
  prosp:['Prospecção','prospeccao',[['mes','Mês de entrada','fech'],['desde','Desde','data'],['empresa','Empresa','txt'],['etapa','Etapa','fech'],['valor','Valor','moeda',1],['frente','Frente','fech'],['membros','Membros','txt'],['origem','Origem','fech'],['ultima','Última movimentação','data']]],
  projetos:['Projetos','projetos',[['mes','Mês de início','fech'],['cliente','Cliente','txt'],['titulo','Projeto','txt'],['origem','Origem','fech'],['assinatura','Assinatura','data'],['inicio','Início','data'],['fim','Fim','data'],['valor','Valor','moeda',1],['status','Status','fech'],['avanco','Avanço %','num'],['lider','Líder','fech']]],
  marcos:['Marcos dos projetos','projetos',[['mes','Mês','fech'],['data','Data','data'],['projeto','Projeto','fech'],['marco','Marco','txt'],['situacao','Situação','fech'],['status','Status da etapa','fech']]],
  encontros:['Encontros','agenda',[['mes','Mês','fech'],['data','Data','data'],['titulo','Encontro','txt'],['tipo','Tipo','fech'],['modo','Modo','fech'],['realizado','Realizado','fech'],['presenca','Presença','num'],['avaliacao','Avaliação média','num']]],
  campanhas:['Campanhas','campanhas',[['inicio','Início','data'],['fim','Fim','data'],['campanha','Campanha','txt'],['status','Status','fech'],['dono','Dono','fech'],['leads','Leads','num',1],['reunioes','Reuniões','num',1],['alcance','Alcance','num',1]]],
  membros:['Membros','expertises',[['empresa','Empresa','txt'],['nivel','Nível','fech'],['cidade','Cidade','fech'],['especialidades','Especialidades','txt'],['situacao','Situação','fech']]],
  areas:['Indicadores das áreas','estrutura',[['area','Área','fech'],['responsavel','Responsável','fech'],['indicador','Indicador','txt'],['fonte','Fonte','fech'],['meta','Meta','num'],['realizado','Realizado hoje','num'],['unidade','Unidade','fech']]],
  indicadores:['Indicadores mês a mês','estrutura',[['mes','Mês','fech'],['indicador','Indicador','fech'],['valor','Valor','num'],['unidade','Unidade','fech'],['fechamento','Fechamento','txt']]],
};
function vBIOrq(){ const D=biDadosOrq(), {a}=areaInd(), ks=Object.keys(BI_ORQ).filter(k=>pode(BI_ORQ[k][1]) && (k!=='indicadores'||a));
  return IndBI.bi({app:'orchestra', escopo:nivel()+':'+S.me, titulo:'BI', sub:'todos os dados da Orchestra que o seu acesso enxerga, ao longo do tempo'+(pode('r_valores')?'':' (sem valores)'), arquivo:'BI-orchestra',
    conjuntos:ks.map(k=>({k, n:k==='indicadores'&&a?'Indicadores mês a mês — '+a.nome:BI_ORQ[k][0], cols:BI_ORQ[k][2].map(c=>({k:c[0],t:c[1],tipo:c[2],tot:!!c[3]})), linhas:D[k]})), aoMudar:render, aviso:toast}); }
