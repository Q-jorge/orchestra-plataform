
/* =====================================================================
   E — EXPERTISES: cartões com o logo de cada empresa + mapa das
   especialidades cobertas pelo conjunto (com as lacunas).
   ===================================================================== */
const AREAS = [
  {id:'estr', nome:'Estratégia e governança', espec:['Planejamento estratégico','Governança','Conselhos','Sucessão']},
  {id:'gest', nome:'Gestão e processos',      espec:['Gestão por indicadores','Gestiona','Modelo de gestão','Lean','Processos','Produtividade']},
  {id:'pess', nome:'Pessoas e cultura',       espec:['Cultura','Liderança','Remuneração','Endomarketing','Comunicação interna']},
  {id:'fin',  nome:'Finanças e tributos',     espec:['Controladoria','Custos','Reestruturação financeira','Tributário','Recuperação de créditos','Reforma tributária']},
  {id:'com',  nome:'Comercial e vendas',      espec:['Vendas B2B','CRM','Força de vendas']},
  {id:'mkt',  nome:'Marketing e marca',       espec:['Marketing digital','Branding']},
  {id:'tec',  nome:'Tecnologia e dados',      espec:['Transformação digital','Dados e BI','Automação']},
  {id:'seg',  nome:'Segurança da informação e LGPD', espec:['LGPD','Segurança da informação']},
  {id:'jur',  nome:'Jurídico e compliance',   espec:['Societário','Compliance']},
  {id:'esg',  nome:'Sustentabilidade (ESG)',  espec:['ESG','Inventário de carbono','Relato de sustentabilidade']},
  {id:'sup',  nome:'Supply chain e logística',espec:['Logística','Compras']},
  {id:'ino',  nome:'Inovação',                espec:['Inovação','Design de serviços']},
];
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
function areaDe(e){ const n=norm(e); const a=AREAS.find(a=>a.espec.some(x=>norm(x)===n)); return a? a.id : 'outras'; }

/* logo: o enviado pelo membro, ou um provisório gerado (marca + nome) */
function hashStr(t){ let h=0; for(const c of t) h=(h*31+c.charCodeAt(0))>>>0; return h; }
function logoProvisorio(m){
  const c=m.cor, v=hashStr(m.empresa)%4, i=ini(m.empresa);
  const mark = [
    `<circle cx="20" cy="20" r="16" fill="${c}"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${i}</text>`,
    `<rect x="4" y="4" width="32" height="32" rx="9" fill="${c}"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${i}</text>`,
    `<path d="M20 3 37 34H3Z" fill="${c}"/><text x="20" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${i}</text>`,
    `<rect x="5" y="20" width="6" height="15" rx="2" fill="${c}" opacity=".55"/><rect x="14" y="12" width="6" height="23" rx="2" fill="${c}" opacity=".8"/><rect x="23" y="5" width="6" height="30" rx="2" fill="${c}"/><rect x="32" y="16" width="5" height="19" rx="2" fill="${c}" opacity=".7"/>`,
  ][v];
  const [p1,...r]=m.empresa.split(' ');
  return `<svg viewBox="0 0 200 40" class="logosvg" role="img" aria-label="${esc(m.empresa)}"><g>${mark}</g>
    <text x="46" y="${r.length?19:26}" font-size="${r.length?15:17}" font-weight="700" fill="${c}" font-family="Montserrat,sans-serif">${esc(p1)}</text>
    ${r.length?`<text x="46" y="34" font-size="10.5" font-weight="500" fill="currentColor" opacity=".6" font-family="Montserrat,sans-serif" letter-spacing=".08em">${esc(r.join(' ').toUpperCase())}</text>`:''}</svg>`;
}
const logoMembro = m => m.logo ? `<img src="${m.logo}" alt="${esc(m.empresa)}">` : logoProvisorio(m);
const podeLogo = m => nivel()==='admin' || meuMembro()===m.id;
function trocarLogo(mid){
  const inp=document.createElement('input'); inp.type='file'; inp.accept='image/png,image/jpeg,image/svg+xml,image/webp';
  inp.onchange=()=>{ const f=inp.files[0]; if(!f) return; const rd=new FileReader();
    rd.onload=()=>{ const img=new Image(); img.onload=()=>{ const k=Math.min(1, 360/img.width, 140/img.height); const cv=document.createElement('canvas'); cv.width=Math.round(img.width*k)||1; cv.height=Math.round(img.height*k)||1;
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); const m=S.membros.find(x=>x.id===mid); m.logo=cv.toDataURL('image/png'); save(); render(); toast(`Logo de <b>${esc(m.empresa)}</b> atualizado.`); };
      img.src=rd.result; }; rd.readAsDataURL(f); };
  inp.click();
}
function removerLogo(mid){ const m=S.membros.find(x=>x.id===mid); delete m.logo; save(); render(); }

