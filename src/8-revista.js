
/* =====================================================================
   A — NOVIDADES E OPORTUNIDADES em formato de revista.
   Cada notícia / oportunidade: marcar como lido · curtir · compartilhar.
   Compartilhar prepara o e-mail (copiar) e envia se houver disparador.
   Estado: S.inter = {lidos:{usuario:{chave:ts}}, likes:{chave:[usuario]}, shares:{chave:n}}
   chave = 'n:'+id (notícia) | 'o:'+id (oportunidade)
   ===================================================================== */
const PROVEDORES = ['SMTP próprio','SendGrid','Resend','Amazon SES','Microsoft 365','Google Workspace'];
function normalizaInter(){
  if(!S.config.disparador) S.config.disparador={ativo:false,provedor:'SMTP próprio',remetente:'',nome:'Orchestra',chaveFim:''};
  if(S.inter) return;
  S.inter={lidos:{},likes:{},shares:{}};
  const corte=addDias(HOJE_ISO,-12);
  S.usuarios.forEach(u=>{ const l=S.inter.lidos[u.id]={}; S.news.forEach(n=>{ if(n.data<corte) l['n:'+n.id]=1; }); S.ops.forEach(o=>{ if(o.data<corte) l['o:'+o.id]=1; }); });
  S.news.concat(S.ops).forEach(x=>{ const k=(x.titulo&&x.cliente?'o:':'n:')+x.id; const us=S.usuarios.filter(u=>!u.admin && hashStr(u.id+x.id)%4===0).map(u=>u.id); if(us.length) S.inter.likes[k]=us; if(hashStr(x.id)%3===0) S.inter.shares[k]=1+hashStr(x.id)%4; });
}
const kN = id=>'n:'+id, kO = id=>'o:'+id;
/* cor do cabeçalho de cada notícia = cor da editoria */
const NEWS_COR = {comunidade:'#3B4BA8', prospeccao:'#1F7A80', oportunidade:'#A3456F', evento:'#B8661A', contrato:'#2E7D4F', membros:'#6E6592', campanha:'#8C6D12', projeto:'#4F5B70'};
/* potencial da oportunidade (valor estimado) */
const POTENCIAL = {
  alto: {nome:'Alto potencial',  faixa:'≥ R$ 150 mil',      cor:'#9A5B00'},
  medio:{nome:'Médio potencial', faixa:'R$ 80 a 150 mil',   cor:'#1F7A80'},
  baixo:{nome:'Baixo potencial', faixa:'< R$ 80 mil',       cor:'#6B7689'},
};
const potencialDe = v => v>=150000 ? POTENCIAL.alto : v>=80000 ? POTENCIAL.medio : POTENCIAL.baixo;
const lido = k => !!((S.inter.lidos[S.me]||{})[k]);
const curtiu = k => (S.inter.likes[k]||[]).includes(S.me);
function marcaLido(k, v=true){ const l=S.inter.lidos[S.me]=S.inter.lidos[S.me]||{}; if(v) l[k]=Date.now(); else delete l[k]; save(); }
function naoLidas(){ normalizaInter(); return newsVisiveis().filter(n=>!lido(kN(n.id))).length; }
function abrirItem(k){ return k.startsWith('n:') ? abrirNews(k.slice(2)) : abrirOp(k.slice(2)); }
const modalAberto = () => !!document.querySelector('#layer .ovl');
function togLido(k){ marcaLido(k, !lido(k)); render(); if(modalAberto()) abrirItem(k); }
function togLike(k){ const l=S.inter.likes[k]=S.inter.likes[k]||[]; const i=l.indexOf(S.me); if(i>=0) l.splice(i,1); else l.push(S.me); save(); render(); if(modalAberto()) abrirItem(k); }
/* remover da minha revista: só para quem removeu, e só depois de lida (guardado junto dos lidos, chave 'x:'+k) */
const removida = k => !!((S.inter.lidos[S.me]||{})['x:'+k]);
function removerNews(k){ if(!lido(k)) return toast('Leia a notícia antes de removê-la.'); (S.inter.lidos[S.me]=S.inter.lidos[S.me]||{})['x:'+k]=Date.now(); save(); if(modalAberto()) fecharModal(); render(); toast('Notícia removida da sua revista. As demais pessoas continuam vendo.'); }
function restaurarNews(){ const l=S.inter.lidos[S.me]||{}; const n=Object.keys(l).filter(c=>c.startsWith('x:n:')).length; Object.keys(l).forEach(c=>{ if(c.startsWith('x:n:')) delete l[c]; }); save(); render(); toast(`${n} notícia${n>1?'s':''} de volta à sua revista.`); }
function removerLidas(){ const ls=newsVisiveis().filter(n=>lido(kN(n.id))&&!removida(kN(n.id))); const l=S.inter.lidos[S.me]=S.inter.lidos[S.me]||{}; ls.forEach(n=>l['x:'+kN(n.id)]=Date.now()); save(); render(); toast(`${ls.length} notícia${ls.length>1?'s lidas removidas':' lida removida'} da sua revista.`); }
function marcarTudoLido(){ newsVisiveis().forEach(n=>{ (S.inter.lidos[S.me]=S.inter.lidos[S.me]||{})[kN(n.id)]=Date.now(); }); save(); render(); toast('Todas as notícias marcadas como lidas.'); }
const IC = {
  ok:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  heart:f=>`<svg width="13" height="13" viewBox="0 0 24 24" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  lixo:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  share:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>',
};
function actBar(k, compacto=false){
  const L=lido(k), C=curtiu(k), nl=(S.inter.likes[k]||[]).length, ns=S.inter.shares[k]||0;
  const quem=(S.inter.likes[k]||[]).map(u=>usuario(u)?.nome).filter(Boolean).join(', ');
  return `<div class="acts ${compacto?'cpt':''}" onclick="event.stopPropagation()">
    <button class="act ${L?'on lido':''}" onclick="togLido('${k}')" title="${L?'Marcar como não lido':'Marcar como lido'}">${IC.ok}${compacto?'':`<span>${L?'Lido':'Marcar como lido'}</span>`}</button>
    <button class="act like ${C?'on':''}" onclick="togLike('${k}')" title="${quem?esc('Curtiram: '+quem):'Curtir'}">${IC.heart(C)}<span>${nl||''}</span></button>
    <button class="act" onclick="compartilhar('${k}')" title="Compartilhar por e-mail">${IC.share}${compacto?'':'<span>Compartilhar</span>'}${ns?`<span class="n">${ns}</span>`:''}</button>
    ${L&&k.startsWith('n:')?`<button class="act rem" onclick="removerNews('${k}')" title="Remover da minha revista">${IC.lixo}${compacto?'':'<span>Remover</span>'}</button>`:''}</div>`;
}
function edicao(){
  const d=new Date(HOJE); const dow=(d.getDay()+6)%7; const seg=new Date(d); seg.setDate(d.getDate()-dow); const dom=new Date(seg); dom.setDate(seg.getDate()+6);
  const ini=new Date(d.getFullYear(),0,1); const n=Math.ceil(((seg-ini)/864e5+1)/7)+1;
  return {n, periodo:`${seg.getDate()} de ${MESES[seg.getMonth()]} a ${dom.getDate()} de ${MESES[dom.getMonth()]} de ${dom.getFullYear()}`};
}
const byline = n => `${avU(n.autor,'sm')}<span>por <b>${esc(usuario(n.autor)?.nome||'—')}</b>${usuario(n.autor)?.membro?' · '+esc(membro(usuario(n.autor).membro).empresa):''}</span>`;

function vNovidades(){
  normalizaInter();
  const nrem=newsVisiveis().filter(n=>removida(kN(n.id))).length, nlidas=newsVisiveis().filter(n=>lido(kN(n.id))&&!removida(kN(n.id))).length;
  const todas=newsVisiveis().filter(n=>!removida(kN(n.id))); const cont={}; todas.forEach(n=>cont[n.tipo]=(cont[n.tipo]||0)+1);
  const lista = V.newsFiltro==='todas'? todas : todas.filter(n=>n.tipo===V.newsFiltro);
  const ed=edicao(); const nl=todas.filter(n=>!lido(kN(n.id))).length;
  const capaI=lista.findIndex(n=>n.destaque); const capa=lista[capaI>=0?capaI:0];
  const resto=lista.filter(n=>n!==capa); const materias=resto.slice(0,6), notas=resto.slice(6);
  const hdr = (n,big) => `<header class="bxh" style="--hc:${NEWS_COR[n.tipo]}"><div class="bxk"><span>${TIPO_NEWS[n.tipo].nome}${n.publico==='associados'?' · só associados':''}</span><span class="grow"></span>${lido(kN(n.id))?'<span class="lidotag">✓ lido</span>':'<span class="nova">nova</span>'}<span>${dtc(n.data)}</span></div>
      <${big?'h2':'h3'} class="serif">${esc(n.titulo)}</${big?'h2':'h3'}></header>`;
  const capaH = capa ? `<article class="bx capa ${lido(kN(capa.id))?'lida':''}" onclick="abrirNews('${capa.id}')">${hdr(capa,true)}
      <div class="bxb"><p class="deck dropcap">${esc(capa.texto)}</p><div class="byl">${byline(capa)}</div>${actBar(kN(capa.id))}</div></article>` : `<div class="bx"><div class="empty">${nrem&&!todas.length?'Você removeu todas as notícias lidas. As novas aparecem aqui.':'Nada nesta editoria.'}</div></div>`;
  const mat = n => `<article class="bx materia ${lido(kN(n.id))?'lida':''}" onclick="abrirNews('${n.id}')">${hdr(n)}
      <div class="bxb"><p>${esc(n.texto)}</p><div class="byl">${byline(n)}</div>${actBar(kN(n.id),true)}</div></article>`;
  const nota = n => `<article class="bx nota ${lido(kN(n.id))?'lida':''}" onclick="abrirNews('${n.id}')">${hdr(n)}<div class="bxb">${actBar(kN(n.id),true)}</div></article>`;
  const cadNews = `<section class="caderno">
    <div class="cadhead"><span class="cadlbl">Caderno</span><h2 class="serif">Novidades</h2><span class="grow"></span>${pode('r_postar')?`<button class="btn pri sm" onclick="novaNews()">${ICON.plus} Postar novidade</button>`:''}</div>
    <nav class="editorias"><button class="${V.newsFiltro==='todas'?'on':''}" onclick="V.newsFiltro='todas';render()">Todas <span>${todas.length}</span></button>${Object.keys(TIPO_NEWS).filter(t=>cont[t]).map(t=>`<button class="${V.newsFiltro===t?'on':''}" onclick="V.newsFiltro='${t}';render()">${TIPO_NEWS[t].nome} <span>${cont[t]}</span></button>`).join('')}</nav>
    <div class="gcanvas">${capaH}
    ${materias.length?`<div class="secao">Nesta edição</div><div class="bgrid">${materias.map(mat).join('')}</div>`:''}
    ${notas.length?`<div class="secao">Notas rápidas</div><div class="bgrid three">${notas.map(nota).join('')}</div>`:''}</div>
  </section>`;
  const cadOp = pode('r_oport') ? opCol() : `<section class="caderno"><div class="cadhead"><span class="cadlbl">Caderno</span><h2 class="serif">Negócios na rede</h2></div>${lockBox('As oportunidades identificadas e compartilhadas são exclusivas dos associados.')}</section>`;
  return `<div class="revista">
    <header class="mast">
      <div class="mast-top"><span>Edição nº ${ed.n}</span><span class="grow">${ed.periodo}</span><span>${nl?`<b>${nl}</b> não lida${nl>1?'s':''}`:'tudo lido ✓'}</span>${nl?`<button class="btn ghost sm" onclick="marcarTudoLido()">Marcar tudo como lido</button>`:''}${nlidas?`<button class="btn ghost sm" onclick="removerLidas()" title="Tira da sua revista as notícias já lidas">Remover as lidas</button>`:''}${nrem?`<button class="btn ghost sm" onclick="restaurarNews()" title="Traz de volta as notícias que você removeu">Restaurar removidas (${nrem})</button>`:''}</div>
      <div class="mast-title"><div><div class="mt serif">Em sintonia</div><div class="ms"><b>a revista da Orchestra</b> · novidades, negócios e gente que faz a rede acontecer</div></div><span class="grow"></span><span class="mlogo">${LOGO_COR}</span></div>
    </header>
    <div class="cadernos">${cadNews}${cadOp}</div></div>`;
}
function opCol(){
  normalizaInter();
  const adm = nivel()==='admin';
  const tabs = adm ? [['minhas','Todas'],['abertas','Abertas a todos']] : [['minhas','Identificadas por mim'],['comigo','Compartilhadas comigo'],['abertas','Abertas a todos'],['todas','Todas']];
  if(!tabs.some(t=>t[0]===V.opFiltro)) V.opFiltro=tabs[0][0];
  const l = opsDoFiltro(V.opFiltro);
  const minhas = opsDoFiltro('minhas'); const ganhas = minhas.filter(o=>o.status==='Ganha');
  const resumo = V.opFiltro==='minhas' && !adm ? `<div class="olho">Você encaminhou <b>${minhas.length}</b> oportunidades: <b>${ganhas.length}</b> ganhas (${brlK(ganhas.reduce((s,o)=>s+o.valor,0))}) e <b>${minhas.filter(o=>!['Ganha','Perdida'].includes(o.status)).length}</b> em andamento. A barra mostra a evolução registrada por quem recebeu.</div>` : '';
  return `<section class="caderno negocios">
    <div class="cadhead"><span class="cadlbl">Caderno</span><h2 class="serif">Negócios na rede</h2><span class="grow"></span><button class="btn brass sm" onclick="novaOp()">${ICON.plus} Nova oportunidade</button></div>
    <nav class="editorias">${tabs.map(([k,t])=>`<button class="${V.opFiltro===k?'on':''}" onclick="V.opFiltro='${k}';render()">${t} <span>${opsDoFiltro(k).length}</span></button>`).join('')}</nav>
    ${resumo}
    <div class="legend potleg">${Object.values(POTENCIAL).map(p=>`<span><i style="background:${p.cor}"></i>${p.nome} <span class="muted">(${p.faixa})</span></span>`).join('')}</div>
    <div class="gcanvas opcanvas">${l.length? l.map(opItem).join('') : '<div class="bx"><div class="empty">Nenhuma oportunidade neste filtro.</div></div>'}</div></section>`;
}
function opItem(o){
  const k=kO(o.id); const pt=potencialDe(o.valor);
  const idx = o.status==='Perdida' ? o.hist.filter(h=>h.status!=='Perdida').length-1 : OP_ETAPAS.indexOf(o.status);
  const ult = o.hist[o.hist.length-1];
  const para = o.para==='associados' ? '<span class="tag t-brass">Todos os associados</span>' : o.para.map(m=>`${avM(m,'sm')} <span>${esc(membro(m).empresa)}</span>`).join(' ');
  return `<article class="bx opbx ${lido(k)?'lida':''} ${['Ganha','Perdida'].includes(o.status)?'fechada':''}" style="--pc:${pt.cor}" onclick="abrirOp('${o.id}')">
    <header class="oph"><div class="bxk"><span class="potlbl">${pt.nome}</span>${pode('r_valores')?`<b>${brlK(o.valor)}</b>`:''}<span class="grow"></span>${lido(k)?'<span class="lidotag">✓ lido</span>':'<span class="nova">nova</span>'}</div>
      <h3 class="serif">${esc(o.titulo)}</h3></header>
    <div class="bxb"><div class="kline"><span class="pill ${OP_STATUS_CLS[o.status]}">${o.status}</span><span class="tiny muted">${esc(o.especialidade)}</span></div>
    <div class="small" style="margin-top:6px"><b>${esc(o.cliente)}</b> <span class="muted">· ${dtc(o.data)}</span></div>
    <div class="flow">${avM(o.autor,'sm')}<span>${esc(membro(o.autor).empresa)}</span>${ICON.arrow}${para}</div>
    <div class="steps ${o.status==='Ganha'?'win':o.status==='Perdida'?'lost':''}">${OP_ETAPAS.map((e,i)=>`<i class="${i<=idx?'on':''}" title="${e}"></i>`).join('')}</div>
    ${ult&&ult.nota?`<div class="tiny muted" style="margin-top:6px">Último registro (${dtc(ult.data)}, ${esc(membro(ult.quem).empresa)}): ${esc(ult.nota)}</div>`:''}
    ${actBar(k,true)}</div></article>`;
}
function abrirNews(id){
  const n=S.news.find(x=>x.id===id); const k=kN(id); if(!lido(k)){ marcaLido(k); render(); }
  const irRef = n.ref ? ({op:['novidades',`abrirOp('${n.ref.id}')`],prosp:[pode('prospeccao')?'prospeccao':'minhasprosp',`abrirProsp('${n.ref.id}')`],proj:['projetos',`abrirProj('${n.ref.id}')`],evento:['eventos',`V.evSel='${n.ref.id}'`],camp:['campanhas',`V.campSel='${n.ref.id}'`]})[n.ref.mod] : null;
  const podeIr = irRef && pode(irRef[0]) && liberado(irRef[0]) && (n.ref.mod!=='op'||pode('r_oport'));
  modal(`<span class="kick ${TIPO_NEWS[n.tipo].cls}">${TIPO_NEWS[n.tipo].nome}</span>`, `<article class="leitura">
    <h2 class="serif">${esc(n.titulo)}</h2>
    <div class="byl" style="margin:8px 0 14px">${byline(n)}<span class="muted">· ${dt(n.data)}</span></div>
    <p class="deck dropcap">${esc(n.texto)||'<span class="muted">Sem texto.</span>'}</p>
    ${actBar(k)}
    <div class="note teal small" style="margin-top:14px">${ICON.mail} Enviada por e-mail para ${n.publico==='associados'?'os associados':'a comunidade'}${n.disparo.qtd?` (${n.disparo.qtd} contatos)`:''} &nbsp;·&nbsp; ${ICON.wa} publicada no grupo "${esc(S.config.whatsGrupo)}"</div></article>`,
    `${podeIr?`<button class="btn" onclick="fecharModal();${irRef[1]?irRef[1]+';':''}${irRef[0]!=='novidades'?`ir('${irRef[0]}')`:''}">Abrir origem ${ICON.arrow}</button>`:''}<button class="btn pri" onclick="fecharModal()">Fechar</button>`);
}

/* ----- compartilhar por e-mail ----- */
function msgCompartilhar(k){
  const quem=eu(); const assin = quem.admin? quem.nome : `${quem.nome}\n${membro(quem.membro).empresa}`;
  if(k.startsWith('n:')){ const n=S.news.find(x=>x.id===k.slice(2));
    return {assunto:`[Em sintonia] ${n.titulo}`, corpo:`Olá,\n\nCompartilho esta notícia da Em sintonia, a revista da Orchestra:\n\n${n.titulo.toUpperCase()}\n${n.texto}\n\n— ${TIPO_NEWS[n.tipo].nome} · ${dt(n.data)} · por ${usuario(n.autor)?.nome||'—'}\n\nAbraço,\n${assin}`}; }
  const o=S.ops.find(x=>x.id===k.slice(2));
  return {assunto:`[Orchestra · oportunidade] ${o.cliente}: ${o.titulo}`, corpo:`Olá,\n\nQuero compartilhar uma oportunidade identificada na rede Orchestra:\n\n${o.titulo.toUpperCase()}\nCliente: ${o.cliente}\nEspecialidade: ${o.especialidade}\nSituação: ${o.status}\n\n${o.descricao}\n\nSe fizer sentido para você, me avise e eu faço a ponte.\n\nAbraço,\n${assin}`};
}
function compartilhar(k){
  const m=msgCompartilhar(k); const d=S.config.disparador; const adm=nivel()==='admin';
  const emails=[...new Set(membrosAtivos().flatMap(x=>x.contatos.map(c=>`${c.nome} <${c.email}>`)).concat(pode('networking')?S.networking.map(c=>`${c.nome} <${c.email}>`):[]))];
  V.shareK=k;
  modal(`${IC.share} Compartilhar por e-mail`, `
    <div class="fgrid"><div class="full"><label class="fl">Para <span class="muted">(vários: separe por vírgula)</span></label><input class="inp" id="sh_p" list="dl_mail" placeholder="nome@empresa.com.br"><datalist id="dl_mail">${emails.map(e=>`<option value="${esc(e)}">`).join('')}</datalist></div>
      <div class="full"><label class="fl">Assunto</label><input class="inp" id="sh_a" value="${esc(m.assunto)}"></div>
      <div class="full"><label class="fl">Mensagem</label><textarea class="inp" id="sh_c" rows="12" style="font-size:12.8px;line-height:1.5">${esc(m.corpo)}</textarea></div></div>
    ${k.startsWith('o:')?'<div class="tiny muted" style="margin-top:6px">O valor estimado da oportunidade não entra na mensagem.</div>':''}
    <div class="note ${d.ativo?'teal':''} small" style="margin-top:12px">${d.ativo?`${ICON.mail} Disparador ativo: <b>${esc(d.provedor)}</b>, remetente <b>${esc(d.nome)} &lt;${esc(d.remetente)}&gt;</b>. Você pode enviar daqui mesmo.`
      :`Nenhum disparador de e-mail cadastrado. Copie a mensagem e cole no seu e-mail. ${adm?`<a href="#" onclick="fecharModal();ir('config');setTimeout(()=>document.getElementById('cfg_disp')?.scrollIntoView({behavior:'smooth'}),80);return false">Cadastrar disparador</a>`:'Para enviar direto daqui, a coordenação cadastra um disparador em Configuração.'}`}</div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn" onclick="copiarMsg()">Copiar mensagem</button>${d.ativo?`<button class="btn pri" onclick="enviarMsg()">${ICON.mail} Enviar</button>`:''}`,'wide');
}
function contaShare(){ const k=V.shareK; S.inter.shares[k]=(S.inter.shares[k]||0)+1; marcaLido(k); save(); }
async function copiarMsg(){
  const txt=`${val('sh_p')?'Para: '+val('sh_p')+'\n':''}Assunto: ${val('sh_a')}\n\n${document.getElementById('sh_c').value}`;
  let ok=false; try{ await navigator.clipboard.writeText(txt); ok=true; }catch(e){ const t=document.getElementById('sh_c'); t.value=txt; t.select(); try{ ok=document.execCommand('copy'); }catch(_){} }
  contaShare(); fecharModal(); render(); toast(ok?'Mensagem copiada. É só colar no seu e-mail.':'Selecione o texto e copie com Cmd+C.');
}
function enviarMsg(){
  const para=val('sh_p'); const d=S.config.disparador;
  const lst=para.split(',').map(s=>s.trim()).filter(Boolean); if(!lst.length || lst.some(e=>!/[^\s<@]+@[^\s>@]+\.[^\s>@]+/.test(e))){ toast('Informe ao menos um e-mail válido em "Para".'); return; }
  S.disparos.unshift({id:uid('d'),ts:Date.now(),data:HOJE_ISO,canal:'email',para:lst.join(', ')+' · compartilhado por '+eu().nome,assunto:val('sh_a'),corpo:document.getElementById('sh_c').value});
  contaShare(); fecharModal(); render(); toast(`<div>${ICON.mail}</div><div><b>E-mail enviado</b> via ${esc(d.provedor)} para ${lst.length} destinatário${lst.length>1?'s':''}.</div>`);
}

