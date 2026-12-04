
/* =====================================================================
   IMPORTAÇÃO — Banco de dados (carteira) e Networking (contatos)
   Assistente: 1 Arquivo → 2 Colunas → 3 Revisão → 4 Concluído.
   Aceita CSV (qualquer separador, UTF-8 ou Windows-1252), Excel (.xlsx/.xls,
   SheetJS carregado sob demanda), vCard (.vcf) e texto colado de planilha.
   Cada importação fica em S.importacoes e pode ser desfeita.
   ===================================================================== */
const IMP = {
  clientes:{ titulo:'Importar clientes para a carteira', campos:[
      {k:'nome',  nome:'Nome / razão social', obrig:true, sin:['nome','cliente','razao social','empresa','nome fantasia','fantasia','account name','conta','organizacao']},
      {k:'cnpj',  nome:'CNPJ',                sin:['cnpj','cnpj/cpf','cpf/cnpj','documento','tax id','inscricao']},
      {k:'tipo',  nome:'Tipo / segmento',     sin:['tipo','segmento','setor','ramo','industria','industry','categoria','mercado']},
      {k:'situacao',nome:'Situação',          sin:['situacao','status','estagio','fase','relacionamento']}],
    modelo:'Nome;CNPJ;Tipo;Situação\nMetalúrgica Exemplo Ltda;12.345.678/0001-95;Indústria;Ativo\nClínica Modelo;;Saúde;Em prospecção\n' },
  net:{ titulo:'Importar contatos para o Networking', campos:[
      {k:'nome',    nome:'Nome completo', obrig:true, sin:['nome','name','nome completo','full name','contato','display name']},
      {k:'primeiro',nome:'Primeiro nome', sin:['first name','primeiro nome','given name','nome proprio']},
      {k:'sobrenome',nome:'Sobrenome',    sin:['last name','sobrenome','family name']},
      {k:'email',   nome:'E-mail',        sin:['e-mail','email','e-mail address','email address','e-mail 1 - value','correio eletronico','e-mail 1']},
      {k:'fone',    nome:'Telefone',      sin:['telefone','fone','celular','phone','mobile phone','phone 1 - value','whatsapp','business phone','telefone comercial']},
      {k:'empresa', nome:'Empresa',       sin:['empresa','company','organizacao','organization 1 - name','organization','org']},
      {k:'cargo',   nome:'Cargo',         sin:['cargo','job title','title','funcao','organization 1 - title']}],
    modelo:'Nome;E-mail;Telefone;Empresa;Cargo\nAna Exemplo;ana@empresa.com.br;(51) 99999-0000;Empresa Exemplo;Diretora financeira\n' },
  membros:{ titulo:'Importar membros da Orchestra', campos:[
      {k:'empresa', nome:'Empresa', obrig:true, sin:['empresa','nome da empresa','razao social','nome fantasia','consultoria','organizacao','company']},
      {k:'nivel',   nome:'Nível',          sin:['nivel','tipo de membro','categoria','tipo','participacao']},
      {k:'cidade',  nome:'Cidade',         sin:['cidade','municipio','city','sede']},
      {k:'site',    nome:'Site',           sin:['site','website','url','pagina','home page']},
      {k:'espec',   nome:'Especialidades', sin:['especialidades','especialidade','expertises','expertise','areas de atuacao','servicos','competencias']},
      {k:'resumo',  nome:'O que a empresa faz', sin:['o que a empresa faz','resumo','descricao','apresentacao','sobre']},
      {k:'cnome',   nome:'Contato principal', sin:['contato principal','contato','nome do contato','responsavel','socio','nome']},
      {k:'ccargo',  nome:'Cargo do contato',  sin:['cargo','cargo do contato','funcao']},
      {k:'cemail',  nome:'E-mail de acesso',  sin:['e-mail de acesso','e-mail','email','e-mail do contato','correio eletronico']},
      {k:'cfone',   nome:'Telefone',          sin:['telefone','celular','whatsapp','fone','phone']}],
    modelo:'Empresa;Nível;Cidade;Site;Especialidades;O que a empresa faz;Contato principal;Cargo do contato;E-mail de acesso;Telefone\nConsultoria Exemplo;Associado;Porto Alegre;https://www.exemplo.com.br;Gestão de processos, Indicadores;Implanta gestão por indicadores em médias empresas;Ana Exemplo;Sócia-diretora;ana@exemplo.com.br;(51) 99999-0000\n' },
};
const NIVEL_SIN = {associado:['associado','associada','socio','socia','membro pleno'], parceiro:['parceiro','parceira','parceria'], indicado:['indicado','indicada','indicacao','convidado','convidada']};
function normNivel(t){ const n=nrm(t); if(!n) return null; for(const [k,l] of Object.entries(NIVEL_SIN)) if(l.some(x=>n===x||n.includes(x))) return k; return undefined; }
const normSite = t => { t=String(t||'').trim(); return !t ? '' : /^https?:\/\//i.test(t) ? t : 'https://'+t.replace(/^\/+/,''); };
const listaEspec = t => String(t||'').split(/[,;\/|\n]/).map(x=>x.trim()).filter(Boolean);
const SIT_SIN = {ativo:['ativo','ativa','cliente','sim','atual','em andamento','vigente'], inativo:['inativo','inativa','ex-cliente','ex cliente','encerrado','antigo','perdido'], prospeccao:['prospeccao','em prospeccao','prospect','lead','negociacao','potencial','oportunidade']};
const TIPO_SIN = [['Indústria',['industria','fabrica','manufatura','metal','quimica','alimentos']],['Serviços',['servico','consultoria']],['Saúde',['saude','hospital','clinica','laboratorio']],['Varejo',['varejo','comercio','loja','supermercado','atacado']],
  ['Agronegócio',['agro','agricola','pecuaria','cooperativa agro','vinicola','frigorifico']],['Educação',['educacao','escola','colegio','faculdade','universidade','ensino']],['Cooperativa',['cooperativa','coop']],['Construção',['construcao','construtora','engenharia','incorporadora']],
  ['Logística',['logistica','transporte','armazem','armazenagem']],['Financeiro',['financeiro','banco','seguros','seguradora','credito','financeira']],['Público',['publico','prefeitura','governo','secretaria','municipio','estado']]];
const nrm = t => String(t??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
const soDig = t => String(t??'').replace(/\D/g,'');

function abrirImport(alvo){
  V.imp = {alvo, etapa:1, modo:'arquivo', nomeArq:'', linhas:null, cab:true, mapa:{}, padrao:{situacao:'ativo', origem:'manual', dono:meuMembro()||(S.membros[0]||{}).id, membro:meuMembro()||(S.membros[0]||{}).id, nivel:'associado'}};
  impRender();
}
function impRender(){
  const I=V.imp, cfg=IMP[I.alvo];
  const passos=['Arquivo','Colunas','Revisão','Concluído'];
  const step=`<div class="stepper" style="margin-top:0">${passos.map((p,i)=>`<div class="st ${i+1<I.etapa?'done':i+1===I.etapa?'cur':''}"><div class="c">${i+1<I.etapa?'✓':i+1}</div>${p}</div>`).join('')}</div>`;
  const corpo = [null, impEtapa1, impEtapa2, impEtapa3, impEtapa4][I.etapa]();
  const rod = {1:`<button class="btn" onclick="fecharModal()">Cancelar</button>`,
    2:`<button class="btn" onclick="V.imp.etapa=1;impRender()">Voltar</button><button class="btn pri" onclick="impValidar()">Revisar ${I.linhas?(I.linhas.length-(I.cab?1:0)):0} linhas</button>`,
    3:`<button class="btn" onclick="V.imp.etapa=2;impRender()">Voltar</button>${I.rev&&I.rev.some(r=>r.status==='erro')?`<button class="btn" onclick="impBaixarErros()">Baixar linhas com erro</button>`:''}<button class="btn pri" ${impQtd()?'':'disabled'} onclick="impAplicar()">Importar ${impQtd()} registro${impQtd()===1?'':'s'}</button>`,
    4:`<button class="btn" onclick="desfazerImport('${I.feito}')">Desfazer importação</button><button class="btn pri" onclick="fecharModal();ir('${({net:'networking',membros:'expertises'})[I.alvo]||'clientes'}')">Concluir</button>`}[I.etapa];
  modal(cfg.titulo, step+corpo, rod, 'wide');
}
/* ---------- 1. arquivo ---------- */
function impEtapa1Membros(){
  const I=V.imp;
  return `<div class="tabs" style="margin-bottom:12px">${[['arquivo','Enviar arquivo'],['colar','Colar da planilha']].map(([k,t])=>`<button class="${I.modo===k?'on':''}" onclick="V.imp.modo='${k}';impRender()">${t}</button>`).join('')}</div>
    ${I.modo==='arquivo'?`<label class="dropz" id="dropz" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();this.classList.remove('over');impArquivo(event.dataTransfer.files[0])">
        <input type="file" accept=".csv,.txt,.xlsx,.xls" onchange="impArquivo(this.files[0])" hidden>
        <div style="font-size:28px">⇪</div><b>Arraste a planilha aqui ou clique para escolher</b>
        <div class="small muted">Excel (.xlsx) ou CSV, uma linha por empresa</div></label>`
      :`<textarea class="inp" id="imp_txt" rows="8" placeholder="Copie as células no Excel ou Google Planilhas (com o cabeçalho) e cole aqui"></textarea><div style="text-align:right;margin-top:8px"><button class="btn pri sm" onclick="impColar()">Ler dados colados</button></div>`}
    <div class="row wrap" style="margin-top:12px;gap:10px"><button class="btn sm" onclick="impModelo()">⤓ Baixar modelo (.csv)</button><span class="tiny muted">Colunas aceitas: empresa, nível, cidade, site, especialidades (separadas por vírgula), o que a empresa faz, contato principal, cargo, e-mail de acesso e telefone. Quem já está na rede (mesma empresa) é atualizado, não duplicado.</span></div>
    <hr class="sep"><div class="fgrid">
      <div><label class="fl">Nível quando a coluna estiver vazia</label><select class="inp" onchange="V.imp.padrao.nivel=this.value">${['associado','parceiro','indicado'].map(k=>`<option value="${k}" ${I.padrao.nivel===k?'selected':''}>${NIVEIS[k].nome}</option>`).join('')}</select></div>
      <div class="note small" style="align-self:end">Os logos vêm depois, todos de uma vez: no fim da importação, "Enviar logos" liga cada imagem à empresa pelo nome do arquivo.</div></div>
    ${historicoImport('membros',true)}`;
}
function impEtapa1(){
  const I=V.imp, net=I.alvo==='net', adm=nivel()==='admin';
  if(I.alvo==='membros') return impEtapa1Membros();
  return `<div class="tabs" style="margin-bottom:12px">${[['arquivo','Enviar arquivo'],['colar','Colar da planilha']].map(([k,t])=>`<button class="${I.modo===k?'on':''}" onclick="V.imp.modo='${k}';impRender()">${t}</button>`).join('')}</div>
    ${I.modo==='arquivo'?`<label class="dropz" id="dropz" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();this.classList.remove('over');impArquivo(event.dataTransfer.files[0])">
        <input type="file" accept=".csv,.txt,.xlsx,.xls${net?',.vcf':''}" onchange="impArquivo(this.files[0])" hidden>
        <div style="font-size:28px">⇪</div><b>Arraste o arquivo aqui ou clique para escolher</b>
        <div class="small muted">CSV (qualquer separador), Excel (.xlsx)${net?', vCard (.vcf) exportado do Outlook, Gmail ou celular':''}</div></label>`
      :`<textarea class="inp" id="imp_txt" rows="8" placeholder="Copie as células no Excel ou Google Planilhas (com o cabeçalho) e cole aqui"></textarea><div style="text-align:right;margin-top:8px"><button class="btn pri sm" onclick="impColar()">Ler dados colados</button></div>`}
    <div class="row wrap" style="margin-top:12px;gap:10px"><button class="btn sm" onclick="impModelo()">⤓ Baixar modelo (.csv)</button><span class="tiny muted">${net?'Colunas aceitas: nome (ou primeiro nome + sobrenome), e-mail, telefone, empresa e cargo. O formato de exportação do Google Contatos e do Outlook é reconhecido sozinho.':'Colunas aceitas: nome, CNPJ, tipo e situação. Compartilhe só isso: nada de valores ou contratos.'}</span></div>
    <hr class="sep"><div class="fgrid">
      ${!net&&adm?`<div><label class="fl">Carteira de qual membro</label><select class="inp" onchange="V.imp.padrao.membro=this.value">${membrosAtivos().map(m=>`<option value="${m.id}" ${I.padrao.membro===m.id?'selected':''}>${esc(m.empresa)}</option>`).join('')}</select></div>`:''}
      ${!net?`<div><label class="fl">Situação quando a coluna estiver vazia</label><select class="inp" onchange="V.imp.padrao.situacao=this.value">${[['ativo','Ativo'],['inativo','Inativo'],['prospeccao','Em prospecção']].map(([k,t])=>`<option value="${k}" ${I.padrao.situacao===k?'selected':''}>${t}</option>`).join('')}</select></div>`
        :`<div><label class="fl">Origem dos contatos</label><select class="inp" onchange="V.imp.padrao.origem=this.value">${Object.entries(ORIGEM_NET).filter(([k])=>k!=='prospeccao').map(([k,v])=>`<option value="${k}" ${I.padrao.origem===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>
          <div><label class="fl">Relacionamento com</label><select class="inp" onchange="V.imp.padrao.dono=this.value">${membrosAtivos().map(m=>`<option value="${m.id}" ${I.padrao.dono===m.id?'selected':''}>${esc(m.empresa)}</option>`).join('')}</select></div>`}</div>
    ${historicoImport(I.alvo,true)}`;
}
async function impArquivo(f){
  if(!f) return; const ext=(f.name.split('.').pop()||'').toLowerCase(); V.imp.nomeArq=f.name;
  try{
    if(ext==='xlsx'||ext==='xls') return impCarregar(await lerExcel(f), f.name);
    const buf=await f.arrayBuffer(); let txt;
    try{ txt=new TextDecoder('utf-8',{fatal:true}).decode(buf); }catch(e){ txt=new TextDecoder('windows-1252').decode(buf); }
    txt=txt.replace(/^﻿/,'');
    if(ext==='vcf' || /^BEGIN:VCARD/im.test(txt)) return impCarregar(lerVcf(txt), f.name, true);
    impCarregar(lerCsv(txt), f.name);
  }catch(e){ toast('Não consegui ler o arquivo: '+esc(e.message)); }
}
function impColar(){ const t=document.getElementById('imp_txt').value; if(!t.trim()){ toast('Cole os dados primeiro.'); return; } V.imp.nomeArq='dados colados'; impCarregar(lerCsv(t),'dados colados'); }
function lerCsv(txt){
  const l1=txt.split(/\r?\n/).find(x=>x.trim())||''; const cand=['\t',';',',','|']; const sep=cand.map(c=>[c,(l1.match(new RegExp(c==='|'?'\\|':c,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[]; let row=[], cel='', q=false;
  for(let i=0;i<txt.length;i++){ const ch=txt[i];
    if(q){ if(ch==='"'){ if(txt[i+1]==='"'){ cel+='"'; i++; } else q=false; } else cel+=ch; continue; }
    if(ch==='"' && cel==='') q=true; else if(ch===sep){ row.push(cel); cel=''; } else if(ch==='\n'||ch==='\r'){ if(ch==='\r'&&txt[i+1]==='\n') i++; row.push(cel); rows.push(row); row=[]; cel=''; } else cel+=ch; }
  if(cel!==''||row.length){ row.push(cel); rows.push(row); }
  return rows.map(r=>r.map(c=>c.trim())).filter(r=>r.some(c=>c));
}
function lerVcf(txt){
  const out=[['Nome','E-mail','Telefone','Empresa','Cargo']];
  txt.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VCARD/i).slice(1).forEach(b=>{
    const g=k=>{ const m=b.match(new RegExp('^'+k+'(?:;[^:]*)?:(.*)$','im')); return m?m[1].replace(/\\,/g,',').replace(/\\;/g,';').trim():''; };
    let nome=g('FN'); if(!nome){ const n=g('N').split(';'); nome=[n[1],n[0]].filter(Boolean).join(' '); }
    out.push([nome, g('EMAIL'), g('TEL'), g('ORG').split(';')[0], g('TITLE')]);
  });
  return out;
}
function lerExcel(f){ return new Promise((ok,erro)=>{
  const go=async()=>{ try{ const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}); const ws=wb.Sheets[wb.SheetNames[0]];
    ok(XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:''}).map(r=>r.map(c=>String(c).trim())).filter(r=>r.some(c=>c))); }catch(e){ erro(e); } };
  if(window.XLSX) return go();
  toast('Carregando o leitor de Excel…',2500);
  const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload=go; s.onerror=()=>erro(new Error('sem conexão para carregar o leitor de Excel; salve como CSV')); document.head.appendChild(s);
}); }
function impCarregar(rows, nome, vcf){
  if(!rows.length){ toast('O arquivo está vazio.'); return; }
  const I=V.imp; I.linhas=rows; I.nomeArq=nome;
  const cfg=IMP[I.alvo]; const cab=rows[0];
  const casa=(txt,c)=>c.sin.some(s=>nrm(txt)===s||nrm(txt).includes(s));
  I.cab = vcf || cab.some(t=>cfg.campos.some(c=>casa(t,c)));
  I.mapa={};
  if(I.cab){
    const livre=i=>!Object.values(I.mapa).includes(i);
    const parcial=/\b(first|last|given|family|primeiro|sobrenome|middle)\b/;
    cfg.campos.forEach(c=>{ const i=cab.findIndex((t,ix)=>livre(ix)&&c.sin.includes(nrm(t))); if(i>=0) I.mapa[c.k]=i; });
    cfg.campos.forEach(c=>{ if(I.mapa[c.k]!==undefined) return; const i=cab.findIndex((t,ix)=>livre(ix)&&casa(t,c)&&!(c.k==='nome'&&parcial.test(nrm(t)))); if(i>=0) I.mapa[c.k]=i; });
  }
  else cfg.campos.forEach((c,i)=>{ if(i<cab.length && !(I.alvo==='net'&&['primeiro','sobrenome'].includes(c.k))) I.mapa[c.k]= I.alvo==='net' ? ({nome:0,email:1,fone:2,empresa:3,cargo:4})[c.k] : i; });
  if(I.alvo==='net' && I.mapa.nome!==undefined && I.mapa.primeiro!==undefined) delete I.mapa.primeiro;
  I.etapa=2; impRender();
}
/* ---------- 2. colunas ---------- */
function impEtapa2(){
  const I=V.imp, cfg=IMP[I.alvo]; const cab=I.linhas[0]; const dados=I.cab?I.linhas.slice(1):I.linhas;
  const nomeCol=i=> I.cab ? (cab[i]||`Coluna ${i+1}`) : `Coluna ${i+1}`;
  const ncol=Math.max(...I.linhas.slice(0,50).map(r=>r.length));
  const usados=Object.entries(I.mapa); const falta=cfg.campos.filter(c=>c.obrig && I.mapa[c.k]===undefined && !(c.k==='nome'&&I.alvo==='net'&&I.mapa.primeiro!==undefined));
  return `<div class="small" style="margin-bottom:10px"><b>${esc(I.nomeArq)}</b> · ${dados.length} linha${dados.length===1?'':'s'} de dados · ${ncol} coluna${ncol===1?'':'s'}
      <label class="check" style="border:0;display:inline-flex;margin-left:12px"><input type="checkbox" ${I.cab?'checked':''} onchange="V.imp.cab=this.checked;impRender()"><span class="tx">a primeira linha é o cabeçalho</span></label></div>
    <div class="mapgrid">${cfg.campos.map(c=>`<div class="mapitem ${I.mapa[c.k]!==undefined?'ok':''}"><label class="fl">${c.nome}${c.obrig?' *':''}</label>
      <select class="inp cmp" onchange="impMapa('${c.k}',this.value)"><option value="">— não importar —</option>${Array.from({length:ncol},(_,i)=>`<option value="${i}" ${I.mapa[c.k]===i?'selected':''}>${esc(nomeCol(i))}${dados[0]&&dados[0][i]?' · ex.: '+esc(String(dados[0][i]).slice(0,24)):''}</option>`).join('')}</select></div>`).join('')}</div>
    ${falta.length?`<div class="note small" style="margin-top:10px;color:var(--red)">Indique a coluna de: ${falta.map(c=>c.nome).join(', ')}.</div>`:''}
    <div class="h3" style="margin:14px 0 6px">Prévia das primeiras linhas</div>
    <div class="tblwrap"><table class="tb"><thead><tr>${Array.from({length:ncol},(_,i)=>{ const k=usados.find(([,v])=>v===i); return `<th>${esc(nomeCol(i))}${k?`<div class="mapto">→ ${cfg.campos.find(c=>c.k===k[0]).nome}</div>`:''}</th>`; }).join('')}</tr></thead>
      <tbody>${dados.slice(0,5).map(r=>`<tr>${Array.from({length:ncol},(_,i)=>`<td class="small">${esc(r[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function impMapa(k,v){ const I=V.imp; if(v===''){ delete I.mapa[k]; } else { const i=+v; Object.keys(I.mapa).forEach(x=>{ if(I.mapa[x]===i) delete I.mapa[x]; }); I.mapa[k]=i; } impRender(); }
/* ---------- 3. revisão ---------- */
function normTipo(t){ const n=nrm(t); if(!n) return {v:'',aviso:'sem tipo'}; const ex=TIPOS_CLIENTE.find(x=>nrm(x)===n); if(ex) return {v:ex};
  const f=TIPO_SIN.find(([,l])=>l.some(s=>n.includes(s))); return f? {v:f[0], aviso:`tipo "${t}" → ${f[0]}`} : {v:t, aviso:`tipo "${t}" fora da lista`}; }
function normSit(t){ const n=nrm(t); if(!n) return null;
  for(const [k,l] of Object.entries(SIT_SIN)) if(l.includes(n)) return k;
  for(const k of ['inativo','prospeccao','ativo']) if(SIT_SIN[k].some(x=>n.includes(x))) return k;
  return undefined; }
function fmtCnpj(d){ return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5'); }
function impValidar(){
  const I=V.imp, cfg=IMP[I.alvo];
  const falta=cfg.campos.filter(c=>c.obrig && I.mapa[c.k]===undefined && !(c.k==='nome'&&I.alvo==='net'&&I.mapa.primeiro!==undefined));
  if(falta.length){ toast('Indique a coluna de '+falta.map(c=>c.nome).join(', ')+'.'); return; }
  const dados=I.cab?I.linhas.slice(1):I.linhas; const pega=(r,k)=>I.mapa[k]!==undefined?String(r[I.mapa[k]]??'').trim():'';
  const vistos={}; I.rev=[];
  dados.forEach((r,ix)=>{ const lin=ix+(I.cab?2:1); const msgs=[]; let status='ok', acao='novo', ref=null;
    if(I.alvo==='clientes'){
      const nome=pega(r,'nome'); let d=soDig(pega(r,'cnpj')); const tp=normTipo(pega(r,'tipo')); let sit=normSit(pega(r,'situacao'));
      if(!nome){ status='erro'; msgs.push('sem nome'); }
      let cnpjF='';
      if(d){ if(d.length<14 && d.length>=12) d=d.padStart(14,'0');
        if(d.length===11){ status='erro'; msgs.push('é um CPF (só empresas)'); } else if(d.length!==14 || !cnpjValido(d)){ status='erro'; msgs.push('CNPJ inválido'); } else cnpjF=fmtCnpj(d); }
      else if(status!=='erro'){ status='aviso'; msgs.push('sem CNPJ: não cruza com outras carteiras'); }
      if(sit===undefined){ if(status==='ok') status='aviso'; msgs.push(`situação "${pega(r,'situacao')}" não reconhecida → ${({ativo:'ativo',inativo:'inativo',prospeccao:'em prospecção'})[I.padrao.situacao]}`); sit=null; }
      if(tp.aviso && status==='ok' && tp.aviso.includes('fora')) status='aviso'; if(tp.aviso && tp.aviso.includes('→')) msgs.push(tp.aviso); else if(tp.aviso && tp.aviso.includes('fora')) msgs.push(tp.aviso);
      const chave = cnpjF || nrm(nome);
      if(status!=='erro' && vistos[chave]){ status='erro'; msgs.push(`repetido no arquivo (linha ${vistos[chave]})`); }
      if(status!=='erro') vistos[chave]=lin;
      const reg={nome, cnpj:cnpjF, tipo:tp.v||'—', situacao:sit||I.padrao.situacao};
      const mem=I.padrao.membro;
      const ex=S.clientes.find(c=>c.membro===mem && ((cnpjF && soDig(c.cnpj)===soDig(cnpjF)) || (!cnpjF && nrm(c.nome)===nrm(nome))));
      if(ex && status!=='erro'){ ref=ex.id; const muda=['nome','tipo','situacao'].filter(k=>reg[k] && reg[k]!=='—' && reg[k]!==ex[k]); if(muda.length){ acao='atualizar'; msgs.push('já na carteira: atualiza '+muda.join(', ')); } else { acao='igual'; msgs.push('já na carteira, sem mudança'); } }
      if(cnpjF){ const outros=[...new Set(S.clientes.filter(c=>c.membro!==mem && soDig(c.cnpj)===soDig(cnpjF)).map(c=>membro(c.membro).empresa))]; if(outros.length) msgs.push('★ em comum com '+outros.join(', ')); }
      I.rev.push({lin, reg, status, msgs, acao, ref, incluir:status!=='erro' && acao!=='igual'});
    } else if(I.alvo==='membros'){
      const empresa=pega(r,'empresa'); let nv=normNivel(pega(r,'nivel')); const email=pega(r,'cemail').toLowerCase().replace(/^mailto:/,'');
      if(!empresa){ status='erro'; msgs.push('sem empresa'); }
      if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ status='erro'; msgs.push('e-mail inválido'); }
      if(nv===undefined){ if(status==='ok') status='aviso'; msgs.push(`nível "${pega(r,'nivel')}" não reconhecido → ${NIVEIS[I.padrao.nivel].nome.toLowerCase()}`); nv=null; }
      if(status!=='erro' && !email){ status='aviso'; msgs.push('sem e-mail de acesso'); }
      if(status!=='erro' && !listaEspec(pega(r,'espec')).length){ if(status==='ok') status='aviso'; msgs.push('sem especialidades'); }
      const chave=nrm(empresa);
      if(status!=='erro' && vistos[chave]){ status='erro'; msgs.push(`repetido no arquivo (linha ${vistos[chave]})`); }
      if(status!=='erro' && email){ const ue=Object.entries(vistos).find(([k])=>k==='@'+email); if(ue){ status='erro'; msgs.push(`e-mail repetido no arquivo (linha ${ue[1]})`); } }
      if(status!=='erro'){ vistos[chave]=lin; if(email) vistos['@'+email]=lin; }
      const reg={empresa, nivel:nv||I.padrao.nivel, cidade:pega(r,'cidade'), site:normSite(pega(r,'site')), espec:listaEspec(pega(r,'espec')), resumo:pega(r,'resumo'),
        contato:{nome:pega(r,'cnome'), cargo:pega(r,'ccargo'), email, fone:pega(r,'cfone')}};
      const ex=S.membros.find(m=>nrm(m.empresa)===chave);
      if(ex && status!=='erro'){ ref=ex.id; const c0=ex.contatos[0]||{};
        const muda=[['nivel','nível'],['cidade','cidade'],['site','site'],['resumo','descrição']].filter(([k])=>reg[k] && reg[k]!==ex[k]).map(([,t])=>t);
        if(reg.espec.length && reg.espec.join('|')!==ex.espec.join('|')) muda.push('especialidades');
        if(['nome','cargo','email','fone'].some(k=>reg.contato[k] && reg.contato[k]!==c0[k])) muda.push('contato');
        if(muda.length){ acao='atualizar'; msgs.push('já na rede: atualiza '+muda.join(', ')); } else { acao='igual'; msgs.push('já na rede, sem mudança'); } }
      I.rev.push({lin, reg, status, msgs, acao, ref, incluir:status!=='erro' && acao!=='igual'});
    } else {
      let nome=pega(r,'nome'); if(!nome) nome=[pega(r,'primeiro'),pega(r,'sobrenome')].filter(Boolean).join(' ');
      const email=pega(r,'email').toLowerCase().replace(/^mailto:/,''), fone=pega(r,'fone');
      if(!nome){ status='erro'; msgs.push('sem nome'); }
      if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ status='erro'; msgs.push('e-mail inválido'); }
      if(!email && !fone && status!=='erro'){ status='aviso'; msgs.push('sem e-mail e sem telefone'); }
      const chave=email||nrm(nome+'|'+pega(r,'empresa'));
      if(status!=='erro' && vistos[chave]){ status='erro'; msgs.push(`repetido no arquivo (linha ${vistos[chave]})`); }
      if(status!=='erro') vistos[chave]=lin;
      const reg={nome, email, fone, empresa:pega(r,'empresa'), cargo:pega(r,'cargo')};
      const ex=S.networking.find(c=>(email && (c.email||'').toLowerCase()===email) || (!email && nrm(c.nome)===nrm(nome) && nrm(c.empresa)===nrm(reg.empresa)));
      if(ex && status!=='erro'){ ref=ex.id; const muda=['fone','empresa','cargo','nome'].filter(k=>reg[k] && reg[k]!==ex[k]); if(muda.length){ acao='atualizar'; msgs.push(`já no Networking (${esc(membro(ex.dono).empresa)}): atualiza `+muda.join(', ')); } else { acao='igual'; msgs.push('já no Networking, sem mudança'); } }
      I.rev.push({lin, reg, status, msgs, acao, ref, incluir:status!=='erro' && acao!=='igual'});
    }
  });
  I.filtro='todos'; I.etapa=3; impRender();
}
const impQtd = () => (V.imp.rev||[]).filter(r=>r.incluir).length;
function impEtapa3(){
  const I=V.imp; const R=I.rev; const net=I.alvo==='net'; const SITL={ativo:'Ativo',inativo:'Inativo',prospeccao:'Em prospecção'};
  const c={novo:R.filter(r=>r.incluir&&r.acao==='novo').length, atualizar:R.filter(r=>r.incluir&&r.acao==='atualizar').length, igual:R.filter(r=>r.acao==='igual').length, erro:R.filter(r=>r.status==='erro').length, aviso:R.filter(r=>r.status==='aviso').length, comum:R.filter(r=>r.msgs.some(m=>m.startsWith('★'))).length};
  const filtros=[['todos','Todas',R.length],['erro','Com erro',c.erro],['aviso','Com aviso',c.aviso],['atualizar','Atualizações',R.filter(r=>r.acao==='atualizar').length],...(net||I.alvo==='membros'?[]:[['comum','Em comum',c.comum]])];
  const l=R.filter(r=>I.filtro==='todos'||(I.filtro==='erro'&&r.status==='erro')||(I.filtro==='aviso'&&r.status==='aviso')||(I.filtro==='atualizar'&&r.acao==='atualizar')||(I.filtro==='comum'&&r.msgs.some(m=>m.startsWith('★'))));
  const mem = I.alvo==='membros';
  const cols = net ? ['nome','email','fone','empresa','cargo'] : mem ? ['empresa','nivel','cidade','espec','cnome','cemail'] : ['nome','cnpj','tipo','situacao'];
  const valor = (r,k) => mem ? ({nivel:NIVEIS[r.reg.nivel].nome, espec:r.reg.espec.join(', '), cnome:r.reg.contato.nome, cemail:r.reg.contato.email})[k] ?? r.reg[k] : k==='situacao'?SITL[r.reg[k]]:r.reg[k];
  return `<div class="grid4" style="margin-bottom:12px">
      <div class="card kpi"><div class="l">Novos</div><div class="v" style="color:var(--green)">${c.novo}</div></div>
      <div class="card kpi"><div class="l">Atualizações</div><div class="v" style="color:var(--teal)">${c.atualizar}</div><div class="d">${c.igual} já existentes sem mudança</div></div>
      <div class="card kpi"><div class="l">Com erro</div><div class="v" style="color:var(--red)">${c.erro}</div><div class="d">ficam de fora</div></div>
      <div class="card kpi"><div class="l">${net||I.alvo==='membros'?'Com aviso':'Em comum com a rede'}</div><div class="v" style="color:${net||I.alvo==='membros'?'var(--amber)':'var(--brass)'}">${net||I.alvo==='membros'?c.aviso:c.comum}</div>${net||I.alvo==='membros'?'':'<div class="d">sinergia com outras carteiras</div>'}</div></div>
    <div class="chips" style="margin-bottom:8px">${filtros.map(([k,t,n])=>`<button class="chip ${I.filtro===k?'on':''}" onclick="V.imp.filtro='${k}';impRender()">${t}<span class="n">${n}</span></button>`).join('')}</div>
    <div class="tblwrap" style="max-height:340px;overflow:auto"><table class="tb impt"><thead><tr><th><input type="checkbox" ${l.filter(r=>r.status!=='erro').every(r=>r.incluir)?'checked':''} onchange="impTodos(this.checked)"></th><th>Linha</th>${cols.map(k=>`<th>${IMP[I.alvo].campos.find(c=>c.k===k)?.nome||k}</th>`).join('')}<th>Resultado</th></tr></thead><tbody>
    ${l.slice(0,300).map(r=>`<tr class="${r.status}"><td><input type="checkbox" ${r.incluir?'checked':''} ${r.status==='erro'?'disabled':''} onchange="V.imp.rev.find(x=>x.lin===${r.lin}).incluir=this.checked;impRender()"></td><td class="tiny muted">${r.lin}</td>
      ${cols.map(k=>`<td class="small">${esc(valor(r,k)||'')}</td>`).join('')}
      <td class="small"><span class="pill ${r.status==='erro'?'t-red':r.acao==='atualizar'?'t-teal':r.acao==='igual'?'t-gray':r.status==='aviso'?'t-amber':'t-green'}">${r.status==='erro'?'erro':r.acao==='atualizar'?'atualiza':r.acao==='igual'?'já existe':r.status==='aviso'?'novo · aviso':'novo'}</span> ${r.msgs.map(m=>`<span class="tiny ${m.startsWith('★')?'comum':'muted'}">${esc(m)}</span>`).join(' · ')}</td></tr>`).join('')}
    </tbody></table></div>${l.length>300?`<div class="tiny muted" style="margin-top:4px">Mostrando 300 de ${l.length} linhas.</div>`:''}
    <div class="tiny muted" style="margin-top:8px">${I.alvo==='membros'?'Cada empresa nova ganha o usuário de acesso do contato principal e entra nos primeiros passos do seu nível. Na atualização, o contato principal é substituído pelo da planilha. Linhas com erro ficam de fora.':net?`Os contatos entram com a origem "${ORIGEM_NET[I.padrao.origem][0]}" e o relacionamento com ${esc(membro(I.padrao.dono).empresa)}.`:`Os clientes entram na carteira de ${esc(membro(I.padrao.membro).empresa)}. Linhas com erro ficam de fora; baixe-as, corrija e importe de novo.`}</div>`;
}
function impTodos(v){ V.imp.rev.forEach(r=>{ if(r.status!=='erro') r.incluir = v ? r.acao!=='igual' : false; }); impRender(); }
function impBaixarErros(){
  const I=V.imp; const cab=I.cab?I.linhas[0]:null; const dados=I.cab?I.linhas.slice(1):I.linhas;
  const err=I.rev.filter(r=>r.status==='erro'); const q=v=>/[;"\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v;
  const linhas=[(cab||dados[0].map((_,i)=>'Coluna '+(i+1))).concat(['Erro'])].concat(err.map(r=>dados[r.lin-(I.cab?2:1)].concat([r.msgs.join(' · ')])));
  baixarTexto(linhas.map(l=>l.map(q).join(';')).join('\n'), (({net:'contatos',membros:'membros'})[I.alvo]||'clientes')+'-com-erro.csv');
}
function impModelo(){ baixarTexto(IMP[V.imp.alvo].modelo, ({net:'modelo-contatos-orchestra.csv',membros:'modelo-membros-orchestra.csv'})[V.imp.alvo]||'modelo-carteira-orchestra.csv'); }
function baixarTexto(txt, nome){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+txt],{type:'text/csv;charset=utf-8'})); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }
/* ---------- 4. aplicar / desfazer ---------- */
function impAplicar(){
  const I=V.imp; const sel=I.rev.filter(r=>r.incluir); const log={id:uid('im'), alvo:I.alvo, em:HOJE_ISO, ts:Date.now(), por:S.me, arquivo:I.nomeArq, membro:I.alvo==='net'?I.padrao.dono:I.padrao.membro, novos:[], antes:[], usuarios:[], ignorados:I.rev.length-sel.length};
  sel.forEach(r=>{
    if(I.alvo==='membros'){
      const g=r.reg, ct=g.contato;
      if(r.acao==='atualizar'){ const m=S.membros.find(x=>x.id===r.ref); log.antes.push(JSON.parse(JSON.stringify(m)));
        ['nivel','cidade','site','resumo'].forEach(k=>{ if(g[k]) m[k]=g[k]; }); if(g.espec.length) m.espec=g.espec;
        if(ct.nome||ct.email){ const c0=m.contatos[0]||{}; m.contatos[0]={nome:ct.nome||c0.nome||'—', cargo:ct.cargo||c0.cargo||'', email:ct.email||c0.email||'', fone:ct.fone||c0.fone||''}; } }
      else { const cores=['#23777E','#3B4BA8','#B8433A','#7A3E78','#2E7D4F','#C27A1C','#1F6FA8','#8C6A1E'];
        const id='m'+(S.membros.length+1)+Math.random().toString(36).slice(2,4);
        S.membros.push({id, empresa:g.empresa, nivel:g.nivel, cidade:g.cidade||'—', desde:HOJE_ISO, site:g.site||'#', cor:cores[S.membros.length%cores.length], espec:g.espec.length?g.espec:['—'], resumo:g.resumo, contatos:[{nome:ct.nome||'—', cargo:ct.cargo, email:ct.email, fone:ct.fone}], onb:{}, importado:log.id});
        log.novos.push(id);
        if(ct.nome){ const u={id:uid('u'), nome:ct.nome, membro:id, email:ct.email, importado:log.id}; S.usuarios.push(u); log.usuarios.push(u.id); } }
    } else if(I.alvo==='clientes'){
      if(r.acao==='atualizar'){ const c=S.clientes.find(x=>x.id===r.ref); log.antes.push({...c}); ['nome','tipo','situacao'].forEach(k=>{ if(r.reg[k]&&r.reg[k]!=='—') c[k]=r.reg[k]; }); c.atualizado=HOJE_ISO; }
      else { const id=uid('c'); S.clientes.push({id, membro:I.padrao.membro, ...r.reg, atualizado:HOJE_ISO, importado:log.id}); log.novos.push(id); }
    } else {
      if(r.acao==='atualizar'){ const c=S.networking.find(x=>x.id===r.ref); log.antes.push({...c}); ['nome','fone','empresa','cargo'].forEach(k=>{ if(r.reg[k]) c[k]=r.reg[k]; }); c.ultima=HOJE_ISO; }
      else { const id=uid('n'); S.networking.push({id, ...r.reg, origem:I.padrao.origem, data:HOJE_ISO, dono:I.padrao.dono, ultima:HOJE_ISO, importado:log.id}); log.novos.push(id); }
    }
  });
  (S.importacoes=S.importacoes||[]).unshift(log); save();
  if(I.alvo==='membros' && log.novos.length){ const nv=S.membros.filter(m=>log.novos.includes(m.id));
    publicar({tipo:'membros', titulo:nv.length===1?`Boas-vindas à ${nv[0].empresa}, novo ${NIVEIS[nv[0].nivel].nome.toLowerCase()}`:`Boas-vindas aos ${nv.length} novos membros da Orchestra`, texto:nv.map(m=>`${m.empresa} (${NIVEIS[m.nivel].nome.toLowerCase()}${m.cidade&&m.cidade!=='—'?', '+m.cidade:''})`).join('; ')+'.'}); }
  if(I.alvo==='clientes' && log.novos.length){ const m=membro(log.membro); const comum=sel.filter(r=>r.msgs.some(x=>x.startsWith('★'))).length;
    publicar({tipo:'membros', publico:'associados', titulo:`${m.empresa} atualizou a carteira compartilhada`, texto:`+${log.novos.length} clientes${comum?`, ${comum} em comum com outros membros`:''}.`, silencioso:true}); }
  I.feito=log.id; I.etapa=4; I.res={novos:log.novos.length, atualizados:log.antes.length, ignorados:log.ignorados}; render(); impRender();
}
function impEtapa4(){ const r=V.imp.res; const net=V.imp.alvo==='net'; const mem=V.imp.alvo==='membros';
  return `<div style="text-align:center;padding:10px 0 4px"><div style="font-size:34px">✓</div><div class="h2">Importação concluída</div>
    <div class="small muted" style="margin-top:4px">${esc(V.imp.nomeArq)}</div></div>
    <div class="grid3" style="margin-top:14px"><div class="card kpi"><div class="l">${net?'Contatos novos':mem?'Membros novos':'Clientes novos'}</div><div class="v" style="color:var(--green)">${r.novos}</div></div>
      <div class="card kpi"><div class="l">Atualizados</div><div class="v" style="color:var(--teal)">${r.atualizados}</div></div><div class="card kpi"><div class="l">Ignorados</div><div class="v muted">${r.ignorados}</div><div class="d">erros, repetidos ou desmarcados</div></div></div>
    ${mem?`<div class="card pad" style="margin-top:12px"><div class="row wrap" style="gap:10px"><div class="grow small"><b>Agora, os logos.</b> Escolha todas as imagens de uma vez (PNG, JPG ou SVG). Cada arquivo é ligado à empresa pelo nome: <span class="muted">qualitin.png → Qualitin</span>.</div><button class="btn pri sm" onclick="logosEmLote()">⇪ Enviar logos</button></div></div>`:''}
    <div class="note teal small" style="margin-top:12px">Se algo saiu errado, "Desfazer importação" remove os registros novos e volta os atualizados ao que eram. Também dá para desfazer depois, pelo histórico de importações.</div>`; }
function desfazerImport(id){
  const log=(S.importacoes||[]).find(x=>x.id===id); if(!log||log.desfeita) return;
  if(!confirm(`Desfazer esta importação? ${log.novos.length} registros novos serão removidos e ${log.antes.length} voltam ao que eram.`)) return;
  const col = ({net:'networking', membros:'membros'})[log.alvo] || 'clientes';
  if(log.usuarios&&log.usuarios.length) S.usuarios=S.usuarios.filter(u=>!log.usuarios.includes(u.id));
  S[col]=S[col].filter(x=>!log.novos.includes(x.id));
  log.antes.forEach(a=>{ const i=S[col].findIndex(x=>x.id===a.id); if(i>=0) S[col][i]=a; });
  log.desfeita=HOJE_ISO; save(); fecharModal(); render(); toast('Importação desfeita.');
}
function historicoImport(alvo, compacto){
  const l=(S.importacoes||[]).filter(x=>x.alvo===alvo && (nivel()==='admin' || x.membro===meuMembro() || x.por===S.me)).slice(0,6);
  if(!l.length) return compacto?'':'';
  return `<div class="${compacto?'':'card pad'}" style="margin-top:${compacto?14:16}px"><div class="h3" style="margin-bottom:6px">Importações recentes</div>
    ${l.map(x=>`<div class="row small" style="padding:5px 0;border-top:1px dashed var(--line)"><span class="grow"><b>${esc(x.arquivo)}</b> <span class="muted">· ${dt(x.em)} · ${esc(usuario(x.por)?.nome||'—')}${alvo==='clientes'?' · carteira de '+esc(membro(x.membro).empresa):''}</span></span>
      <span class="tiny">+${x.novos.length} novos · ${x.antes.length} atualizados</span>${x.desfeita?'<span class="pill t-gray">desfeita</span>':`<button class="btn ghost sm" onclick="desfazerImport('${x.id}')">Desfazer</button>`}</div>`).join('')}</div>`;
}

/* ---------- logos em lote: o nome do arquivo diz de qual empresa é ---------- */
const chaveNome = t => nrm(t).replace(/\b(ltda|me|eireli|s\/?a|sa|consultoria|consultores|assessoria|gestao)\b/g,'').replace(/[^a-z0-9]/g,'');
function logosEmLote(){
  const inp=document.createElement('input'); inp.type='file'; inp.multiple=true; inp.accept='image/png,image/jpeg,image/svg+xml,image/webp';
  inp.onchange=async()=>{ const fs=[...inp.files]; if(!fs.length) return; const ok=[], sem=[];
    const ms=membrosAtivos();
    for(const f of fs){ const base=f.name.replace(/\.[^.]+$/,''), k=chaveNome(base), kc=nrm(base).replace(/[^a-z0-9]/g,'');
      const m=ms.find(x=>nrm(x.empresa).replace(/[^a-z0-9]/g,'')===kc) || ms.find(x=>k && chaveNome(x.empresa)===k) || (k.length>=4 ? ms.find(x=>{ const e=chaveNome(x.empresa); return e.length>=4 && (e.includes(k)||k.includes(e)); }) : null);
      if(!m){ sem.push(f.name); continue; }
      try{ m.logo = await reduzLogo(f); ok.push(`${f.name} → ${m.empresa}`); }catch(e){ sem.push(f.name+' (imagem ilegível)'); } }
    save(); render();
    modal('Logos enviados', `<div class="small"><b>${ok.length} de ${fs.length}</b> ligados a uma empresa.</div>
      ${ok.length?`<div class="tiny muted" style="margin-top:8px">${ok.map(esc).join('<br>')}</div>`:''}
      ${sem.length?`<div class="note small" style="margin-top:10px;color:var(--red)">Sem empresa com esse nome: ${sem.map(esc).join(', ')}. Renomeie o arquivo com o nome da empresa e envie de novo, ou use "Enviar logo" no cartão da empresa.</div>`:''}`,
      `<button class="btn pri" onclick="fecharModal();ir('expertises')">Ver em Expertises</button>`); };
  inp.click();
}
function reduzLogo(f){ return new Promise((ok,erro)=>{ const rd=new FileReader(); rd.onerror=erro;
  rd.onload=()=>{ const img=new Image(); img.onerror=erro; img.onload=()=>{ const k=Math.min(1, 360/img.width, 140/img.height); const cv=document.createElement('canvas'); cv.width=Math.round(img.width*k)||1; cv.height=Math.round(img.height*k)||1;
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); ok(cv.toDataURL('image/png')); }; img.src=rd.result; }; rd.readAsDataURL(f); }); }