function vExpertises(){
  const aba = V.expAba||'empresas';
  const tabs = `<div class="tabs">${[['empresas','Empresas e habilidades'],['mapa','Mapa de especialidades']].map(([k,t])=>`<button class="${aba===k?'on':''}" onclick="V.expAba='${k}';render()">${t}</button>`).join('')}</div>`;
  return tabs + (aba==='mapa' ? vMapaEspec() : vEmpresas());
}
function vEmpresas(){
  const q=norm(V.expBusca); const adm=nivel()==='admin';
  const at = membrosAtivos();
  const l = at.filter(m=>(V.expNivel==='todos'||m.nivel===V.expNivel) && (!q||norm(m.empresa+' '+m.espec.join(' ')+' '+m.cidade+' '+m.resumo).includes(q)))
    .sort((a,b)=>['associado','parceiro','indicado'].indexOf(a.nivel)-['associado','parceiro','indicado'].indexOf(b.nivel) || a.empresa.localeCompare(b.empresa));
  return `<div class="sechead"><div class="chips">${[['todos','Todos'],['associado','Associados'],['parceiro','Parceiros'],['indicado','Indicados']].map(([k,t])=>`<button class="chip ${V.expNivel===k?'on':''}" onclick="V.expNivel='${k}';render()">${t}<span class="n">${k==='todos'?at.length:at.filter(m=>m.nivel===k).length}</span></button>`).join('')}</div>
    <span class="grow"></span><div class="search" style="width:260px">${ICON.search}<input class="inp" placeholder="Buscar por especialidade, cidade…" value="${esc(V.expBusca)}" oninput="V.expBusca=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{render();const i=document.querySelector('.search input');i.focus();i.setSelectionRange(99,99)},250)"></div>
    ${V.expBusca?`<button class="btn ghost sm" onclick="V.expBusca='';render()">limpar</button>`:''}
    ${adm?`<button class="btn sm" onclick="abrirImport('membros')">⇪ Importar planilha</button><button class="btn sm" onclick="logosEmLote()">⇪ Logos em lote</button><button class="btn pri sm" onclick="novoMembro()">${ICON.plus} Novo membro</button>`:''}</div>
  <div class="grid3">${l.map(m=>`<div class="card mem">
    <div class="logobox">${logoMembro(m)}${podeLogo(m)?`<div class="logoact"><button class="btn sm" onclick="trocarLogo('${m.id}')">${m.logo?'Trocar logo':'Enviar logo'}</button>${m.logo?`<button class="btn ghost sm" onclick="removerLogo('${m.id}')">remover</button>`:''}</div>`:''}${m.logo?'':'<span class="prov">provisório</span>'}</div>
    <div><div class="nm">${esc(m.empresa)}</div><div class="row" style="gap:6px;margin-top:3px">${tagNivel(m.nivel)}<span class="tiny muted">${esc(m.cidade)} · desde ${MES3[+m.desde.slice(5,7)-1]}/${m.desde.slice(2,4)}</span></div></div>
    <div class="small" style="color:var(--ink2)">${esc(m.resumo)}</div>
    <div class="spec">${m.espec.map(s=>`<button class="pill t-gray pillbtn" onclick="V.expBusca=${esc(JSON.stringify(s))};render()" title="Ver quem mais faz ${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <div class="contact">${m.contatos.map(c=>`<div><b>${esc(c.nome)}</b> <span class="muted">· ${esc(c.cargo)}</span></div><div><a href="mailto:${esc(c.email)}">${esc(c.email)}</a> · ${esc(c.fone)}</div>`).join('')}
      <div class="row" style="margin-top:4px"><a class="btn sm" href="${esc(m.site)}" target="_blank" rel="noopener">Site ${ICON.ext}</a>
      ${adm?`<select class="inp" style="width:auto;padding:4px 6px;font-size:11.5px;margin-left:auto" onchange="mudarNivel('${m.id}',this.value)">${['associado','parceiro','indicado'].map(n=>`<option value="${n}" ${m.nivel===n?'selected':''}>${NIVEIS[n].nome}</option>`).join('')}</select><button class="btn ghost sm" onclick="desligar('${m.id}')" title="Registrar desligamento">Desligar</button>`:''}</div></div>
  </div>`).join('')||'<div class="empty">Ninguém encontrado.</div>'}</div>`;
}
function coberturaArea(a, at){
  const quem = at.filter(m=>m.espec.some(e=>areaDe(e)===a.id));
  const nA=quem.filter(m=>m.nivel==='associado').length;
  const nivelC = !quem.length ? 'lacuna' : nA>=2 ? 'forte' : nA===1 ? 'media' : 'fraca';
  return {quem, nA, nivelC};
}
const COB = {forte:['Forte','t-green','2+ associados'], media:['Média','t-teal','1 associado'], fraca:['Fraca','t-yellow','só parceiros ou indicados'], lacuna:['Lacuna','t-red','ninguém na rede']};
function vMapaEspec(){
  const at = membrosAtivos();
  const extras = [...new Set(at.flatMap(m=>m.espec).filter(e=>areaDe(e)==='outras'))];
  const areas = AREAS.concat(extras.length?[{id:'outras',nome:'Outras especialidades',espec:extras}]:[]);
  const cob = Object.fromEntries(areas.map(a=>[a.id,coberturaArea(a,at)]));
  const cont = k => areas.filter(a=>cob[a.id].nivelC===k).length;
  const especTodas = [...new Set(at.flatMap(m=>m.espec))];
  const ord = ['associado','parceiro','indicado'];
  const cols = [...at].sort((a,b)=>ord.indexOf(a.nivel)-ord.indexOf(b.nivel)||a.empresa.localeCompare(b.empresa));
  const dot = m => `<span class="edot" style="background:${NIVEIS[m.nivel].cor}" title="${esc(m.empresa)} · ${NIVEIS[m.nivel].nome}"></span>`;
  return `
  <div class="grid4" style="margin-bottom:16px">
    <div class="card kpi"><div class="l">Especialidades na rede</div><div class="v">${especTodas.length}</div><div class="d">em ${at.length} empresas</div></div>
    <div class="card kpi"><div class="l">Áreas com cobertura forte</div><div class="v" style="color:var(--green)">${cont('forte')}</div><div class="d">de ${areas.length} áreas</div></div>
    <div class="card kpi"><div class="l">Cobertura média ou fraca</div><div class="v" style="color:var(--yellow)">${cont('media')+cont('fraca')}</div><div class="d">dependem de 1 associado ou de fora do núcleo</div></div>
    <div class="card kpi"><div class="l">Lacunas</div><div class="v" style="color:var(--red)">${cont('lacuna')}</div><div class="d">candidatas a novos membros</div></div></div>
  <div class="legend" style="margin-bottom:12px">${Object.values(COB).map(c=>`<span><span class="pill ${c[1]}" style="padding:0 7px">${c[0]}</span> ${c[2]}</span>`).join('')}<span class="muted">·</span>${ord.map(n=>`<span><span class="edot" style="background:${NIVEIS[n].cor}"></span> ${NIVEIS[n].nome}</span>`).join('')}</div>
  <div class="grid3" style="margin-bottom:20px">${areas.map(a=>{ const c=cob[a.id];
    const espList = [...new Set(a.espec.concat(at.flatMap(m=>m.espec).filter(e=>areaDe(e)===a.id && !a.espec.some(x=>norm(x)===norm(e)))))];
    return `<div class="card area ${c.nivelC}"><div class="row" style="margin-bottom:8px"><div class="h3 grow">${esc(a.nome)}</div><span class="pill ${COB[c.nivelC][1]}">${COB[c.nivelC][0]}</span></div>
      ${espList.map(e=>{ const q=at.filter(m=>m.espec.some(x=>norm(x)===norm(e)));
        return `<div class="erow ${q.length?'':'gap'}"><span class="grow">${q.length?`<a href="#" onclick="V.expAba='empresas';V.expBusca=${esc(JSON.stringify(e))};render();return false">${esc(e)}</a>`:esc(e)}</span>${q.length? q.map(m=>`<span class="elogo" title="${esc(m.empresa)} · ${NIVEIS[m.nivel].nome}" style="border-color:${NIVEIS[m.nivel].cor}">${avM(m.id,'sm')}</span>`).join('') : '<span class="tiny" style="color:var(--red)">ninguém</span>'}</div>`; }).join('')}
      </div>`; }).join('')}</div>
  <div class="card"><div class="halfhead"><div class="h2">Matriz especialidade × empresa</div><span class="tiny muted">cor do ponto = nível do membro</span></div>
  <div class="tblwrap"><table class="tb matriz"><thead><tr><th>Área · especialidade</th>${cols.map(m=>`<th class="mc" title="${esc(m.empresa)}"><div>${avM(m.id,'sm')}<span>${esc(m.empresa)}</span></div></th>`).join('')}<th class="num">Qtd.</th></tr></thead><tbody>
  ${areas.map(a=>{ const es=[...new Set(at.flatMap(m=>m.espec).filter(e=>areaDe(e)===a.id))]; const lac = a.espec.filter(x=>!es.some(e=>norm(e)===norm(x)));
    return `<tr class="agrp"><td colspan="${cols.length+2}">${esc(a.nome)} <span class="pill ${COB[cob[a.id].nivelC][1]}" style="margin-left:6px">${COB[cob[a.id].nivelC][0]}</span></td></tr>`
      + es.map(e=>{ const n=cols.filter(m=>m.espec.some(x=>norm(x)===norm(e))).length; return `<tr><td class="small">${esc(e)}</td>${cols.map(m=>`<td class="mc">${m.espec.some(x=>norm(x)===norm(e))?dot(m):''}</td>`).join('')}<td class="num small"><b>${n}</b></td></tr>`; }).join('')
      + lac.map(e=>`<tr class="gap"><td class="small">${esc(e)}</td><td colspan="${cols.length}" class="tiny" style="color:var(--red)">lacuna: nenhum membro cobre</td><td class="num small">0</td></tr>`).join(''); }).join('')}
  </tbody></table></div></div>
  <div class="note small" style="margin-top:12px">As áreas agrupam as especialidades que cada empresa declarou no seu perfil. As <b>lacunas</b> mostram onde a Orchestra ainda precisa de membros; quando um membro novo declara uma especialidade, ela passa a ser coberta. Especialidades fora das áreas previstas aparecem em "Outras".</div>`;
}
