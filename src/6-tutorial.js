
/* =====================================================================
   PRIMEIROS PASSOS — tutorial por tipo de membro. Cada passo concluído
   libera itens do menu; ao terminar, o menu do nível aparece inteiro.
   Estado: membro.onb = {passoId: dataISO}.
   ===================================================================== */
const TUT = {
  associado:[
    {id:'perfil',   nome:'Perfil da sua empresa',        libera:['expertises','estrutura'], porque:'É assim que os outros membros encontram a sua especialidade quando identificam uma oportunidade.'},
    {id:'carteira', nome:'Sua carteira de clientes ativos', libera:['clientes'], porque:'Com as carteiras cruzadas pelo CNPJ, a coordenação encontra clientes em comum e oportunidades de sinergia. Só nome, CNPJ e tipo; nada de valores.'},
    {id:'oport',    nome:'Sua primeira oportunidade',    libera:[],  porque:'Oportunidade que você vê num cliente e que outro membro pode atender. Ela circula entre os associados e entra na pauta do encontro mensal.'},
    {id:'agenda',   nome:'Agenda Orchestra',          libera:[],     porque:'Os encontros mensais seguem uma pauta padrão, o happy hour é informal e o Planejamento Estratégico acontece uma vez por ano.'},
    {id:'projetos', nome:'Seus projetos na órbita Orchestra', libera:['projetos','contratos','resultados','prospeccao','campanhas','eventos','networking'], porque:'Se você lidera um projeto, quem cadastra e atualiza os marcos é você. Eles são sincronizados com o PAA Quattrus.'},
  ],
  parceiro:[
    {id:'perfil',   nome:'Perfil da sua empresa',        libera:['expertises','estrutura'], porque:'É assim que associados e parceiros encontram a sua especialidade.'},
    {id:'carteira', nome:'Sua carteira: ativos, inativos e em prospecção', libera:['clientes'], porque:'O cruzamento pelo CNPJ mostra onde a rede já está presente. Só nome, CNPJ, tipo e situação.'},
    {id:'apresent', nome:'Apresente-se à comunidade',    libera:[],  porque:'Toda novidade vai por e-mail e para o grupo de WhatsApp da Orchestra.'},
    {id:'agenda',   nome:'Agenda Orchestra',          libera:['projetos','minhasprosp'], porque:'Os parceiros participam dos encontros mensais e dos happy hours.'},
  ],
  indicado:[
    {id:'perfil',   nome:'Perfil da sua empresa',        libera:['expertises','estrutura'], porque:'A rede é o seu ponto de contato com associados e parceiros.'},
    {id:'agenda',   nome:'Agenda Orchestra',          libera:['minhasprosp','meusprojetos'], porque:'Os indicados participam dos encontros mensais e dos happy hours.'},
  ],
};
const EM_INTEGRACAO = {m6:{perfil:'2026-08-22'}, m9:{}, m11:{}};
function normalizaOnb(){
  S.membros.forEach(m=>{ if(m.onb===undefined){ m.onb = EM_INTEGRACAO[m.id] ? {...EM_INTEGRACAO[m.id]} : Object.fromEntries((TUT[m.nivel]||[]).map(p=>[p.id,m.desde])); } });
}
const passosDe = m => TUT[m.nivel]||[];
const PASSO_CURTO = {perfil:'Perfil', carteira:'Carteira', oport:'Oportunidade', apresent:'Apresentação', agenda:'Agenda Orchestra', projetos:'Projetos'};
/* uma pílula por passo: concluído em destaque com ✓ e a data no título; o próximo marcado */
function pilulasPassos(m, claro){ const ps=passosDe(m), prox=ps.find(p=>!(m.onb||{})[p.id]);
  return `<div class="tpassos ${claro?'claro':''}">${ps.map(p=>{ const f=(m.onb||{})[p.id];
    return `<span class="tp ${f?'ok':p===prox?'cur':''}" title="${esc(p.nome)}: ${f?'concluído em '+dt(f):p===prox?'próximo passo':'a fazer'}">${f?'✓ ':''}${esc(PASSO_CURTO[p.id]||p.nome)}</span>`; }).join('')}</div>`; }
