
/* =====================================================================
   L — ESTRUTURA DA ORCHESTRA: organograma com o Maestro (CEO) e as áreas.
   Cada área: responsável, apoio, papel, responsabilidades e até 5
   indicadores (automáticos, calculados da plataforma, ou manuais).
   S.estrutura = {nos:[{id, nome, cor, maestro?, resp, apoio:[], papel, resp_l:[], inds:[{ref, meta} | {manual:1, nome, un, maior, meta, real}]}]}
   ===================================================================== */
const MAX_IND = 5;
const pctE = (a,b) => b ? Math.round(a/b*100) : 0;
const anoAtual = () => String(HOJE.getFullYear());
/* catálogo de indicadores calculados a partir dos dados da plataforma */
const CAT_IND = {
  receitaRede:   {nome:'Receita gerada entre os membros', un:'R$', maior:true, valor:true, calc:()=>dadosRede().receita},
  npsRede:       {nome:'NPS dos contratantes', un:'', maior:true, calc:()=>npsCalc(S.nps||[]).score??0},
  associados:    {nome:'Associados ativos', un:'', maior:true, calc:()=>membrosAtivos().filter(m=>m.nivel==='associado').length},
  avalEncontros: {nome:'Avaliação média dos encontros', un:'', maior:true, dec:1, calc:()=>{ const a=S.encontros.filter(e=>e.tipo==='vi'&&e.realizado).flatMap(e=>e.avaliacoes); return a.length? +(a.reduce((s,x)=>s+(x.encontro+x.processo)/2,0)/a.length).toFixed(1) : 0; }},
  convRecom:     {nome:'Recomendações convertidas', un:'%', maior:true, calc:()=>{ const D=dadosRede(); return pctE(D.conv.length, D.conv.length+D.perd.length); }},
  prospAbertas:  {nome:'Prospecções abertas', un:'', maior:true, calc:()=>S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa)).length},
  valorNegoc:    {nome:'Valor em negociação na prospecção', un:'R$', maior:true, valor:true, calc:()=>S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa)).reduce((s,p)=>s+p.valor,0)},
  convProsp:     {nome:'Conversão da prospecção', un:'%', maior:true, calc:()=>{ const f=S.prosp.filter(p=>p.etapa==='fechada').length, l=S.prosp.filter(p=>p.etapa==='perdida').length; return pctE(f,f+l); }},
  prospParadas:  {nome:'Cartões parados há mais de 15 dias', un:'', maior:false, calc:()=>S.prosp.filter(p=>!['fechada','perdida'].includes(p.etapa) && diasEntre(p.hist[p.hist.length-1].data,HOJE_ISO)>15).length},
  opsMes:        {nome:'Oportunidades levantadas no mês', un:'', maior:true, calc:()=>S.ops.filter(o=>o.data.startsWith(HOJE_ISO.slice(0,7))).length},
  leadsCamp:     {nome:'Leads gerados pelas campanhas', un:'', maior:true, calc:()=>S.campanhas.reduce((s,c)=>s+(c.real.leads||0),0)},
  reunCamp:      {nome:'Reuniões geradas pelas campanhas', un:'', maior:true, calc:()=>S.campanhas.reduce((s,c)=>s+(c.real.reunioes||0),0)},
  pecasAno:      {nome:'Peças publicadas no ano', un:'', maior:true, calc:()=>(S.pecas||[]).filter(p=>p.data.startsWith(anoAtual())).length},
  alcance:       {nome:'Alcance das campanhas', un:'', maior:true, calc:()=>S.campanhas.reduce((s,c)=>s+(c.real.alcance||0),0)},
  eventosPrazo:  {nome:'Eventos com a timeline no prazo', un:'%', maior:true, calc:()=>{ const e=S.eventos.filter(v=>v.etapaAtual<v.timeline.length); return pctE(e.filter(v=>v.timeline[v.etapaAtual].prazo>=HOJE_ISO).length, e.length); }},
  membrosAtivos: {nome:'Membros ativos na rede', un:'', maior:true, calc:()=>membrosAtivos().length},
  integracao:    {nome:'Integração concluída (primeiros passos)', un:'%', maior:true, calc:()=>{ const m=membrosAtivos(); return pctE(m.filter(x=>onbCompleto(x)).length, m.length); }},
  mensalDia:     {nome:'Atualização mensal em dia', un:'%', maior:true, calc:()=>{ const m=membrosAtivos().filter(x=>situacaoMensal(x)!=='isento'); return pctE(m.filter(x=>situacaoMensal(x)==='em dia').length, m.length); }},
  presenca:      {nome:'Presença média nos encontros mensais', un:'%', maior:true, calc:()=>{ const v=S.encontros.filter(e=>e.tipo==='vi'&&e.realizado); return v.length? Math.round(v.reduce((s,e)=>s+e.presenca.length,0)/v.length/membrosAtivos().length*100) : 0; }},
  carteiras:     {nome:'Associados com carteira compartilhada', un:'%', maior:true, calc:()=>{ const a=membrosAtivos().filter(m=>m.nivel==='associado'); return pctE(a.filter(m=>S.clientes.some(c=>c.membro===m.id&&c.situacao==='ativo')).length, a.length); }},
  projDia:       {nome:'Projetos ativos em dia', un:'%', maior:true, calc:()=>{ const a=S.projetos.filter(p=>p.status!=='concluído'); return pctE(a.filter(p=>p.status==='em dia').length, a.length); }},
  marcosAtras:   {nome:'Marcos atrasados', un:'', maior:false, calc:()=>dadosRede().marcosAtras.length},
  etapasStatus:  {nome:'Etapas concluídas com status postado', un:'%', maior:true, calc:()=>{ const f=S.projetos.flatMap(p=>p.marcos).filter(m=>m.feito); return pctE(f.filter(m=>m.relato).length, f.length); }},
  reportesInd:   {nome:'Reportes dos indicados em dia', un:'%', maior:true, calc:()=>{ const l=S.projetos.filter(p=>p.status!=='concluído').flatMap(p=>p.membros.filter(x=>membro(x.m).nivel==='indicado').map(x=>({p,m:x.m}))); return l.length? pctE(l.filter(x=>reporteDoCiclo(x.p,x.m)).length, l.length) : 100; }},
  contratadoAno: {nome:'Valor contratado no ano (contratos J)', un:'R$', maior:true, valor:true, calc:()=>S.projetos.filter(p=>p.origem==='orchestra'&&(p.assinatura||'').startsWith(anoAtual())).reduce((s,p)=>s+p.valor,0)},
  ticketMedio:   {nome:'Ticket médio dos contratos', un:'R$', maior:true, valor:true, calc:()=>{ const l=S.projetos.filter(p=>p.origem==='orchestra'); return l.length? Math.round(l.reduce((s,p)=>s+p.valor,0)/l.length) : 0; }},
  receitaAtivos: {nome:'Receita dos projetos ativos', un:'R$', maior:true, valor:true, calc:()=>S.projetos.filter(p=>p.status!=='concluído').reduce((s,p)=>s+p.valor,0)},
  contratosAno:  {nome:'Contratos assinados no ano', un:'', maior:true, calc:()=>S.projetos.filter(p=>p.origem==='orchestra'&&(p.assinatura||'').startsWith(anoAtual())).length},
  especCobertas: {nome:'Especialidades cobertas pela rede', un:'', maior:true, calc:()=>new Set(membrosAtivos().flatMap(m=>m.espec)).size},
  lacunas:       {nome:'Áreas de especialidade sem membro (lacunas)', un:'', maior:false, calc:()=>AREAS.filter(a=>coberturaArea(a,membrosAtivos()).nivelC==='lacuna').length},
  casos:         {nome:'Casos apresentados nos encontros (C1)', un:'', maior:true, calc:()=>S.encontros.filter(e=>e.tipo==='vi'&&e.realizado&&e.c1).length},
  areasFortes:   {nome:'Áreas com cobertura forte', un:'', maior:true, calc:()=>AREAS.filter(a=>coberturaArea(a,membrosAtivos()).nivelC==='forte').length},
};
function seedEstrutura(){
  const I=(ref,meta)=>({ref,meta}), M=(nome,un,maior,meta,real)=>({manual:1,nome,un,maior,meta,real});
  return {nos:[
    {id:'maestro', maestro:true, nome:'Maestro', sub:'equivale ao CEO', cor:'#2B2F42', resp:'u1', apoio:['u0'],
      papel:'Conduz a Orchestra: define a estratégia com os associados, mantém todos tocando a mesma partitura e responde pelo resultado da rede.',
      resp_l:['Conduzir o Planejamento Estratégico anual e homologar o plano','Presidir os encontros mensais e cobrar os indicadores de cada área','Decidir a entrada e a saída de membros, com o RH e o Jurídico','Representar a Orchestra junto a clientes e parceiros estratégicos'],
      inds:[I('receitaRede',1500000),I('npsRede',50),I('associados',8),I('avalEncontros',4),I('convRecom',40)]},
    {id:'vendas', nome:'Vendas e Relacionamento', sub:'comercial', cor:'#1F7A80', resp:'u2', apoio:['u7'],
      papel:'Transforma oportunidades e prospecções em contratos para a rede, cuidando do funil do primeiro contato até a assinatura.',
      resp_l:['Gerir o funil de prospecção (G) e a rodada de negócios (pauta D2)','Qualificar as oportunidades e encaminhar ao membro certo','Negociar as propostas conjuntas','Manter a relação com os contratantes depois da venda'],
      inds:[I('prospAbertas',8),I('valorNegoc',1000000),I('convProsp',40),I('prospParadas',2),I('opsMes',4)]},
    {id:'marketing', nome:'Marketing e Comunicação', sub:'marca e demanda', cor:'#A3456F', resp:'u4', apoio:['u10'],
      papel:'Constrói a marca Orchestra e gera demanda: campanhas, conteúdo, eventos e a Em sintonia (a revista da Orchestra).',
      resp_l:['Planejar e produzir as campanhas (H) e as peças','Organizar os eventos de prospecção (I)','Editar a Em sintonia, a revista da Orchestra (Novidades) e a comunicação interna','Medir alcance, leads e reuniões geradas'],
      inds:[I('leadsCamp',85),I('reunCamp',19),I('pecasAno',20),I('alcance',20000),I('eventosPrazo',100)]},
    {id:'rh', nome:'Pessoas e Rede de Membros', sub:'RH', cor:'#6E6592', resp:'u3', apoio:[],
      papel:'Cuida de quem faz a Orchestra: entrada, integração, engajamento e desenvolvimento dos membros.',
      resp_l:['Conduzir a entrada de novos membros e os primeiros passos','Acompanhar a atualização mensal e o engajamento','Organizar o rodízio de apresentações (B4) e os happy hours','Mediar conflitos entre membros'],
      inds:[I('membrosAtivos',12),I('integracao',100),I('mensalDia',90),I('presenca',75),I('carteiras',100)]},
    {id:'operacoes', nome:'Operações e Projetos', sub:'PMO', cor:'#B8661A', resp:'u6', apoio:['u5'],
      papel:'Garante a entrega: acompanha o PAA dos projetos, os marcos, o status das etapas e a satisfação dos contratantes.',
      resp_l:['Manter o PAA sincronizado com o PAA Quattrus','Cobrar marcos atrasados e o status de cada etapa','Acompanhar o NPS e tratar os detratores','Garantir os reportes dos indicados'],
      inds:[I('projDia',80),I('marcosAtras',2),I('npsRede',50),I('etapasStatus',100),I('reportesInd',100)]},
    {id:'financas', nome:'Finanças e Contratos', sub:'financeiro', cor:'#2E7D4F', resp:'u5', apoio:[],
      papel:'Cuida do dinheiro da rede: contratos negociados pela Orchestra, repasses entre membros e saúde financeira.',
      resp_l:['Registrar e acompanhar os contratos (J)','Definir e controlar os repasses entre os membros','Acompanhar a receita dos projetos ativos','Apresentar os resultados financeiros no encontro mensal (A1)'],
      inds:[I('contratadoAno',1500000),I('ticketMedio',120000),I('receitaAtivos',700000),M('Repasses pagos no prazo','%',true,100,92),M('Inadimplência dos contratos','%',false,3,1.5)]},
    {id:'juridico', nome:'Jurídico e Compliance', sub:'jurídico', cor:'#4F5B70', resp:'u8', apoio:[],
      papel:'Protege a rede: termos de adesão, modelos de contrato, confidencialidade e conformidade (LGPD).',
      resp_l:['Manter o termo de adesão e o código de conduta dos membros','Padronizar os modelos de proposta e de contrato','Revisar os contratos negociados pela Orchestra','Cuidar da LGPD no compartilhamento de carteiras e contatos'],
      inds:[I('contratosAno',6),M('Membros com termo de adesão assinado','%',true,100,82),M('Contratos no modelo padrão da rede','%',true,90,75),M('Pendências jurídicas abertas','',false,0,1)]},
    {id:'conhecimento', nome:'Conhecimento e Inovação', sub:'métodos e expertises', cor:'#3B4BA8', resp:null, apoio:['u1'],
      papel:'Faz a rede aprender: casos, métodos conjuntos, mapa de especialidades e novas ofertas combinando as expertises.',
      resp_l:['Curar os casos apresentados nos encontros (C1)','Manter o mapa de especialidades e apontar as lacunas','Criar ofertas conjuntas entre membros','Buscar novos membros para as lacunas, com o RH'],
      inds:[I('especCobertas',35),I('lacunas',2),I('casos',10),I('areasFortes',4)]},
  ]};
}
function normalizaEstrutura(){
  if(!S.acesso.estrutura) S.acesso.estrutura={associado:1,parceiro:1,indicado:1};
  if(!S.estrutura) S.estrutura=seedEstrutura();
  const mk=S.estrutura.nos.find(n=>n.id==='marketing');
  if(mk){ const fix=t=>String(t).replace(/Editar (a|A) Revista( da Orchestra)? \(Novidades\)/,'Editar a Em sintonia, a revista da Orchestra (Novidades)').replace(/A Revista da Orchestra|a Revista da rede/g,'a Em sintonia (a revista da Orchestra)');
    mk.papel=fix(mk.papel); mk.resp_l=mk.resp_l.map(fix); }
}
function valorInd(i){
  if(i.manual) return {nome:i.nome, un:i.un||'', maior:i.maior!==false, meta:i.meta, real:(i.real===''||i.real==null)?null:+i.real, fonte:'manual', valor:i.un==='R$'};
  const c=CAT_IND[i.ref]; if(!c) return {nome:'(indicador removido)', un:'', maior:true, meta:i.meta, real:null, fonte:'auto'};
  let real=null; try{ real=c.calc(); }catch(e){ real=null; }
  return {nome:c.nome, un:c.un, maior:c.maior, meta:i.meta, real, fonte:'auto', valor:!!c.valor, dec:c.dec};
}
function farolInd(v){ if(v.real==null||v.meta==null||v.meta==='') return 'var(--line2)';
  const ok = v.maior ? v.real>=v.meta : v.real<=v.meta; if(ok) return 'var(--green)';
  const perto = v.maior ? v.real>=v.meta*0.8 : v.real<=(v.meta||1)*1.25+ (v.meta===0?1:0); return perto?'var(--yellow)':'var(--red)'; }
