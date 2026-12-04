
/* =====================================================================
   SUGESTÕES DE MELHORIA DO APP — comando "💡 Sugerir melhoria" no topo,
   para associados. Cada sugestão segue o formato pedido pelo Jorge:
     Nome: <quem sugere>
     Sugestão de melhoria: <descrição da ideia>
     Porque estou sugerindo: <o que imagina ganhar ou resolver>
   A coordenação (Admin) responde e muda o status; os associados apoiam (+1).
   S.sugestoes = [{id, data, ts, por, membro, modulo, sugestao, porque, status, resposta, respEm, apoios:[]}]
   ===================================================================== */
const SUG_STATUS = {'nova':'t-brass','em análise':'t-teal','aprovada':'t-green','implementada':'t-navy','não será feita':'t-gray'};
const podeSugerir = () => nivel()==='associado' && onbCompleto(membro(meuMembro()));
const podeVerSug = () => nivel()==='admin' || podeSugerir();
function normalizaSugestoes(){
  if(S.sugestoes) return;
  S.sugestoes=[
    {id:'sg1',data:'2026-09-29',ts:new Date('2026-09-29T10:00:00').getTime(),por:'u2',membro:'m2',modulo:'prospeccao',status:'em análise',
      sugestao:'Avisar no WhatsApp de cada membro da frente quando o cartão de prospecção ficar parado há mais de 10 dias.',
      porque:'Hoje só percebemos que um lead esfriou na reunião mensal. Com o aviso, a frente retoma o contato antes de perder o timing.',
      resposta:'Boa! Vamos avaliar junto com o disparador de WhatsApp.',respEm:'2026-10-01',apoios:['u1','u4']},
    {id:'sg2',data:'2026-10-03',ts:new Date('2026-10-03T15:00:00').getTime(),por:'u5',membro:'m5',modulo:'contratos',status:'nova',
      sugestao:'Gerar o PDF do contrato direto da plataforma, a partir do modelo padrão do Jurídico.',
      porque:'Ganhar tempo na assinatura e garantir que todos os contratos da Orchestra saiam no mesmo modelo.',
      resposta:'',respEm:null,apoios:['u3']},
  ];
}
const fmtSugTexto = s => `Nome: ${usuario(s.por)?.nome||'—'}\nSugestão de melhoria: ${s.sugestao}\nPorque estou sugerindo: ${s.porque}`;
function abrirSugerir(){
  if(!podeSugerir()){ toast('O envio de sugestões é para os associados.'); return; }
  const u=eu(); const mods=[['geral','O app em geral'],...MODULOS.filter(m=>pode(m.id)).map(m=>[m.id,`${m.lt} · ${m.curto}`]),['mensal','Atualização mensal'],['painel','Meu painel']];
  modal('💡 Sugerir melhoria no app', `
    <div class="note teal small" style="margin-bottom:12px">Sua sugestão vai para a coordenação da Orchestra e fica visível para os associados, que podem apoiá-la.</div>
    <div class="sugform">
      <div class="sugl"><span class="sugk">Nome:</span><div class="grow"><input class="inp" value="${esc(u.nome)} — ${esc(membro(u.membro).empresa)}" readonly></div></div>
      <div class="sugl"><span class="sugk">Sugestão de melhoria:</span><div class="grow"><textarea class="inp" id="sg_s" rows="4" placeholder="Descreva a ideia: o que o app deveria fazer, mostrar ou facilitar."></textarea></div></div>
      <div class="sugl"><span class="sugk">Porque estou sugerindo:</span><div class="grow"><textarea class="inp" id="sg_p" rows="3" placeholder="O que você imagina ganhar ou resolver com isso."></textarea></div></div>
      <div class="sugl"><span class="sugk muted">Parte do app <span class="tiny">(opcional)</span>:</span><div class="grow"><select class="inp" id="sg_m">${mods.map(([k,t])=>`<option value="${k}" ${k===V.view?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div>
    </div>`,
    `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="enviarSugestao()">Enviar sugestão</button>`,'wide');
  setTimeout(()=>document.getElementById('sg_s')?.focus(),40);
}
function enviarSugestao(){
  const s=val('sg_s'), p=val('sg_p');
  if(s.length<15){ toast('Descreva a sugestão de melhoria (uma frase ao menos).'); document.getElementById('sg_s').focus(); return; }
  if(p.length<10){ toast('Conte por que está sugerindo: o que imagina ganhar ou resolver.'); document.getElementById('sg_p').focus(); return; }
  S.sugestoes.unshift({id:uid('sg'),data:HOJE_ISO,ts:Date.now(),por:S.me,membro:meuMembro(),modulo:val('sg_m'),sugestao:s,porque:p,status:'nova',resposta:'',respEm:null,apoios:[]});
  save(); fecharModal(); render();
  toast(`<div>💡</div><div><b>Sugestão enviada. Obrigado!</b><br>A coordenação vai analisar. Acompanhe em "Sugestões do app".</div>`,6000);
}
function nomeModulo(k){ return k==='geral'?'O app em geral':k==='mensal'?'Atualização mensal':k==='painel'?'Meu painel':(MODULOS.find(m=>m.id===k)?`${MODULOS.find(m=>m.id===k).lt} · ${MODULOS.find(m=>m.id===k).curto}`:'—'); }
function vSugestoes(){
  const adm=nivel()==='admin'; const f=V.sugFiltro||'todas';
  const l=S.sugestoes.filter(s=>f==='todas'||(f==='minhas'?s.por===S.me:s.status===f)).sort((a,b)=>(b.ts||0)-(a.ts||0));
  const cont=k=>k==='todas'?S.sugestoes.length:k==='minhas'?S.sugestoes.filter(s=>s.por===S.me).length:S.sugestoes.filter(s=>s.status===k).length;
  const filtros=[['todas','Todas'],...(adm?[]:[['minhas','Minhas']]),...Object.keys(SUG_STATUS).map(k=>[k,k[0].toUpperCase()+k.slice(1)])];
  return `<div class="sechead"><div class="h2">Sugestões de melhoria do app</div><span class="small muted">${S.sugestoes.length} sugest${S.sugestoes.length===1?'ão':'ões'}</span><span class="grow"></span>
    ${podeSugerir()?`<button class="btn pri sm" onclick="abrirSugerir()">💡 Sugerir melhoria</button>`:''}</div>
  <div class="chips" style="margin-bottom:14px">${filtros.map(([k,t])=>`<button class="chip ${f===k?'on':''}" onclick="V.sugFiltro='${k}';render()">${t}<span class="n">${cont(k)}</span></button>`).join('')}</div>
  <div class="col" style="gap:12px">${l.map(s=>{ const apoiei=s.apoios.includes(S.me), minha=s.por===S.me;
    return `<div class="card sugcard">
      <div class="sugtop"><span class="pill ${SUG_STATUS[s.status]}">${s.status}</span><span class="tiny muted">${dt(s.data)} · ${esc(nomeModulo(s.modulo))}</span><span class="grow"></span>
        ${!adm&&!minha?`<button class="act like ${apoiei?'on':''}" onclick="apoiarSug('${s.id}')" title="Apoiar esta sugestão">▲ <span>${s.apoios.length}</span></button>`:`<span class="tiny muted">▲ ${s.apoios.length} apoio${s.apoios.length===1?'':'s'}</span>`}</div>
      <div class="sugtxt">
        <div><b>Nome:</b> ${esc(usuario(s.por)?.nome||'—')} <span class="muted">· ${esc(membro(s.membro).empresa)}</span></div>
        <div><b>Sugestão de melhoria:</b> ${esc(s.sugestao)}</div>
        <div><b>Porque estou sugerindo:</b> ${esc(s.porque)}</div></div>
      ${s.resposta?`<div class="sugresp"><b>Coordenação</b> <span class="tiny muted">· ${dt(s.respEm)}</span><div class="small">${esc(s.resposta)}</div></div>`:''}
      ${adm?`<div class="row wrap" style="gap:8px;margin-top:10px"><select class="inp cmp" style="width:160px" id="sgst_${s.id}">${Object.keys(SUG_STATUS).map(k=>`<option ${s.status===k?'selected':''}>${k}</option>`).join('')}</select>
        <input class="inp cmp grow" id="sgrs_${s.id}" placeholder="Resposta da coordenação (opcional)" value="${esc(s.resposta||'')}"><button class="btn pri sm" onclick="responderSug('${s.id}')">Salvar</button></div>`:''}
    </div>`; }).join('')||'<div class="card empty">Nenhuma sugestão neste filtro.</div>'}</div>`;
}
function apoiarSug(id){ const s=S.sugestoes.find(x=>x.id===id); const i=s.apoios.indexOf(S.me); if(i>=0) s.apoios.splice(i,1); else s.apoios.push(S.me); save(); render(); }
function responderSug(id){ const s=S.sugestoes.find(x=>x.id===id); const st=val('sgst_'+id), r=val('sgrs_'+id);
  const mudou = st!==s.status || r!==(s.resposta||''); if(!mudou) return;
  s.status=st; if(r!==(s.resposta||'')){ s.resposta=r; s.respEm=HOJE_ISO; } save(); render(); toast('Sugestão atualizada.');
  if(st==='implementada') publicar({tipo:'comunidade', publico:'associados', titulo:`Melhoria no app: ${resumo(s.sugestao,70)}`, texto:`Sugestão de ${usuario(s.por)?.nome||''} (${membro(s.membro).empresa}) implementada. ${r||''}`, silencioso:true});
}
