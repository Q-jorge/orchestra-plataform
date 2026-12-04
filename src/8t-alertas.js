
/* =====================================================================
   ALERTAS AOS USUÁRIOS (Configuração, só a coordenação)
   S.alertas = {cfg:{rip, ingresso, agenda}, log:[{id,regra,chave,u,em,titulo,texto}]}
   Três regras apontam quem deve receber hoje. Ao registrar, o alerta aparece
   para a pessoa nas pendências e entra na Central de disparos.
   O envio real por e-mail depende do SMTP; até lá, ✉ e WhatsApp abrem a mensagem pronta.
   ===================================================================== */
const ALERTAS_INI = () => ({rip:{ativo:true, padrao:'', dias:2}, ingresso:{ativo:true, dias:7, repetir:7}, agenda:{ativo:true, antes:[7,3,1], tipos:['vi','hh','pe','rg']}});
const ALERTA_REGRA = {rip:'Implantação antes da RIP', ingresso:'Falta de ingresso', agenda:'Participação na agenda', troca:'Encontro alterado'};
const alertasCfg = () => Object.assign(ALERTAS_INI(), (S.alertas&&S.alertas.cfg)||{});
const alertasLog = () => (S.alertas&&S.alertas.log)||[];
const diasAte = d => Math.round((new Date(d+'T12:00:00')-new Date(HOJE_ISO+'T12:00:00'))/864e5);
function padraoRip(c){ const l=padroes().filter(p=>p.tipo==='rg'); return (l.find(p=>p.id===c.rip.padrao)||l.find(p=>/\bRIP\b/i.test(p.nome))||{}).id||''; }
function pessoasAlerta(){ return S.usuarios.filter(u=>{ if(u.admin||!u.membro) return false; const m=S.membros.find(x=>x.id===u.membro); return m&&!m.desligado; }); }

function alertasDevidos(){
  const c=alertasCfg(), log=alertasLog(), out=[], ja=k=>log.some(l=>l.chave===k), ps=pessoasAlerta();
  const add=(regra,chave,u,titulo,texto)=>{ if(!ja(chave)) out.push({regra,chave,u:u.id,titulo,texto}); };
  if(c.rip.ativo){
    const pid=padraoRip(c), e=S.encontros.filter(x=>x.padrao===pid&&x.data>=HOJE_ISO).sort((a,b)=>a.data.localeCompare(b.data))[0];
    if(e && diasAte(e.data)<=c.rip.dias) ps.forEach(u=>{ const m=S.membros.find(x=>x.id===u.membro), fal=passosDe(m).filter(p=>!(m.onb||{})[p.id]); if(!fal.length) return;
      add('rip',`rip:${e.id}:${u.id}`,u,`${e.titulo} em ${dt(e.data)}: sua implantação tem atividades em aberto`,`A reunião é em ${dt(e.data)}${e.horario?', '+e.horario:''}. Falta concluir: ${fal.map(p=>p.nome).join('; ')}.`); });
  }
  if(c.ingresso.ativo){
    const a=V.acessos||{perfis:[],convites:[]};
    ps.forEach(u=>{ const p=a.perfis.find(x=>x.usuario===u.id), cv=a.convites.find(x=>x.usuario===u.id); if((!p&&!cv)||(p&&!p.ativo)) return;
      const base=(p&&p.ultimo)||(cv&&cv.em)||''; const ref=base?base.slice(0,10):''; const sem=ref?-diasAte(ref):null;
      if(sem!==null && sem<c.ingresso.dias) return;
      const ult=log.filter(l=>l.regra==='ingresso'&&l.u===u.id).map(l=>l.em).sort().pop();
      if(ult && -diasAte(ult)<c.ingresso.repetir) return;
      const nunca=!(p&&p.ultimo);
      add('ingresso',`ing:${u.id}:${HOJE_ISO}`,u,nunca?'Você ainda não entrou na plataforma Orchestra':`Faz ${sem} dias que você não entra na plataforma Orchestra`,nunca?'Seu acesso está pronto. Use o link do convite para criar a senha e entrar.':`Seu último acesso foi em ${dt(ref)}. Há novidades e atividades da rede esperando por você.`); });
  }
  if(c.agenda.ativo){
    const antes=[...(c.agenda.antes||[])].sort((a,b)=>a-b), max=antes[antes.length-1]||0, prox={};
    S.encontros.filter(e=>TEM_RSVP(e)&&e.data>=HOJE_ISO&&(c.agenda.tipos||[]).includes(e.tipo)).sort((a,b)=>a.data.localeCompare(b.data)).forEach(e=>{ const g=e.padrao||e.tipo; if(!prox[g]) prox[g]=e; });
    Object.values(prox).forEach(e=>{ const d=diasAte(e.data); if(d>max) return; const t=antes.find(x=>x>=d);
      const sem=new Set(statusRsvp(e).sem.map(m=>m.id));
      ps.filter(u=>sem.has(u.membro)).forEach(u=>add('agenda',`ag:${e.id}:${t}:${u.id}`,u,`Confirme sua participação: ${e.titulo} em ${dt(e.data)}`,`${d===0?'É hoje':d===1?'É amanhã':'Faltam '+d+' dias'} e ainda não temos a sua resposta. Confirme se vai ou avise a ausência na Agenda Orchestra.`)); });
  }
  return out;
}