function fmtInd(n, v){ if(n==null||n==='') return '—'; if(v.un==='R$') return pode('r_valores')?brlK(n):'•••'; return (typeof n==='number'&&!Number.isInteger(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:1}):n)+(v.un==='%'?'%':''); }
function pessoaHTML(uidv, vazio){
  if(!uidv) return `<span class="vago">${vazio||'responsável a definir'}</span>`;
  const u=usuario(uidv); if(!u) return '—';
  return `<span class="row" style="gap:6px">${avU(uidv,'sm')}<span class="small"><b>${esc(u.nome)}</b>${u.membro?` <span class="muted">· ${esc(membro(u.membro).empresa)}</span>`:''}</span></span>`;
}
function cartaoNo(n){
  const inds=n.inds.slice(0,MAX_IND).map(valorInd);
  return `<div class="card nocard ${n.maestro?'maestro':''} ${n.resp?'':'semresp'}" style="--nc:${n.cor}" onclick="abrirNo('${n.id}')">
    <div class="noh"><div class="grow"><div class="nonome">${esc(n.nome)}</div><div class="nosub">${esc(n.sub||'')}</div></div>${n.maestro?'<span class="nobadge">♪</span>':''}</div>
    <div class="nob"><div class="noresp">${pessoaHTML(n.resp)}</div>
      ${n.apoio&&n.apoio.length?`<div class="tiny muted" style="margin-top:4px">apoio: ${n.apoio.map(u=>esc(usuario(u)?.nome||'')).join(', ')}</div>`:''}
      <div class="nopapel">${esc(n.papel)}</div>
      <div class="noinds">${inds.map(v=>`<div class="noind"><span class="farol" style="background:${farolInd(v)}"></span><span class="grow">${esc(v.nome)}</span><b>${fmtInd(v.real,v)}</b><span class="tiny muted">/ ${fmtInd(v.meta,v)}</span></div>`).join('')}</div></div></div>`;
}
function vEstrutura(){
  const E=S.estrutura; const aba=V.estAba||'org'; const adm=nivel()==='admin';
  const mae=E.nos.find(n=>n.maestro), areas=E.nos.filter(n=>!n.maestro);
  const vagos=E.nos.filter(n=>!n.resp);
  const tabs=`<div class="sechead"><div class="tabs" style="margin:0;border:0">${[['org','Organograma'],['tab','Papéis e indicadores'],['ind','Indicadores'],['bi','BI']].map(([k,t])=>`<button class="${aba===k?'on':''}" onclick="V.estAba='${k}';render()">${t}</button>`).join('')}</div><span class="grow"></span>
    ${adm?`<button class="btn sm" onclick="novaArea()">${ICON.plus} Área</button>`:''}</div>
    ${vagos.length?`<div class="note small" style="margin-bottom:12px">${vagos.length===1?'A área':'As áreas'} <b>${vagos.map(n=>esc(n.nome)).join(', ')}</b> ${vagos.length===1?'está':'estão'} sem responsável definido${adm?'. Clique no cartão para indicar':''}.</div>`:''}`;
  if(aba==='ind') return tabs+vIndicadoresOrq();
  if(aba==='bi') return tabs+vBIOrq();
  if(aba==='tab') return tabs+`<div class="card"><div class="tblwrap"><table class="tb"><thead><tr><th>Área</th><th>Responsável</th><th>Papel</th><th>Indicadores (máx. ${MAX_IND})</th></tr></thead><tbody>
    ${E.nos.map(n=>`<tr class="click" onclick="abrirNo('${n.id}')"><td><div class="row" style="gap:8px"><span class="sw" style="background:${n.cor}"></span><b class="small">${esc(n.nome)}</b></div><div class="tiny muted">${esc(n.sub||'')}</div></td>
      <td>${pessoaHTML(n.resp)}${n.apoio?.length?`<div class="tiny muted">apoio: ${n.apoio.map(u=>esc(usuario(u)?.nome||'')).join(', ')}</div>`:''}</td><td class="small" style="max-width:340px">${esc(n.papel)}</td>
      <td class="small">${n.inds.map(valorInd).map(v=>`<div class="row" style="gap:6px"><span class="farol" style="background:${farolInd(v)}"></span>${esc(v.nome)}</div>`).join('')}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  return tabs+`<div class="orgch">
    <div class="orgtop">${cartaoNo(mae)}</div>
    <div class="orgconn"></div>
    <div class="orgareas">${areas.map(cartaoNo).join('')}</div></div>
    <div class="tiny muted" style="margin-top:10px">Farol: verde atingiu a meta · amarelo perto (80%) · vermelho abaixo · cinza sem dado. Os indicadores automáticos vêm da própria plataforma; os manuais são lançados pela coordenação.</div>`;
}
/* ---------- detalhe e edição de uma área ---------- */
function abrirNo(id){
  const n=S.estrutura.nos.find(x=>x.id===id); const adm=nivel()==='admin'; V.noEd=V.noEd&&V.noEd.id===id?V.noEd:JSON.parse(JSON.stringify(n)); const d=V.noEd;
  const us=S.usuarios.filter(u=>u.admin||!membro(u.membro).desligado);
  const inds=d.inds.map((i,ix)=>{ const v=valorInd(i);
    return `<tr><td><span class="farol" style="background:${farolInd(v)}"></span></td><td class="small"><b>${esc(v.nome)}</b><div class="tiny muted">${v.fonte==='auto'?'automático · calculado da plataforma':'manual · lançado pela coordenação'}</div></td>
      <td class="num">${adm?`<input class="inp cmp" style="width:110px;text-align:right" type="number" value="${i.meta??''}" onchange="V.noEd.inds[${ix}].meta=this.value===''?null:+this.value">`:fmtInd(v.meta,v)}</td>
      <td class="num">${adm&&i.manual?`<input class="inp cmp" style="width:110px;text-align:right" type="number" value="${i.real??''}" onchange="V.noEd.inds[${ix}].real=this.value">`:`<b>${fmtInd(v.real,v)}</b>`}</td>
      ${adm?`<td><button class="btn ghost sm" onclick="V.noEd.inds.splice(${ix},1);abrirNo('${id}')">×</button></td>`:''}</tr>`; }).join('');
  const usados=new Set(d.inds.filter(i=>!i.manual).map(i=>i.ref));
  modal(`<span class="row" style="gap:8px"><span class="sw" style="background:${n.cor};width:14px;height:14px"></span>${esc(n.nome)}</span>`, `
    <div class="grid2" style="gap:14px;margin-bottom:12px">
      <div><label class="fl">Responsável</label>${adm?`<select class="inp" onchange="V.noEd.resp=this.value||null"><option value="">— a definir —</option>${us.map(u=>`<option value="${u.id}" ${d.resp===u.id?'selected':''}>${esc(u.admin?u.nome:u.nome+' — '+membro(u.membro).empresa)}</option>`).join('')}</select>`:pessoaHTML(d.resp)}</div>
      <div><label class="fl">Apoio</label>${adm?`<select class="inp" multiple size="3" onchange="V.noEd.apoio=[...this.selectedOptions].map(o=>o.value)">${us.map(u=>`<option value="${u.id}" ${d.apoio.includes(u.id)?'selected':''}>${esc(u.nome)}</option>`).join('')}</select><div class="tiny muted">Cmd/Ctrl + clique para marcar mais de um</div>`:(d.apoio.map(u=>pessoaHTML(u)).join('<br>')||'<span class="muted small">—</span>')}</div></div>
    ${adm?`<div class="fgrid" style="margin-bottom:12px"><div><label class="fl">Nome da área</label><input class="inp" value="${esc(d.nome)}" onchange="V.noEd.nome=this.value"></div><div><label class="fl">Subtítulo</label><input class="inp" value="${esc(d.sub||'')}" onchange="V.noEd.sub=this.value"></div></div>`:''}
    <label class="fl">Papel</label>${adm?`<textarea class="inp" rows="2" onchange="V.noEd.papel=this.value">${esc(d.papel)}</textarea>`:`<div class="small" style="margin-bottom:10px">${esc(d.papel)}</div>`}
    <label class="fl" style="margin-top:10px">Responsabilidades</label>${adm?`<textarea class="inp" rows="4" onchange="V.noEd.resp_l=this.value.split('\\n').map(s=>s.trim()).filter(Boolean)" placeholder="uma por linha">${esc(d.resp_l.join('\n'))}</textarea>`:`<ul class="small" style="margin:4px 0 12px;padding-left:18px">${d.resp_l.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`}
    <div class="row" style="margin:14px 0 6px"><div class="h3 grow">Indicadores (${d.inds.length}/${MAX_IND})</div></div>
    <div class="tblwrap"><table class="tb"><thead><tr><th></th><th>Indicador</th><th class="num">Meta</th><th class="num">Realizado</th>${adm?'<th></th>':''}</tr></thead><tbody>${inds||'<tr><td colspan="5" class="empty">Nenhum indicador.</td></tr>'}</tbody></table></div>
    ${adm?(d.inds.length<MAX_IND?`<div class="qadd"><select class="inp cmp" id="ni_ref"><option value="">Indicador automático…</option>${Object.entries(CAT_IND).filter(([k])=>!usados.has(k)).map(([k,c])=>`<option value="${k}">${esc(c.nome)}</option>`).join('')}</select><button class="btn sm" onclick="addIndNo('${id}','auto')">${ICON.plus} Automático</button>
      <input class="inp cmp" id="ni_nome" placeholder="ou um indicador manual"><select class="inp cmp" id="ni_un" style="max-width:90px"><option value="">nº</option><option>%</option><option>R$</option></select><button class="btn sm" onclick="addIndNo('${id}','manual')">${ICON.plus} Manual</button></div>`
      :`<div class="tiny muted" style="margin-top:8px">Limite de ${MAX_IND} indicadores atingido. Remova um para trocar.</div>`):''}`,
    `${adm&&!n.maestro?`<button class="btn ghost" onclick="removerArea('${id}')">Remover área</button><span class="grow"></span>`:''}<button class="btn" onclick="V.noEd=null;fecharModal()">${adm?'Cancelar':'Fechar'}</button>${adm?`<button class="btn pri" onclick="salvarNo('${id}')">Salvar</button>`:''}`,'wide');
}
function addIndNo(id,tipo){ const d=V.noEd; if(d.inds.length>=MAX_IND){ toast(`Máximo de ${MAX_IND} indicadores por área.`); return; }
  if(tipo==='auto'){ const r=val('ni_ref'); if(!r) return; d.inds.push({ref:r,meta:null}); }
  else { const nm=val('ni_nome'); if(!nm) return; d.inds.push({manual:1,nome:nm,un:val('ni_un'),maior:true,meta:null,real:null}); }
  abrirNo(id); }
function salvarNo(id){ const E=S.estrutura; const i=E.nos.findIndex(x=>x.id===id); const ant=E.nos[i]; const d=V.noEd;
  if(d.inds.length>MAX_IND){ toast(`Máximo de ${MAX_IND} indicadores.`); return; }
  E.nos[i]=d; V.noEd=null; save();
  if(d.resp && d.resp!==ant.resp){ const u=usuario(d.resp); publicar({tipo:'membros', titulo:`${u.nome} assume ${d.nome}${d.maestro?' (Maestro)':''}`, texto:`${u.membro?membro(u.membro).empresa+' · ':''}${d.papel}`, silencioso:true}); }
  fecharModal(); render(); toast('Estrutura atualizada.'); }
function novaArea(){ const id=uid('ar'); const cores=['#1F7A80','#A3456F','#6E6592','#B8661A','#2E7D4F','#4F5B70','#3B4BA8','#8C6D12'];
  S.estrutura.nos.push({id,nome:'Nova área',sub:'',cor:cores[S.estrutura.nos.length%cores.length],resp:null,apoio:[],papel:'Descreva o papel desta área.',resp_l:[],inds:[]}); save(); V.noEd=null; render(); abrirNo(id); }
function removerArea(id){ if(!confirm('Remover esta área da estrutura?')) return; S.estrutura.nos=S.estrutura.nos.filter(n=>n.id!==id); V.noEd=null; save(); fecharModal(); render(); }