/* ----- disparador de e-mail (Configuração) ----- */
function cardDisparador(){
  const d=S.config.disparador;
  return `<div class="card pad" id="cfg_disp"><div class="row" style="margin-bottom:12px"><div class="h2 grow">Disparador de e-mail</div><span class="pill ${d.ativo?'t-green':'t-gray'}">${d.ativo?'ativo':'não cadastrado'}</span></div>
    <div class="fgrid">
      <div><label class="fl">Provedor</label><select class="inp" id="dp_p">${PROVEDORES.map(p=>`<option ${d.provedor===p?'selected':''}>${p}</option>`).join('')}</select></div>
      <div><label class="fl">Nome do remetente</label><input class="inp" id="dp_n" value="${esc(d.nome||'Orchestra')}"></div>
      <div class="full"><label class="fl">E-mail remetente</label><input class="inp" id="dp_r" type="email" value="${esc(d.remetente||'')}" placeholder="comunidade@orchestra.com.br"></div>
      <div class="full"><label class="fl">Chave de API / senha SMTP</label><input class="inp" id="dp_k" type="password" autocomplete="off" placeholder="${d.chaveFim?'•••• '+esc(d.chaveFim)+' (guardada)':'cole a chave do provedor'}"></div>
      <div class="full tiny muted">Com o disparador ativo, o botão "Compartilhar" de cada notícia e oportunidade ganha a opção <b>Enviar</b>. Sem ele, a mensagem fica pronta para copiar. No protótipo a chave não é gravada; ficam só os 4 últimos caracteres, para identificação.</div></div>
    <div class="tfoot">${d.ativo?`<button class="btn" onclick="S.config.disparador.ativo=false;save();render()">Desativar</button>`:''}<button class="btn pri" onclick="ativarDisparador()">${d.ativo?'Salvar':'Testar e ativar'}</button></div></div>`;
}
function ativarDisparador(){
  const r=val('dp_r'), k=val('dp_k'), d=S.config.disparador;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)){ toast('Informe um e-mail remetente válido.'); return; }
  if(!k && !d.chaveFim){ toast('Informe a chave de API ou a senha SMTP.'); return; }
  Object.assign(d,{provedor:val('dp_p'),nome:val('dp_n')||'Orchestra',remetente:r,ativo:true}); if(k) d.chaveFim=k.slice(-4);
  save(); render(); toast(`<div>✓</div><div><b>Disparador ativo</b> (${esc(d.provedor)}). E-mail de teste enviado para ${esc(r)}.</div>`);
}
