
/* =====================================================================
   MENSAGENS AUTOMÁTICAS (Administração) — WhatsApp pelo número do sistema
   S.mensagens = {ligado, link, conf:{ativo,dias,hora,tipos,texto}, ref:{ativo,dia,hora,qtd,texto}}
   Quem decide o que sai é o banco (orq_msg_devidas); o robô de WhatsApp pede
   a fila a cada minuto. Nada sai com a régua desligada.
   ===================================================================== */
const MSG_LINK = 'https://orchestra-rede.vercel.app/?ir=confirmar';
const MSG_INI = () => ({ligado:false, link:MSG_LINK,
  conf:{ativo:true, dias:[2,0], hora:9, tipos:['vi','hh','pe','rg'],
    texto:'Olá, {nome}! O encontro *{evento}* é {quando}, {data}, {horario}.\nAinda não temos a sua confirmação. Responda em um clique se vai ou não:\n👉 {link}'},
  ref:{ativo:true, dia:1, hora:9, qtd:4,
    texto:'Bom dia, {nome}! Estes são os próximos encontros da Orchestra que ainda aguardam a sua confirmação:\n{lista}\n\nConfirme em um minuto:\n👉 {link}'}});
const msgCfg = () => { const b=MSG_INI(), c=S.mensagens||{}; return Object.assign(b, c, {conf:Object.assign(b.conf, c.conf||{}), ref:Object.assign(b.ref, c.ref||{})}); };
const DSEM_L = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const MSG_REGRA = {conf:'Confirmação do encontro', ref:'Reforço semanal'};