const onbCompleto = m => passosDe(m).every(p=>m.onb&&m.onb[p.id]);
const temTutorial = () => nivel()!=='admin' && !!meuMembro();
// abertos desde o primeiro acesso, sem depender dos primeiros passos
const SEMPRE_LIBERADO = ['novidades','agenda'];
function liberado(mod){
  if(nivel()==='admin') return true;
  const m=membro(meuMembro());
  if(onbCompleto(m)){ if(m.nivel==='indicado' && reportesPendentes(m.id).length) return mod==='meusprojetos'; return !(bloqueadoMensal(m) && !(S.acesso[mod]||{}).indicado); }
  if(SEMPRE_LIBERADO.includes(mod)) return true;
  return passosDe(m).some(p=>m.onb[p.id] && p.libera.includes(mod));
}
function primeiraView(){
  if(V.confirmar && !V.confirmarFeito) return 'agenda';   // veio do link da mensagem de confirmação
  if(temTutorial() && !onbCompleto(membro(meuMembro()))) return 'tutorial';
  if(temTutorial() && nivel()==='indicado' && reportesPendentes(meuMembro()).length) return 'meusprojetos';
  if(temTutorial() && bloqueadoMensal(membro(meuMembro()))) return 'mensal';
  const m = MODULOS.find(x=>pode(x.id)&&liberado(x.id)); return m? m.id : 'tutorial';
}
function concluirPasso(pid){
  const m=membro(meuMembro()); const passo=passosDe(m).find(p=>p.id===pid);
  const antes = new Set(MODULOS.filter(x=>pode(x.id)&&liberado(x.id)).map(x=>x.id));
  m.onb[pid]=HOJE_ISO; save();
  const novos = MODULOS.filter(x=>pode(x.id)&&liberado(x.id)&&!antes.has(x.id));
  V.novoMenu = (V.novoMenu||[]).concat(novos.map(x=>x.id));
  if(onbCompleto(m)){
    publicar({tipo:'membros', titulo:`${m.empresa} concluiu a integração à Orchestra`, texto:`Perfil, carteira e agenda em dia. Especialidades: ${m.espec.join(', ')}.`, silencioso:true});
    toast(`<div>🎉</div><div><b>Integração concluída!</b><br>O menu completo de ${NIVEIS[m.nivel].nome.toLowerCase()} já está disponível.</div>`,6000);
  } else if(novos.length) toast(`<div>✓</div><div><b>${esc(passo.nome)}</b> concluído.<br>Novo no menu: ${novos.map(x=>`<b>${x.lt} · ${x.curto}</b>`).join(', ')}</div>`,5000);
  V.tutAberto=null; render();
}
function vTutorial(){
  const m=membro(meuMembro()); const ps=passosDe(m); const feitos=ps.filter(p=>m.onb[p.id]).length; const completo=feitos===ps.length;
  const atual = ps.find(p=>!m.onb[p.id]); const aberto = V.tutAberto || (atual&&atual.id);
  const acessiveis = MODULOS.filter(x=>pode(x.id));
  const primeiroNome = (eu().nome||'').split(' ')[0];
  const passo = (p,i) => { const ok=!!m.onb[p.id]; const ab=aberto===p.id; const cur=atual&&atual.id===p.id;
    return `<div class="card tstep ${ok?'ok':''} ${cur?'cur':''}">
      <div class="tsh" onclick="V.tutAberto=${ab?'null':`'${p.id}'`};render()"><span class="tnum">${ok?'✓':i+1}</span><div class="grow"><div class="h3">${esc(p.nome)}</div>
        <div class="tiny muted">${ok?`concluído em ${dt(m.onb[p.id])}`:cur?'passo atual':'a seguir'}${p.libera.filter(x=>pode(x)).length?' · libera '+p.libera.filter(x=>pode(x)).map(x=>{const mm=MODULOS.find(y=>y.id===x);return `<b>${mm.lt} · ${mm.curto}</b>`;}).join(', '):''}</div></div>
        <span class="muted small">${ab?'▴':'▾'}</span></div>
      ${ab?`<div class="tsb"><div class="small" style="color:var(--ink2);margin-bottom:12px">${esc(p.porque)}</div>${blocoComo(p.id,m)}${(TUT_CORPO[p.id]||(()=>''))(m,ok)}</div>`:''}</div>`; };
  return `<div class="tut">
    <div class="card pad thero"><div class="row wrap" style="gap:16px">
      <div class="ring" style="--p:${feitos/ps.length*100}"><span>${feitos}/${ps.length}</span></div>
      <div class="grow"><div class="tiny" style="letter-spacing:.12em;text-transform:uppercase;opacity:.75">Primeiros passos · ${NIVEIS[m.nivel].nome}</div>
        <div style="font-size:21px;font-weight:700;margin:2px 0 4px">${completo?`Tudo pronto, ${esc(primeiroNome)}!`:`Bem-vindo(a) à Orchestra, ${esc(primeiroNome)}`}</div>
        <div class="small" style="opacity:.85">${completo?'Você completou a integração e o menu inteiro está liberado. Este roteiro continua aqui para consulta.':`Este roteiro leva uns 10 minutos. <b>O menu vai aparecendo</b> à medida que você conclui cada cadastro.`}</div></div></div>
      <div class="tlbl">Seus passos · ${feitos} de ${ps.length} concluídos</div>${pilulasPassos(m)}
      <div class="tlbl">Menu liberado</div><div class="tmenu">${acessiveis.map(x=>{ const ok=liberado(x.id); return `<span class="tm ${ok?'on':''}" title="${ok?'Liberado':'Libera ao concluir o passo correspondente'}">${ok?'✓':ICON.lockS}<b>${x.lt}</b> ${x.curto}</span>`; }).join('')}</div></div>
    ${ps.map(passo).join('')}
    ${completo?`<div style="text-align:center;margin-top:8px"><button class="btn pri" onclick="ir('${MODULOS.find(x=>pode(x.id)).id}')">Ir para a plataforma ${ICON.arrow}</button></div>`:''}
  </div>`;
}
const podeConcluir = ok => ok ? 'disabled' : '';
const TUT_CORPO = {
  perfil:(m,ok)=>`<div class="row" style="gap:12px;margin-bottom:14px"><div class="logobox" style="width:220px;flex:none">${logoMembro(m)}${m.logo?'':'<span class="prov">provisório</span>'}</div>
      <div class="small"><b>Logo da empresa</b><div class="muted tiny" style="margin:2px 0 6px">Aparece no seu cartão da rede e no mapa de especialidades. PNG, JPG ou SVG.</div><button class="btn sm" onclick="trocarLogo('${m.id}')">${m.logo?'Trocar logo':'Enviar logo'}</button></div></div>
    <div class="fgrid">
      <div class="full"><label class="fl">O que a sua empresa faz (1 frase)</label><input class="inp" id="tp_r" value="${esc(m.resumo||'')}"></div>
      <div class="full"><label class="fl">Especialidades (separadas por vírgula)</label><input class="inp" id="tp_e" value="${esc(m.espec.filter(x=>x!=='—').join(', '))}"></div>
      <div><label class="fl">Cidade</label><input class="inp" id="tp_c" value="${esc(m.cidade||'')}"></div><div><label class="fl">Site</label><input class="inp" id="tp_s" value="${esc(m.site&&m.site!=='#'?m.site:'')}" placeholder="https://"></div>
      <div><label class="fl">Contato principal</label><input class="inp" id="tp_cn" value="${esc(m.contatos[0]?.nome||'')}"></div><div><label class="fl">Cargo</label><input class="inp" id="tp_cc" value="${esc(m.contatos[0]?.cargo||'')}"></div>
      <div><label class="fl">E-mail</label><input class="inp" id="tp_cm" value="${esc(m.contatos[0]?.email||'')}"></div><div><label class="fl">Telefone</label><input class="inp" id="tp_cf" value="${esc(m.contatos[0]?.fone||'')}"></div></div>
    <div class="tfoot"><button class="btn pri" onclick="tutPerfil()">${ok?'Salvar alterações':'Salvar e concluir o passo'}</button></div>`,
  carteira:(m,ok)=>{ const l=S.clientes.filter(c=>c.membro===m.id); const n=k=>l.filter(c=>c.situacao===k).length; const pronto=n('ativo')>=1;
    return `<div class="row wrap" style="gap:10px;margin-bottom:12px"><span class="pill ${n('ativo')?'t-green':'t-gray'}">${n('ativo')} ativos</span>${m.nivel==='parceiro'?`<span class="pill t-gray">${n('inativo')} inativos</span><span class="pill t-teal">${n('prospeccao')} em prospecção</span>`:''}
      <button class="btn sm" onclick="minhaCarteira()">Abrir minha carteira</button><button class="btn sm" onclick="abrirImport('clientes')">⇪ Importar planilha</button></div>
      <div class="tiny muted">Dá para cadastrar um a um ou importar a planilha inteira (CSV ou Excel), com validação do CNPJ. ${pronto?'':'Para concluir, cadastre pelo menos 1 cliente ativo.'}</div>
      <div class="tfoot">${ok?'<span class="small" style="color:var(--green)">✓ carteira compartilhada</span>':`<button class="btn pri" ${pronto?'':'disabled'} onclick="concluirPasso('carteira')">Minha carteira está completa</button>`}</div>`; },
  oport:(m,ok)=>{ const n=S.ops.filter(o=>o.autor===m.id).length;
    return `<div class="small">Você já registrou <b>${n}</b> oportunidade${n===1?'':'s'}.</div>
      <div class="tfoot">${ok?'<span class="small" style="color:var(--green)">✓ concluído</span>':`<button class="btn" onclick="concluirPasso('oport')">Não tenho nenhuma agora</button><button class="btn brass" onclick="novaOp()">${ICON.plus} Registrar oportunidade</button>${n?`<button class="btn pri" onclick="concluirPasso('oport')">Concluir o passo</button>`:''}`}</div>`; },
  apresent:(m,ok)=>`<label class="fl">Sua apresentação (vai para as Novidades, por e-mail e WhatsApp)</label>
      <textarea class="inp" id="ta_x" rows="3">Olá, Orchestra! Somos a ${esc(m.empresa)}, de ${esc(m.cidade)}. Trabalhamos com ${esc(m.espec.join(', '))}. ${esc(m.resumo||'')}</textarea>
      <div class="tfoot">${ok?'<span class="small" style="color:var(--green)">✓ publicado</span>':`<button class="btn pri" onclick="tutApresent()">Publicar e concluir</button>`}</div>`,
  agenda:(m,ok)=>{ const fut=encVisiveis().filter(e=>TEM_RSVP(e)&&e.data>=HOJE_ISO&&souConvidado(e)).sort((a,b)=>a.data.localeCompare(b.data));
    // o próximo de cada encontro fixo e todas as datas dos eventos regulares nos próximos 60 dias
    const lim=addDias(HOJE_ISO,60), vistos=new Set();
    const l=fut.filter(e=>{ if(e.tipo==='rg') return e.data<=lim; if(vistos.has(e.tipo)) return false; vistos.add(e.tipo); return true; });
    const vou = e => (minhaResp(e)||{}).r==='vou';
    return `<div class="col" style="gap:8px">${l.map(e=>`<div class="row" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px"><span class="datebox ${clsEnc(e)}"><b>${+e.data.slice(8,10)}</b><span>${MES3[+e.data.slice(5,7)-1]}</span></span>
        <div class="grow small"><b>${esc(e.titulo)}</b><div class="muted">${esc(e.local)} · ${esc(e.cidade)}${e.horario?' · '+esc(e.horario):''}</div></div>
        <button class="btn sm ${vou(e)?'pri':''}" onclick="tutRsvp('${e.id}')">${vou(e)?'✓ Vou':'Confirmar presença'}</button></div>`).join('')||'<div class="small muted">Nenhum encontro programado.</div>'}</div>
      <div class="tiny muted" style="margin-top:8px">${m.nivel==='associado'?'Como associado, você também participa do Planejamento Estratégico anual (1,5 dia, presencial).':''} As demais datas estão na Agenda Orchestra.</div>
      <div class="tfoot">${ok?'<span class="small" style="color:var(--green)">✓ concluído</span>':`<button class="btn pri" ${l.some(vou)?'':'disabled'} onclick="concluirPasso('agenda')">Concluir o passo</button>`}</div>`; },
  projetos:(m,ok)=>{ const l=S.projetos.filter(p=>p.membros.some(x=>x.m===m.id)); const lid=l.filter(p=>liderDe(p)===m.id);
    return l.length? `<div class="col" style="gap:6px">${l.map(p=>`<div class="row small" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px"><span class="farol" style="background:${PROJ_STATUS[p.status].cor}"></span><div class="grow"><b>${esc(p.cliente)}</b> — ${esc(p.titulo)}<div class="tiny muted">${liderDe(p)===m.id?'<b>você é o líder</b> · ':''}${p.marcos.length} marcos</div></div><button class="btn sm" onclick="abrirProj('${p.id}')">${liderDe(p)===m.id?'Conferir marcos':'Ver'}</button></div>`).join('')}</div>
      ${lid.length?'<div class="tiny muted" style="margin-top:8px">Se faltar algum marco, use "✦ Extrair da proposta" dentro do projeto.</div>':''}`
      : `<div class="small muted">Você ainda não participa de projetos na órbita Orchestra. Quando um contrato for fechado com você, ele aparece aqui e em K · Status dos projetos.</div>`
      + `<div class="tfoot">${ok?'<span class="small" style="color:var(--green)">✓ concluído</span>':`<button class="btn pri" onclick="concluirPasso('projetos')">${l.length?'Marcos conferidos, concluir':'Entendi, concluir'}</button>`}</div>`; },
};
function tutPerfil(){ const m=membro(meuMembro()); if(!val('tp_r')||!val('tp_e')){ toast('Preencha o que a empresa faz e as especialidades.'); return; }
  m.resumo=val('tp_r'); m.espec=val('tp_e').split(',').map(s=>s.trim()).filter(Boolean); m.cidade=val('tp_c')||m.cidade; m.site=val('tp_s')||m.site;
  m.contatos[0]={nome:val('tp_cn'),cargo:val('tp_cc'),email:val('tp_cm'),fone:val('tp_cf')}; save();
  if(!m.onb.perfil) concluirPasso('perfil'); else { toast('Perfil atualizado.'); render(); } }
function tutApresent(){ const m=membro(meuMembro()); publicar({tipo:'membros', titulo:`${m.empresa} se apresenta à comunidade`, texto:val('ta_x')}); concluirPasso('apresent'); }
function tutRsvp(id){ normalizaRsvp(); setRsvp(id,'vou'); render(); }
function reiniciarOnb(mid){ const m=S.membros.find(x=>x.id===mid); m.onb={}; save(); render(); toast(`Tutorial de ${esc(m.empresa)} reiniciado.`); }
function cardIntegracao(){
  const l=membrosAtivos();
  return `<div class="card"><div class="halfhead"><div class="h2">Integração dos membros (primeiros passos)</div></div><div class="tblwrap"><table class="tb"><thead><tr><th>Membro</th><th>Nível</th><th>Progresso</th><th>Próximo passo</th><th></th></tr></thead><tbody>
    ${l.map(m=>{ const ps=passosDe(m), f=ps.filter(p=>m.onb[p.id]).length, prox=ps.find(p=>!m.onb[p.id]);
      return `<tr><td><div class="row" style="gap:6px">${avM(m.id,'sm')}<b class="small">${esc(m.empresa)}</b></div></td><td>${tagNivel(m.nivel)}</td>
        <td style="min-width:300px"><div class="row small" style="gap:8px">${pilulasPassos(m,true)}<b style="white-space:nowrap">${f}/${ps.length}</b></div></td>
        <td class="small">${prox?esc(prox.nome):'<span style="color:var(--green)">concluída</span>'}</td><td><button class="btn ghost sm" onclick="reiniciarOnb('${m.id}')" title="Refazer o tutorial (demonstração)">Reiniciar</button></td></tr>`; }).join('')}
  </tbody></table></div></div>`;
}

/* ---------- COMO FAZER — instrução de cada passo + "mostrar onde" (como o 🎓 do Gestor de Carteira) ----------
   passos: o roteiro numerado; alvo: o campo/botão do passo que a bolha aponta; dica: o texto da bolha. */
const TUT_COMO = {
  perfil:m=>({alvo:'#tp_r', dica:'Comece por aqui: uma frase sobre o que a sua empresa faz.', passos:[
    'Logo: clique em <b>Enviar logo</b> e escolha o arquivo (PNG, JPG ou SVG). Se não tiver agora, siga em frente: fica a logo provisória e você troca depois.',
    '<b>O que a sua empresa faz</b>: uma frase curta, como você se apresentaria numa reunião da rede.',
    '<b>Especialidades</b>: as áreas em que vocês atuam, separadas por vírgula (ex.: Gestão de pessoas, Processos, Tributário). É por elas que os outros membros encontram vocês.',
    'Confira <b>cidade</b> e <b>site</b> e preencha o <b>contato principal</b>: nome, cargo, e-mail e celular com DDD.',
    'Clique em <b>Salvar e concluir o passo</b>. Só "o que a empresa faz" e "especialidades" são obrigatórios.']}),
  carteira:m=>({alvo:'.tsb button[onclick="minhaCarteira()"]', dica:'Abra a sua carteira para cadastrar os clientes um a um, ou use o botão ao lado para importar a planilha.', passos:[
    'Clique em <b>Abrir minha carteira</b> para cadastrar um a um, ou em <b>⇪ Importar planilha</b> para trazer a lista inteira de uma vez.',
    'Um a um: em <b>Adicionar cliente</b>, informe nome, CNPJ, tipo e situação e clique em <b>Adicionar</b>. O CNPJ é conferido na hora.',
    'Pela planilha (Excel ou CSV, uma linha por cliente): o assistente vai em 4 etapas, <b>Arquivo → Colunas → Revisão → Concluído</b>. Em Colunas, indique onde estão o nome, o CNPJ e o tipo; na Revisão, as linhas com erro aparecem antes de gravar. A importação pode ser desfeita.',
    m.nivel==='parceiro' ? 'Marque a situação de cada cliente: <b>ativo</b>, <b>inativo</b> ou <b>em prospecção</b>. Só nome, CNPJ, tipo e situação; nada de valores ou contratos.'
                         : 'Cadastre os clientes <b>ativos</b>. Só nome, CNPJ e tipo; nada de valores ou contratos.',
    'Com pelo menos 1 cliente ativo, clique em <b>Minha carteira está completa</b>.']}),
  oport:m=>({alvo:'.tsb .btn.brass', dica:'Clique aqui para registrar a oportunidade.', passos:[
    'Pense num cliente seu com uma necessidade que outra empresa da rede pode atender.',
    'Clique em <b>Registrar oportunidade</b> e descreva, em uma linha, o que foi identificado.',
    'Escolha o <b>cliente</b> na lista (o CNPJ vem junto) e a <b>especialidade necessária</b>: o app sugere quem da rede tem essa especialidade.',
    'Informe o <b>valor estimado</b>, se souber, e conte o <b>contexto</b>: como surgiu, quem é o interlocutor, qual a dor.',
    'Em <b>Compartilhar com</b>, escolha todos os associados ou só membros específicos, e clique em <b>Registrar oportunidade</b>.',
    'De volta aqui, clique em <b>Concluir o passo</b>. Se não tiver nenhuma agora, use <b>Não tenho nenhuma agora</b>.']}),
  apresent:m=>({alvo:'#ta_x', dica:'O texto já vem pronto com o seu perfil: ajuste do seu jeito.', passos:[
    'O texto já vem montado com o seu perfil. Leia e ajuste do seu jeito: quem são, o que fazem e que tipo de cliente atendem.',
    'Clique em <b>Publicar e concluir</b>. A apresentação vai para as Novidades e é avisada por e-mail e no grupo de WhatsApp.']}),
  agenda:m=>({alvo:'.tsb button[onclick^="tutRsvp"]', dica:'Clique para confirmar a sua presença neste encontro.', passos:[
    'Veja os próximos encontros para os quais você está convidado: o encontro mensal, o happy hour e os eventos regulares dos próximos 60 dias.',
    'Em cada um a que você vai, clique em <b>Confirmar presença</b>. O botão vira <b>✓ Vou</b>; clique de novo para desfazer.',
    'A confirmação é pessoal: cada pessoa da empresa confirma a própria presença.',
    'Com pelo menos uma presença confirmada, clique em <b>Concluir o passo</b>.',
    'Depois, as demais datas ficam em <b>Agenda Orchestra</b>, no menu. Lá, <b>Levar para minha agenda</b> coloca os encontros no seu Google ou Outlook.']}),
  projetos:m=>({alvo:'.tsb .tfoot .btn.pri', dica:'Depois de conferir, conclua o passo aqui.', passos:[
    'Aqui aparecem os projetos da órbita Orchestra de que a sua empresa participa.',
    'Se você é o líder, clique em <b>Conferir marcos</b> e veja se as datas e as entregas estão certas. Faltou algum marco? Dentro do projeto, use <b>✦ Extrair da proposta</b>.',
    'Se não é o líder, clique em <b>Ver</b> para conhecer o projeto.',
    'Clique em <b>Marcos conferidos, concluir</b> (ou <b>Entendi, concluir</b>, se ainda não houver projetos).']}),
};
function blocoComo(pid, m){ const f=TUT_COMO[pid]; if(!f) return ''; const c=f(m);
  return `<div class="tcomo"><div class="row" style="gap:8px;margin-bottom:6px"><b class="small grow">Como fazer</b><button class="btn ghost sm" onclick="event.stopPropagation();tutMostrar('${pid}')">Mostrar onde ${ICON.arrow}</button><button class="btn ghost sm" title="Abre o manual na página deste passo" onclick="event.stopPropagation();abrirManual('${pid}')">📘 Instrução completa</button></div>
    <ol>${c.passos.map(x=>`<li>${x}</li>`).join('')}</ol></div>`; }
function tutMostrar(pid){ const c=TUT_COMO[pid](membro(meuMembro())); apontarTut(c.alvo, c.dica); }
function apontarTut(sel, texto){
  limparApontaTut();
  const el = sel && document.querySelector(sel);
  if(!el){ toast(texto); return; }
  el.scrollIntoView({block:'center', behavior:'smooth'});
  el.classList.add('tut-alvo');
  setTimeout(()=>{
    const r=el.getBoundingClientRect(), b=document.createElement('div');
    b.id='tutBolha'; b.className='tut-bolha'; b.innerHTML='<b>★ Primeiros passos</b><div>'+esc(texto)+'</div>';
    document.body.appendChild(b);
    const bw=b.offsetWidth, bh=b.offsetHeight, emBaixo=r.bottom+bh+16<innerHeight;
    b.style.top=(emBaixo? r.bottom+10 : Math.max(8, r.top-bh-10))+'px';
    b.style.left=Math.min(Math.max(8, r.left+r.width/2-bw/2), innerWidth-bw-8)+'px';
    b.classList.add(emBaixo?'cima':'baixo');
    const fora=()=>{ limparApontaTut(); document.removeEventListener('click', fora, true); };
    setTimeout(()=>document.addEventListener('click', fora, true), 50);
    clearTimeout(apontarTut._t); apontarTut._t=setTimeout(fora, 12000);
  }, 450);
}
function limparApontaTut(){ document.querySelectorAll('.tut-alvo').forEach(x=>x.classList.remove('tut-alvo')); const b=document.getElementById('tutBolha'); if(b) b.remove(); }
/* manual em PDF (docs/manual.py), uma página por passo; ao mudar a paginação, o script imprime o mapa novo */
const DOC_MANUAL = 'manual/Manual-Primeiros-passos-Orchestra.pdf';
const MANUAL_PAG = {perfil:3, carteira:4, oport:5, apresent:6, agenda:7, projetos:8};
function abrirManual(pid){ const p=pid&&MANUAL_PAG[pid]; window.open(DOC_MANUAL+(p?'#page='+p:''),'_blank','noopener'); }