/* ---------- tela ---------- */
function cardAlertas(){
  const c=alertasCfg(), on=['rip','ingresso','agenda'].filter(k=>c[k].ativo).length, ult=alertasLog().map(l=>l.em).sort().pop();
  return `<div class="card pad"><div class="row" style="margin-bottom:8px"><div class="h2 grow">Alertas aos usuários</div><span class="pill ${on?'t-green':'t-gray'}">${on} de 3 regras ativas</span></div>
    <div class="small muted">Avisa antes da RIP quem tem implantação em aberto, quem não entra na plataforma e quem não respondeu à próxima agenda.${ult?` Último registro: ${dt(ult)}.`:''}</div>
    <div class="tfoot"><button class="btn pri" onclick="abrirAlertas()">Configurar e ver os alertas de hoje</button></div></div>`;
}
async function abrirAlertas(){
  modal('Alertas aos usuários','<div class="small muted">Carregando…</div>','','wide');
  if(MODO_REAL){ try{ V.acessos=await rpc('orq_acessos'); }catch(e){ return modal('Alertas aos usuários',`<div class="small" style="color:var(--red)">${esc(e.message||'')}</div>`); } }
  else if(!V.acessos) V.acessos={convites:[],perfis:S.usuarios.map((u,i)=>({usuario:u.id,ativo:true,email:u.email,ultimo:i%3===0?null:addDias(HOJE_ISO,-3*i)+'T12:00:00'}))};
  desenharAlertas();
}
function desenharAlertas(){
  const c=alertasCfg(), l=alertasDevidos(), rg=padroes().filter(p=>p.tipo==='rg'), pid=padraoRip(c);
  const nome=id=>S.usuarios.find(u=>u.id===id)||{};
  const semConv=pessoasAlerta().filter(u=>situacaoAcesso(u).k==='sem');
  const regra=(k,tit,corpo)=>`<div class="card pad" style="margin-bottom:10px"><label class="check" style="border:0;padding:0"><input type="checkbox" id="al_${k}" ${c[k].ativo?'checked':''} onchange="salvarAlertasCfg()"><span class="tx"><b>${tit}</b></span></label><div class="row wrap small" style="gap:8px;margin-top:8px">${corpo}</div></div>`;
  const num=(id,v)=>`<input class="inp cmp" style="width:64px" type="number" min="0" id="${id}" value="${v}" onchange="salvarAlertasCfg()">`;
  const hist=alertasLog().slice(-20).reverse();
  modal('Alertas aos usuários',`
    ${regra('rip','1 · Antes da RIP, para quem tem implantação em aberto',`Reunião: <select class="inp cmp" style="width:auto" id="al_rp" onchange="salvarAlertasCfg()">${rg.map(p=>`<option value="${p.id}" ${p.id===pid?'selected':''}>${esc(p.nome)}</option>`).join('')||'<option value="">cadastre o evento regular</option>'}</select> Avisar ${num('al_rd',c.rip.dias)} dias antes`)}
    ${regra('ingresso','2 · Falta de ingresso na plataforma',`Avisar quem está há ${num('al_id',c.ingresso.dias)} dias sem entrar e repetir a cada ${num('al_ir',c.ingresso.repetir)} dias`)}
    ${regra('agenda','3 · Reforço para quem não respondeu à próxima agenda',`Reforçar <input class="inp cmp" style="width:90px" id="al_aa" value="${esc((c.agenda.antes||[]).join(', '))}" onchange="salvarAlertasCfg()"> dias antes, em: ${['vi','hh','pe','rg'].map(t=>`<label style="display:inline-flex;gap:4px"><input type="checkbox" class="al_t" value="${t}" ${(c.agenda.tipos||[]).includes(t)?'checked':''} onchange="salvarAlertasCfg()">${TIPO_ENC[t].curto||TIPO_ENC[t].nome}</label>`).join(' ')}`)}
    ${semConv.length?`<div class="note small" style="margin-bottom:10px"><b>${semConv.length} pessoa${semConv.length>1?'s':''} sem convite</b> não ${semConv.length>1?'entram':'entra'} na regra de ingresso: ${semConv.map(u=>esc(u.nome)).join(', ')}. Convide em Contas e acessos.</div>`:''}
    <div class="h3" style="margin:14px 0 6px">Para avisar hoje (${l.length})</div>
    ${l.length?`<div class="tblwrap" style="max-height:280px;overflow:auto"><table class="tb"><thead><tr><th>Pessoa</th><th>Regra</th><th>Mensagem</th><th></th></tr></thead><tbody>${l.map((a,i)=>{ const u=nome(a.u), m=S.membros.find(x=>x.id===u.membro)||{};
      return `<tr><td class="small"><b>${esc(u.nome||'')}</b><div class="tiny muted">${esc(m.empresa||'')}</div></td><td class="small">${ALERTA_REGRA[a.regra]}</td><td class="small"><b>${esc(a.titulo)}</b><div class="tiny muted">${esc(a.texto)}</div></td><td class="small" style="white-space:nowrap">${linksAlerta(a,u,m)}</td></tr>`; }).join('')}</tbody></table></div>`:'<div class="empty">Ninguém para avisar hoje.</div>'}
    <div class="note small" style="margin-top:10px">Registrar faz o alerta aparecer nas pendências da pessoa quando ela entrar e guarda o registro na Central de disparos. <b>O e-mail ainda não sai sozinho:</b> falta configurar o SMTP. Para quem não entra na plataforma, use ✉ ou WhatsApp em cada linha.</div>
    ${hist.length?`<div class="h3" style="margin:14px 0 6px">Últimos registros</div>${hist.map(h=>`<div class="tiny" style="padding:2px 0">${dt(h.em)} · <b>${esc(nome(h.u).nome||'')}</b> · ${ALERTA_REGRA[h.regra]}${h.regra==='troca'?(cienteTroca(h)?' · <span style="color:var(--green)">✓ ciente</span>':' · sem ciente'):''}</div>`).join('')}`:''}`,
    `<button class="btn" onclick="fecharModal()">Fechar</button><button class="btn pri" ${l.length?'':'disabled'} onclick="registrarAlertas()">Registrar ${l.length} alerta${l.length===1?'':'s'}</button>`,'wide');
}
function linksAlerta(a,u,m){
  const msg=`${a.titulo}\n\n${a.texto}\n\n${location.origin}`, em=emailDe(u), fone=String((m.contatos||[]).find(c=>c.nome===u.nome)?.fone||'').replace(/\D/g,'');
  return `${em?`<a class="btn ghost sm" href="mailto:${encodeURIComponent(em)}?subject=${encodeURIComponent('[Orchestra] '+a.titulo)}&body=${encodeURIComponent(msg)}" title="Abrir o e-mail pronto">✉</a>`:''}${fone.length>=10?`<a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${fone.length<=11?'55':''}${fone}?text=${encodeURIComponent(msg)}" title="Abrir o WhatsApp pronto">WhatsApp</a>`:''}`;
}
function salvarAlertasCfg(){
  const g=id=>document.getElementById(id), c=alertasCfg(), n=(id,pad)=>{ const v=parseInt(g(id).value,10); return v>=0?v:pad; };
  c.rip={ativo:g('al_rip').checked, padrao:g('al_rp').value, dias:n('al_rd',2)};
  c.ingresso={ativo:g('al_ingresso').checked, dias:n('al_id',7), repetir:Math.max(1,n('al_ir',7))};
  c.agenda={ativo:g('al_agenda').checked, antes:g('al_aa').value.split(',').map(x=>parseInt(x,10)).filter(x=>x>=0), tipos:[...document.querySelectorAll('.al_t:checked')].map(x=>x.value)};
  S.alertas={cfg:c, log:alertasLog()}; save(); desenharAlertas();
}
function registrarAlertas(){
  const l=alertasDevidos(), log=alertasLog().slice(), ts=Date.now();
  l.forEach(a=>{ const u=S.usuarios.find(x=>x.id===a.u)||{};
    log.push({id:uid('al'), em:HOJE_ISO, ...a});
    S.disparos.unshift({id:uid('d'), ts, data:HOJE_ISO, canal:'email', para:`${u.nome||''} (alerta · aguardando SMTP)`, assunto:'[Orchestra] '+a.titulo, corpo:a.texto}); });
  S.alertas={cfg:alertasCfg(), log:log.slice(-500)}; save(); desenharAlertas();
  toast(`<div>🔔</div><div><b>${l.length} alerta${l.length===1?' registrado':'s registrados'}</b><br>Aparece${l.length===1?'':'m'} nas pendências de quem entrar. O e-mail depende do SMTP.</div>`,6000);
}
/* ---------- troca de data, horário ou local: avisa quem já confirmou ---------- */
const fotoEnc = e => ({data:e.data, horario:e.horario||'', local:e.local||'', cidade:e.cidade||'', modo:e.modo||''});
const textoEnc = f => [dt(f.data), f.horario, f.local&&f.local!=='A definir'?f.local:'', f.cidade&&f.cidade!=='Virtual'&&f.cidade!=='—'?f.cidade:'', f.modo].filter(Boolean).join(' · ');
function avisarTroca(e, antes){
  const f=fotoEnc(e); if(['data','horario','local','cidade','modo'].every(k=>f[k]===antes[k])) return [];
  const vao=Object.entries(e.rsvp||{}).filter(([,v])=>v&&v.r==='vou').map(([m])=>m); if(!vao.length) return [];
  const ts=Date.now(), log=alertasLog().slice(), novos=[];
  S.usuarios.filter(u=>!u.admin&&vao.includes(u.membro)).forEach(u=>{
    const titulo=f.data!==antes.data?`Data alterada: ${e.titulo} passou para ${dt(f.data)}`:`Alteração em ${e.titulo} de ${dt(f.data)}`;
    const a={id:uid('al'), em:HOJE_ISO, regra:'troca', chave:`troca:${e.id}:${u.id}:${ts}`, u:u.id, enc:e.id, titulo, texto:`Antes: ${textoEnc(antes)}. Agora: ${textoEnc(f)}. Sua confirmação foi mantida; se não puder, avise a ausência na Agenda Orchestra.`};
    log.push(a); novos.push(a);
    S.disparos.unshift({id:uid('d'), ts, data:HOJE_ISO, canal:'email', para:`${u.nome||''} (alerta · aguardando SMTP)`, assunto:'[Orchestra] '+titulo, corpo:a.texto}); });
  S.alertas={cfg:alertasCfg(), log:log.slice(-500)};
  return novos;
}
function avisarCancelado(e){
  const vao=Object.entries(e.rsvp||{}).filter(([,v])=>v&&v.r==='vou').map(([m])=>m); if(!vao.length) return [];
  const ts=Date.now(), log=alertasLog().slice(), novos=[];
  S.usuarios.filter(u=>!u.admin&&vao.includes(u.membro)).forEach(u=>{
    const titulo=`Cancelado: ${e.titulo} de ${dt(e.data)}`;
    const a={id:uid('al'), em:HOJE_ISO, regra:'troca', cancelado:true, data:e.data, chave:`cancel:${e.id}:${u.id}:${ts}`, u:u.id, enc:e.id, titulo, texto:`O encontro de ${textoEnc(fotoEnc(e))} não vai acontecer. Sua confirmação foi desconsiderada; os próximos seguem na Agenda Orchestra.`};
    log.push(a); novos.push(a);
    S.disparos.unshift({id:uid('d'), ts, data:HOJE_ISO, canal:'email', para:`${u.nome||''} (alerta · aguardando SMTP)`, assunto:'[Orchestra] '+titulo, corpo:a.texto}); });
  S.alertas={cfg:alertasCfg(), log:log.slice(-500)};
  return novos;
}
function mostrarAvisosTroca(l){
  modal('Avise quem já tinha confirmado',`<div class="note teal small" style="margin-bottom:10px">${l.length} pessoa${l.length>1?'s':''} ${l.length>1?'tinham':'tinha'} confirmado presença. O aviso já aparece nas pendências de cada uma quando entrar na plataforma. <b>O e-mail ainda não sai sozinho</b> (falta o SMTP): use ✉ ou WhatsApp para avisar agora.</div>
    <div class="tblwrap" style="max-height:380px;overflow:auto"><table class="tb"><thead><tr><th>Pessoa</th><th>Mensagem</th><th></th></tr></thead><tbody>${l.map(a=>{ const u=S.usuarios.find(x=>x.id===a.u)||{}, m=S.membros.find(x=>x.id===u.membro)||{};
      return `<tr><td class="small"><b>${esc(u.nome||'')}</b><div class="tiny muted">${esc(m.empresa||'')}</div></td><td class="small"><b>${esc(a.titulo)}</b><div class="tiny muted">${esc(a.texto)}</div></td><td class="small" style="white-space:nowrap">${linksAlerta(a,u,m)}</td></tr>`; }).join('')}</tbody></table></div>`,
    `<button class="btn pri" onclick="gerenciarPadroes()">Concluir</button>`,'wide');
}
const cienteTroca = a => (S.inter.lidos[a.u]||{})['tr:'+a.id];
/* o alerta aparece nas pendências da pessoa por 14 dias (o de ingresso não: ela já entrou); o de troca fica até ela dar ciente */
const pendenciasDe0=pendenciasDe;
pendenciasDe=function(){
  const L=pendenciasDe0(); if(nivel()==='admin') return L;
  const ac={rip:"ir('tutorial')", agenda:"ir(liberado('agenda')?'agenda':'tutorial')"}, bt={rip:'Ver a implantação', agenda:'Responder'};
  const vistos=new Set();
  const trocas=alertasLog().filter(a=>a.regra==='troca'&&a.u===S.me).reverse(), enc=new Set();
  trocas.forEach(a=>{ if(enc.has(a.enc)) return; enc.add(a.enc); const e=S.encontros.find(x=>x.id===a.enc); if(cienteTroca(a)||(a.cancelado?a.data<HOJE_ISO:(!e||e.data<HOJE_ISO))) return;
    L.unshift({g:'alta', ic:'🔔', t:a.titulo, d:a.texto, bt:'Ciente', ac:`marcaLido('tr:${a.id}');render()`}); });
  alertasLog().filter(a=>a.u===S.me&&ac[a.regra]&&-diasAte(a.em)<=14).reverse().forEach(a=>{ if(vistos.has(a.titulo)) return; vistos.add(a.titulo);
    L.unshift({g:'alta', ic:'🔔', t:a.titulo, d:a.texto, bt:bt[a.regra], ac:ac[a.regra]}); });
  return L;
};