function salvarMsg(f){ const c=msgCfg(); f(c); S.mensagens=c; save(); render(); }
function vMensagens(){
  const c=msgCfg(), P=V.msgPainel;
  const hora=(k)=>`<select class="inp cmp" style="width:auto" onchange="salvarMsg(c=>c.${k}.hora=+this.value)">${[7,8,9,10,11,12,14,16,18].map(h=>`<option value="${h}" ${+c[k].hora===h?'selected':''}>${h}h</option>`).join('')}</select>`;
  const bloco=(k,tit,quando)=>`<div class="card pad" style="margin-bottom:14px">
    <div class="row wrap" style="gap:10px"><label class="row small" style="gap:6px"><input type="checkbox" ${c[k].ativo?'checked':''} onchange="salvarMsg(c=>c.${k}.ativo=this.checked)"><b>${tit}</b></label><span class="grow"></span></div>
    <div class="row wrap small" style="gap:8px;margin-top:8px">${quando}</div>
    <textarea class="inp" style="min-height:96px;font-size:13px;margin-top:10px" onchange="salvarMsg(c=>c.${k}.texto=this.value)">${esc(c[k].texto)}</textarea></div>`;
  const pessoa=id=>{ const u=S.usuarios.find(x=>x.id===id)||{}; return esc(u.nome||id); };
  const st={fila:['na fila','t-gray'], enviado:['enviado','t-green'], erro:['erro','t-red']};
  return `
  <div class="card pad" style="margin-bottom:14px;${c.ligado?'':'border-color:var(--brass)'}">
    <div class="row wrap" style="gap:10px"><div class="grow"><div class="h2">Envio automático pelo WhatsApp</div>
      <div class="small muted">As mensagens saem sozinhas pelo número do sistema da Qualitin, para os usuários com conta ativa e celular no cadastro da empresa. O link leva direto à confirmação de presença.</div></div>
      <label class="row" style="gap:8px;font-weight:700"><input type="checkbox" ${c.ligado?'checked':''} onchange="if(!this.checked||confirm('Ligar o envio automático? As mensagens devidas começam a sair pelo WhatsApp.'))salvarMsg(c=>c.ligado=this.checked);else this.checked=false"> ${c.ligado?'<span style="color:var(--green)">Ligado</span>':'Desligado'}</label></div>
  </div>
  <div class="note small" style="margin-bottom:12px">Variáveis: {nome} {evento} {data} {horario} {quando} {local} {reuniao} {lista} {link}. O link da reunião, quando o encontro tem um, entra sozinho no fim da mensagem; use {reuniao} para pô-lo em outro lugar. Use *texto* para negrito no WhatsApp.</div>
  ${bloco('conf','1 · Confirmação de cada encontro',`Enviar para quem ainda não respondeu <input class="inp cmp" style="width:80px" value="${esc((c.conf.dias||[]).join(', '))}" onchange="salvarMsg(c=>c.conf.dias=this.value.split(',').map(x=>parseInt(x,10)).filter(x=>x>=0))"> dias antes (0 = no dia, antes de começar), a partir das ${hora('conf')} · em: ${[['vi','Encontro mensal'],['hh','Happy hour'],['pe','Planejamento'],['rg','Regulares e únicos']].map(([t,n])=>`<label style="display:inline-flex;gap:4px"><input type="checkbox" ${(c.conf.tipos||[]).includes(t)?'checked':''} onchange="salvarMsg(c=>{c.conf.tipos=(c.conf.tipos||[]).filter(x=>x!=='${t}');if(this.checked)c.conf.tipos.push('${t}')})">${n}</label>`).join(' ')}`)}
  ${bloco('ref','2 · Reforço semanal dos próximos encontros',`Toda <select class="inp cmp" style="width:auto" onchange="salvarMsg(c=>c.ref.dia=+this.value)">${[1,2,3,4,5].map(d=>`<option value="${d}" ${+c.ref.dia===d?'selected':''}>${DSEM_L[d]}</option>`).join('')}</select>, a partir das ${hora('ref')}, lista os próximos <input class="inp cmp" style="width:56px" type="number" min="1" max="10" value="${c.ref.qtd}" onchange="salvarMsg(c=>c.ref.qtd=Math.max(1,+this.value||4))"> encontros e manda só para quem tem algum sem resposta`)}
  <div class="card pad">
    <div class="row" style="margin-bottom:8px"><div class="h2 grow">Prévia e histórico</div><button class="btn sm" onclick="carregarMsgPainel()">Atualizar</button></div>
    ${!MODO_REAL?'<div class="empty">Na demonstração não há envio. Na plataforma, aqui aparecem quem receberia agora e o que já saiu.</div>'
      : !P?'<div class="small muted">Carregando…</div>'
      : P.erro?`<div class="small" style="color:var(--red)">${esc(P.erro)}</div>`
      : `<div class="h3" style="margin:4px 0 6px">Devidas agora (${P.agora.length})${c.ligado?'':' · saem quando ligar o envio'}</div>
        ${P.agora.length?`<div class="tblwrap" style="max-height:300px;overflow:auto"><table class="tb"><thead><tr><th>Pessoa</th><th>Regra</th><th>Mensagem</th></tr></thead><tbody>${P.agora.map(a=>`<tr><td class="small"><b>${esc(a.nome)}</b><div class="tiny muted">${esc(a.empresa||'')}</div></td><td class="small">${MSG_REGRA[a.regra]}${a.ja?'<div class="tiny muted">já enviada</div>':''}</td><td class="small" style="white-space:pre-wrap">${esc(a.texto)}</td></tr>`).join('')}</tbody></table></div>`
          :`<div class="small muted">Ninguém neste momento (fora do dia ou do horário configurado, ou todos já responderam).</div>${P.exemplo.length?`<div class="tiny muted" style="margin:10px 0 4px">Exemplo de como a mensagem chega, sem considerar o dia e a hora:</div><div class="small" style="white-space:pre-wrap;background:var(--bg2,#f5f3ee);padding:10px;border-radius:8px">${esc(P.exemplo[0].texto)}</div>`:''}`}
        <div class="h3" style="margin:14px 0 6px">Enviadas (${P.historico.length})</div>
        ${P.historico.length?P.historico.map(h=>`<div class="tiny" style="padding:3px 0;border-bottom:1px solid var(--line)">${new Date(h.criado_em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · <b>${pessoa(h.usuario)}</b> · ${MSG_REGRA[h.regra]||h.regra} · <span class="pill ${st[h.status]?.[1]||''}">${st[h.status]?.[0]||h.status}</span>${h.erro?` <span style="color:var(--red)">${esc(h.erro)}</span>`:''}</div>`).join(''):'<div class="small muted">Nada enviado ainda.</div>'}`}
  </div>`;
}
async function carregarMsgPainel(){
  if(!MODO_REAL) return;
  try{ V.msgPainel=await rpc('orq_msg_painel'); }catch(e){ V.msgPainel={erro:e.message||'Não consegui carregar.'}; }
  if(V.view==='mensagens') render();
}

/* ---------- link da mensagem: ?ir=confirmar abre a Agenda na confirmação ---------- */
const MSG_IR = /[?&]ir=confirmar\b/.test(location.search);
if(MSG_IR) V.confirmar=true;
function irConfirmar(){
  if(!V.confirmar) return;
  try{ const q=location.search.replace(/([?&])ir=confirmar&?/,'$1').replace(/[?&]$/,''); history.replaceState(null,'',location.pathname+q+location.hash); }catch(_){}
  setTimeout(()=>{ const el=document.getElementById('confirmar'); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); },350);
}
