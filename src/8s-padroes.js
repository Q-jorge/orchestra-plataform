/* =====================================================================
   B — PADRÃO DOS ENCONTROS e eventos regulares.
   S.padroes = [{id, nome, tipo:'vi'|'hh'|'pe'|'rg', freq:'meses'|'semanal'|'quinzenal',
     meses:[1..12], semana:1..4|5 (5 = última), dia:0..6 (0 = domingo), excecoes:{mes:semana},
     horario, dias, local, cidade, modo, cidades:[...] (alterna a cada ocorrência),
     mesesAlt:[...], localAlt, cidadeAlt, modoAlt, publico:'todos'|'associados',
     pauta:'um item por linha' (rg), pautaLivre (hh), data (freq 'unica': evento de uma só data), inicio (início do padrão, opcional; no quinzenal também acerta as semanas), fim (data limite, opcional)}]
   Cada encontro gerado guarda e.padrao = id do padrão.
   ===================================================================== */
const DSEM_N = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const DSEM_C = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const FREQ_P = {meses:'Mensal (escolha os meses)', semanal:'Semanal', quinzenal:'Quinzenal'};
const PADROES_INI = () => [
  {id:'p_vi', nome:'Encontro mensal', tipo:'vi', freq:'meses', meses:[1,2,3,4,5,6,7,8,9,10,11,12], semana:5, dia:2, excecoes:{12:3}, horario:'9h–12h', dias:1,
   local:'Google Meet', cidade:'Virtual', modo:'virtual', mesesAlt:[3,7,11], localAlt:'Qualitin', cidadeAlt:'Porto Alegre', modoAlt:'híbrido', publico:'todos'},
  {id:'p_hh', nome:'Happy hour', tipo:'hh', freq:'meses', meses:[3,5,7,9,11,12], semana:2, dia:4, excecoes:{3:3,9:3}, horario:'19h–22h', dias:1,
   local:'A definir', cidade:'', cidades:['São Paulo','Porto Alegre'], modo:'presencial', mesesAlt:[], publico:'todos', pautaLivre:'Pauta livre — relacionamento e apresentação de convidados.'},
  {id:'p_pe', nome:'Planejamento Estratégico', tipo:'pe', freq:'meses', meses:[2], semana:3, dia:4, excecoes:{}, horario:'', dias:2,
   local:'A definir', cidade:'Serra gaúcha', modo:'presencial', mesesAlt:[], publico:'associados'},
];
const padroes = () => S.padroes || PADROES_INI();
const padrao = id => padroes().find(p=>p.id===id);
const padroesAtivos = () => padroes().filter(p=>p.freq!=='unica'||!p.data||p.data>=HOJE_ISO);   // evento único que já passou sai das listas
/* a coordenação grava os padrões na 1ª vez e liga a eles os encontros futuros que já existiam */
function normalizaPadroes(){
  if(nivel()!=='admin') return;
  let mudou=false;
  if(!S.padroes){ S.padroes=PADROES_INI(); mudou=true; }
  S.encontros.forEach(e=>{ if(e.padrao || (e.dataFim||e.data)<HOJE_ISO) return; const p=S.padroes.find(x=>x.tipo===e.tipo && x.tipo!=='rg'); if(p){ e.padrao=p.id; mudou=true; } });
  if(mudou) save();
}

/* ---------- regra de datas ---------- */
function nDiaDoMes(y, m, dia, sem){
  if(sem===5){ const d=new Date(y,m,0); while(d.getDay()!==dia) d.setDate(d.getDate()-1); return iso(d); }
  const d=new Date(y,m-1,1); while(d.getDay()!==dia) d.setDate(d.getDate()+1); d.setDate(d.getDate()+7*(sem-1)); return iso(d);
}
function datasDoPadrao(p, de=HOJE_ISO, ate=addDias(HOJE_ISO,365)){
  if(p.freq==='unica') return p.data&&p.data>=HOJE_ISO?[p.data]:[];
  if(p.inicio && p.inicio>de){ de=p.inicio; ate=addDias(de,365); }   // padrão que ainda vai começar: 12 meses a partir do início
  if(p.fim && p.fim<ate) ate=p.fim;
  const out=[];
  if(p.freq==='semanal' || p.freq==='quinzenal'){
    const d=new Date(de+'T12:00:00'); while(d.getDay()!==p.dia) d.setDate(d.getDate()+1); let s=iso(d);
    if(p.freq==='quinzenal' && p.inicio){ const sem=Math.round((new Date(s+'T12:00:00')-new Date(p.inicio+'T12:00:00'))/864e5/7); if(((sem%2)+2)%2) s=addDias(s,7); }
    for(; s<=ate; s=addDias(s, p.freq==='semanal'?7:14)) out.push(s);
    return out.filter(d=>!(p.pular||[]).includes(d));
  }
  const y0=+de.slice(0,4), m0=+de.slice(5,7);
  for(let k=0;k<13;k++){ const y=y0+Math.floor((m0-1+k)/12), m=(m0-1+k)%12+1; if(!(p.meses||[]).includes(m)) continue;
    const s=nDiaDoMes(y, m, p.dia, +((p.excecoes||{})[m]||p.semana)); if(s>=de && s<=ate) out.push(s); }
  return out.filter(d=>!(p.pular||[]).includes(d));
}
const ordP = (n, dia) => { const masc = dia===0||dia===6; return n===5 ? (masc?'último':'última') : n+(masc?'º':'ª'); };
const listaMeses = l => l.map(m=>MES3[m-1]).join(', ');
function descPadrao(p){
  const dia=DSEM_C[p.dia]; const masc=p.dia===0||p.dia===6; let q;
  if(p.freq==='unica') q=`uma única vez, ${p.data?dia+', '+dt(p.data):'data a definir'}`;
  else if(p.freq==='semanal') q=`${masc?'todo':'toda'} ${dia}`;
  else if(p.freq==='quinzenal') q=`a cada 2 semanas, ${masc?'no':'na'} ${dia}`;
  else { const n=(p.meses||[]).length;
    q=`${ordP(p.semana,p.dia)} ${dia} do mês, ${n===12?'todo mês':n===1?'em '+MESES[p.meses[0]-1]:`${n}× ao ano (${listaMeses(p.meses)})`}`;
    const ex=Object.entries(p.excecoes||{}); if(ex.length) q+=` · ${ex.map(([m,s])=>`em ${MESES[m-1]}, ${ordP(+s,p.dia)} ${dia}`).join('; ')}`; }
  const h = p.dias>1 ? `${p.dias} dias${p.horario?' · '+p.horario:''}` : (p.horario||'');
  const onde = (p.cidades||[]).length>1 ? `alternando ${p.cidades.join(' e ')}` : [p.local,p.cidade].filter(x=>x&&x!=='—'&&x!=='Virtual').join(', ');
  const alt = (p.mesesAlt||[]).length ? ` · em ${listaMeses(p.mesesAlt)}: ${p.modoAlt||'presencial'}${p.localAlt?' em '+[p.localAlt,p.cidadeAlt].filter(Boolean).join(', '):''}` : '';
  return `${q}${h?' · '+h:''} · ${p.modo}${onde?', '+onde:''}${alt}${p.inicio&&p.inicio>HOJE_ISO?` · a partir de ${dt(p.inicio)}`:''}${p.fim?` · até ${dt(p.fim)}`:''}${(p.pular||[]).filter(d=>d>=HOJE_ISO).length?` · sem ${p.pular.filter(d=>d>=HOJE_ISO).map(dt).join(', ')}`:''}`;
}
const quemPadrao = p => p.tipo==='pe'||p.publico==='associados' ? 'Somente associados' : 'Associados, parceiros e indicados';
const siglaCid = c => /paulo/i.test(c)?'SP':/porto alegre/i.test(c)?'POA':c;

/* ---------- gerar / aplicar às datas futuras ---------- */
function rodizioAssoc(){ return membrosAtivos().filter(m=>m.nivel==='associado' && !/orchestra/i.test(m.empresa)); }
function montarEnc(p, d, i, velho){
  const m=+d.slice(5,7), alt=(p.mesesAlt||[]).includes(m);
  // a alternância segue o mês, não a posição: mudar o início do padrão não desloca as cidades
  const posCid = p.freq==='meses' ? (+d.slice(0,4))*(p.meses||[]).length+[...(p.meses||[])].sort((x,y)=>x-y).indexOf(m) : i;
  let cidade = alt ? (p.cidadeAlt||p.cidade) : (p.cidades||[]).length>1 ? p.cidades[posCid%p.cidades.length] : p.cidade;
  let local = alt ? (p.localAlt||p.local) : p.local;
  if(velho && velho.cidade===cidade && velho.local && velho.local!=='A definir' && (!local || local==='A definir')) local=velho.local;   // mantém o local já combinado
  const e = Object.assign(velho||{id:uid('e'), rsvp:{}, rsvpP:{}}, {tipo:p.tipo, padrao:p.id, data:d, horario:p.horario||'', local:local||'A definir', cidade:cidade||'—', modo:alt?(p.modoAlt||'presencial'):p.modo});
  if(!e.linkProprio){ if(p.link) e.link=p.link; else delete e.link; }   // link fixo do padrão (o encontro pode ter um próprio)
  if(p.tipo==='vi'){ e.titulo=p.nome+' — '+MESES[m-1];
    if(!velho){ const r=rodizioAssoc(); const k=S.encontros.filter(x=>x.tipo==='vi'&&x.data<d).length+i; Object.assign(e,{b4:r.length?r[k%r.length].id:null, c1:r.length?r[(k+3)%r.length].id:null, c1tema:'', presenca:[], avaliacoes:[], notas:{}}); } }
  if(p.tipo==='hh'){ e.titulo=p.nome+((p.cidades||[]).length>1?' '+siglaCid(cidade):''); if(!velho) Object.assign(e,{pautaLivre:p.pautaLivre||'Pauta livre.', confirmados:[]}); }
  if(p.tipo==='pe'){ e.titulo=p.nome+' '+d.slice(0,4); e.dataFim=addDias(d,(p.dias||2)-1); if(!velho) Object.assign(e,{etapa:'coleta', temas:[], homologacao:null}); }
  if(p.tipo==='rg'){ e.titulo=p.nome; e.publico=p.publico||'todos'; e.dataFim=p.dias>1?addDias(d,p.dias-1):undefined; if(!e.dataFim) delete e.dataFim;
    const pl=pautaLista(p); e.pautaItens=pl.map(x=>x.t); e.pautaMin=pl.map(x=>+x.m||0); if(!velho) e.notas={}; }
  return e;
}
const temRespostas = e => Object.keys(e.rsvp||{}).length || Object.keys(e.rsvpP||{}).length || Object.values(e.notas||{}).some(Boolean) || (e.presenca||[]).length || (e.temas||[]).length;
/* soCriar: só cria o que falta (não mexe nos encontros já marcados) */
function aplicarPadrao(pid, soCriar){
  const p=padrao(pid); const datas=datasDoPadrao(p);
  const fut=S.encontros.filter(e=>e.padrao===pid && e.data>=HOJE_ISO).sort((a,b)=>a.data.localeCompare(b.data));
  const passados=S.encontros.filter(e=>e.padrao===pid && e.data<HOJE_ISO).length;
  const porMes = p.freq==='meses'; const usados=new Set(); const r={criados:0, movidos:0, removidos:0, mantidos:0, comResp:0, avisos:[]};
  // pareia pela data e depois pelo mês; a data que sobrou recebe o encontro que saiu do padrão (mudar de mês move, não duplica)
  const par=datas.map(d=>{ const v=fut.find(e=>e.data===d); if(v) usados.add(v); return v; });   // a data que continua igual fica com o seu encontro
  if(porMes) datas.forEach((d,i)=>{ if(par[i]) return; const v=fut.find(e=>!usados.has(e) && e.data.slice(0,7)===d.slice(0,7)); if(v){ usados.add(v); par[i]=v; } });
  datas.forEach((d,i)=>{
    let v=par[i]; if(!v && !soCriar){ v=fut.find(e=>!usados.has(e) && !(p.pular||[]).includes(e.data)); if(v) usados.add(v); }   // encontro de data pulada não muda de data: é cancelado
    if(v){ if(soCriar) return; if(v.data!==d){ r.movidos++; if(Object.keys(v.rsvpP||v.rsvp||{}).length) r.comResp++; } const antes=fotoEnc(v); montarEnc(p,d,passados+i,v); r.avisos.push(...avisarTroca(v,antes)); return; }
    S.encontros.push(montarEnc(p,d,passados+i)); r.criados++;
  });
  // data pulada (feriado etc.) cancela mesmo com respostas, e quem tinha confirmado recebe o aviso; fora disso, encontro com respostas fica
  if(!soCriar) fut.filter(e=>!usados.has(e)).forEach(e=>{ const pulada=(p.pular||[]).includes(e.data) || foraDaJanela(p,e.data);
    if(!pulada && temRespostas(e)) { r.mantidos++; return; }
    if(pulada){ r.avisos.push(...avisarCancelado(e)); r.cancelados=(r.cancelados||0)+1; } else r.removidos++;
    S.encontros.splice(S.encontros.indexOf(e),1); });
  return r;
}
// data fora do período do padrão (depois da data limite ou antes do início): o padrão encerrou ali, então o encontro é cancelado
const foraDaJanela = (p, d) => p.freq!=='unica' && ((p.fim && d>p.fim) || (p.inicio && d<p.inicio));
function resumoAplicar(r){ return [r.criados&&`${r.criados} criado${r.criados>1?'s':''}`, r.movidos&&`${r.movidos} com data ajustada`, r.removidos&&`${r.removidos} removido${r.removidos>1?'s':''}`, r.cancelados&&`${r.cancelados} cancelado${r.cancelados>1?'s':''} (data pulada ou fora do período)`,
  r.mantidos&&`${r.mantidos} fora do padrão mantido${r.mantidos>1?'s':''} (já tinha${r.mantidos>1?'m':''} respostas)`].filter(Boolean).join(' · ') || 'nada mudou: as datas já seguem o padrão'; }
function aplicarUm(pid){ const r=aplicarPadrao(pid); save(); render(); gerenciarPadroes(); if(r.avisos.length) return mostrarAvisosTroca(r.avisos);
  toast(`<div>✓</div><div><b>${esc(padrao(pid).nome)}</b>: ${resumoAplicar(r)}.${r.comResp?`<br>${r.comResp} já tinha${r.comResp>1?'m':''} confirmações: avise a rede da nova data.`:''}</div>`,6000); }

/* ---------- cores: único ou até 3× ao ano = quente; frequente = tons de azul (virtual) ou de verde (presencial/híbrido), um tom por padrão ---------- */
const vezesAno = p => p.freq==='unica'?1:p.freq==='semanal'?52:p.freq==='quinzenal'?26:(p.meses||[]).length;
const padraoQuente = p => vezesAno(p)<=3;
const familiaCor = modo => modo==='virtual'?'v':'p';
function clsPadrao(p, modo){
  if(padraoQuente(p)){ const l=padroes().filter(padraoQuente); return `ev-q${Math.max(0,l.findIndex(x=>x.id===p.id))%4+1}`; }   // q5 é do Evento Orchestra
  const l=padroes().filter(x=>!padraoQuente(x));   // o tom vem da ordem entre os frequentes: um mês híbrido do mensal não fica igual ao happy hour
  return `ev-${familiaCor(modo||p.modo)}${Math.max(0,l.findIndex(x=>x.id===p.id))%4+1}`; }
function clsEnc(e){ const p=e.padrao&&padrao(e.padrao); if(p) return clsPadrao(p,e.modo); return e.tipo==='rg'?'ev-q4':TIPO_ENC[e.tipo].cls; }   // regular sem padrão: sobra de um evento excluído, não se repete
function legendaPadroes(){ const l=padroesAtivos().filter(p=>p.tipo!=='pe'||pode('r_pe'));
  return l.map(p=>`<span><i class="${clsPadrao(p)}"></i>${esc(p.nome)}</span>`).join('')+(S.eventos.length?`<span><i class="${TIPO_ENC.ev.cls}"></i>${TIPO_ENC.ev.nome}</span>`:'')+`<span class="tiny muted" style="flex-basis:100%">Azul: virtual · Verde: presencial ou híbrido · Cores quentes: evento único ou até 3× ao ano</span>`; }

/* ---------- tempo dos itens da pauta (minutos) ---------- */
const pautaLista = p => { const l=String(p.pauta||'').split('\n').map(x=>x.trim()).filter(Boolean), m=p.pautaMin||[]; return l.map((t,i)=>({t, m:m[i]||''})); };
function iniHorario(h){ const m=String(h||'').match(/(\d{1,2})h(\d{2})?\D+(\d{1,2})h(\d{2})?/); return m?{ini:+m[1]*60+(+m[2]||0), fim:+m[3]*60+(+m[4]||0)}:null; }
const fmtHora = n => `${Math.floor(n/60)}h${n%60?String(n%60).padStart(2,'0'):''}`;
function tempoItem(horario, acum, min){ if(!(+min>0)) return ''; const h=iniHorario(horario); return `<div class="tiny muted" style="margin-top:3px">${h?fmtHora(h.ini+acum)+' às '+fmtHora(h.ini+acum+ +min)+' · ':''}<b>${+min} min</b></div>`; }
function resumoTempo(total, horario){ if(!total) return ''; const h=iniHorario(horario), d=h&&h.fim-h.ini;
  return `<b>Tempo da pauta: ${total} min</b>${d?` de ${d} min do encontro`:''}${d&&total>d?` · <b style="color:var(--red)">passa ${total-d} min</b>`:d&&total<d?` · sobram ${d-total} min`:''}`; }
const totalPautaCfg = () => resumoTempo(S.config.pauta.flatMap(s=>s.itens).reduce((n,x)=>n+(+x.min||0),0), (padrao('p_vi')||{}).horario);
function cfgMinPauta(si,ii,v){ const it=S.config.pauta[si].itens[ii], n=+v||0; if(n>0) it.min=n; else delete it.min; save(); const el=document.getElementById('cfg_pt'); if(el) el.innerHTML=totalPautaCfg(); }
function pdLinha(t,m){ return `<div class="row pd_row" style="gap:6px;margin-bottom:6px"><input class="inp pd_pi" value="${esc(t)}" placeholder="Item da pauta"><input class="inp pd_pm" type="number" min="0" step="5" style="width:84px;flex:none" value="${esc(String(m))}" placeholder="0"><span class="tiny muted">min</span><button class="btn ghost sm" title="Tirar o item" onclick="this.closest('.pd_row').remove();lerPadrao();pdTotal()">✕</button></div>`; }
function pdTotal(){ const el=document.getElementById('pd_tot'); if(el) el.innerHTML=resumoTempo((PD.pautaMin||[]).reduce((n,x)=>n+(+x||0),0), PD.dias>1?'':PD.horario); }

/* ---------- telas ---------- */
function cardsPadroes(){
  const adm=nivel()==='admin';
  const l=padroesAtivos().filter(p=>p.tipo!=='pe'||pode('r_pe'));
  const cls=clsPadrao;
  return `<div class="sechead" style="margin-top:0"><div class="h2">Padrão dos encontros</div><span class="small muted">a regra que gera as datas da agenda</span><span class="grow"></span>${adm?`<button class="btn sm" onclick="gerenciarPadroes()">⚙ Padrões e eventos regulares</button>`:''}</div>
  <div class="grid4" style="margin-bottom:18px">${l.map(p=>`<div class="card pad padcard"><div class="row"><span class="datebox ${cls(p)}" style="width:12px;height:30px;padding:0;border-radius:4px"></span><div class="grow"><div class="h3">${esc(p.nome)}</div><div class="tiny muted">${quemPadrao(p)}</div></div>${adm?`<button class="btn ghost sm" onclick="editarPadrao('${p.id}')" title="Editar o padrão">✎</button>`:''}</div>
    <div class="small" style="margin-top:8px">${descPadrao(p)}</div>
    <div class="small muted" style="margin-top:4px">${p.tipo==='pe'?'Construção da pauta, homologação e estratégia no Studio.':p.tipo==='hh'?'Pauta livre, informal.':p.tipo==='vi'?'Pauta padrão A–E, com rodízio de apresentações e avaliação por cartão.':`Pauta: ${(String(p.pauta||'').split('\n').filter(x=>x.trim()).length)||'sem'} itens, com registro de cada um${(p.pautaMin||[]).some(x=>+x>0)?` · ${p.pautaMin.reduce((n,x)=>n+(+x||0),0)} min`:''}.`}</div></div>`).join('')}
    ${S.eventos.length?`<div class="card pad padcard"><div class="row"><span class="datebox ev-q5" style="width:12px;height:30px;padding:0;border-radius:4px"></span><div><div class="h3">${TIPO_ENC.ev.nome}</div><div class="tiny muted">${TIPO_ENC.ev.quem}</div></div></div><div class="small" style="margin-top:8px">${TIPO_ENC.ev.freq}</div></div>`:''}</div>`;
}
function gerenciarPadroes(){
  normalizaPadroes();
  modal('Padrões e eventos regulares', `<div class="note small" style="margin-bottom:12px">Cada padrão descreve <b>quando</b> o encontro acontece (dia da semana, semana do mês, meses), <b>horário</b>, <b>local</b> e <b>pauta</b>. "Aplicar" gera as datas dos próximos 12 meses na Agenda Orchestra e ajusta as que já existem; encontros com confirmações ou registros nunca são apagados.</div>
    ${padroesAtivos().map(p=>{ const fut=S.encontros.filter(e=>e.padrao===p.id&&e.data>=HOJE_ISO), n=fut.length, ds=datasDoPadrao(p), prev=ds.length;
      const extras=fut.filter(e=>!ds.includes(e.data)), presos=extras.filter(e=>temRespostas(e)&&!(p.pular||[]).includes(e.data)&&!foraDaJanela(p,e.data));
      const falta=ds.some(d=>!fut.some(e=>e.data===d)) || extras.length>presos.length;
      return `<div class="padrow"><span class="datebox ${clsPadrao(p)}" style="width:10px;height:34px;padding:0;border-radius:4px"></span><div class="grow"><div><b>${esc(p.nome)}</b> <span class="tag ${clsPadrao(p)}" style="color:#fff">${p.freq==='unica'?'único':p.tipo==='rg'?'regular':TIPO_ENC[p.tipo].curto}</span></div><div class="small">${descPadrao(p)}</div>
        <div class="tiny muted">${n} na agenda${p.freq==='unica'?'':` · ${prev} pelo padrão nos próximos 12 meses`}${falta?' <b style="color:var(--amber)">— falta aplicar</b>':''}${presos.length?` <span title="Datas fora do padrão que já têm confirmações: o Aplicar não as apaga. Para tirar, abra o encontro e use Cancelar este encontro.">· ${presos.length} fora do padrão com confirmações (${presos.map(e=>dtc(e.data)).join(', ')})</span>`:''}</div></div>
        <button class="btn sm" onclick="editarPadrao('${p.id}')">Editar</button><button class="btn sm pri" onclick="aplicarUm('${p.id}')">Aplicar</button></div>`; }).join('')}`,
    `<button class="btn" onclick="fecharModal()">Fechar</button><button class="btn" onclick="editarPadrao(null,'unica')">${ICON.plus} Evento único</button><button class="btn pri" onclick="editarPadrao()">${ICON.plus} Evento regular</button>`,'wide');
}
let PD = null;   // padrão em edição
function editarPadrao(pid, freq){
  normalizaPadroes();
  PD = pid ? JSON.parse(JSON.stringify(padrao(pid))) : {id:'', nome:'', tipo:'rg', freq:'meses', meses:[1,2,3,4,5,6,7,8,9,10,11,12], semana:1, dia:1, excecoes:{}, horario:'9h–10h', dias:1, local:'Google Meet', cidade:'Virtual', modo:'virtual', mesesAlt:[], publico:'associados', pauta:''};
  if(!pid && freq) PD.freq=freq;
  desenharPadrao();
}
function lerPadrao(){
  const g=id=>document.getElementById(id); if(!g('pd_n')) return;
  Object.assign(PD,{nome:val('pd_n'), freq:val('pd_f'), dia:+val('pd_d'), horario:val('pd_h'), local:val('pd_l'), cidade:val('pd_c'), modo:val('pd_mo')});
  if(g('pd_s')) PD.semana=+val('pd_s');
  if(g('pd_du')){ PD.data=val('pd_du'); if(PD.data) PD.dia=new Date(PD.data+'T12:00:00').getDay(); }
  if(g('pd_i')) PD.inicio=val('pd_i');
  if(g('pd_fim')) PD.fim=val('pd_fim')||'';
  if(g('pd_dias')) PD.dias=Math.max(1,+val('pd_dias')||1);
  if(g('pd_cs')) PD.cidades=val('pd_cs').split(',').map(x=>x.trim()).filter(Boolean);
  if(g('pd_pub')) PD.publico=val('pd_pub');
  if(g('pd_lk')) PD.link=val('pd_lk').trim();
  if(g('pd_itens')){ const ls=[...document.querySelectorAll('#pd_itens .pd_row')].map(r=>({t:r.querySelector('.pd_pi').value.replace(/\s*\n\s*/g,' ').trim(), m:+r.querySelector('.pd_pm').value||0})).filter(x=>x.t); PD.pauta=ls.map(x=>x.t).join('\n'); PD.pautaMin=ls.map(x=>x.m); }
  if(g('pd_pl')) PD.pautaLivre=val('pd_pl');
  if(g('pd_la')) Object.assign(PD,{localAlt:val('pd_la'), cidadeAlt:val('pd_ca'), modoAlt:val('pd_ma')});
  PD.meses=[...document.querySelectorAll('.pd_m:checked')].map(x=>+x.value);
  PD.mesesAlt=[...document.querySelectorAll('.pd_ma:checked')].map(x=>+x.value);
}
function pdPular(acao, d){ lerPadrao(); PD.pular=PD.pular||[]; if(acao==='+'){ const v=val('pd_pu'); if(v&&!PD.pular.includes(v)) PD.pular=[...PD.pular,v].sort(); } else PD.pular=PD.pular.filter(x=>x!==d); desenharPadrao(); }
function pdMeses(l){ lerPadrao(); PD.meses=l; desenharPadrao(); }
function pdExc(acao, m){ lerPadrao(); PD.excecoes=PD.excecoes||{}; if(acao==='+'){ const mm=+val('pd_em'), s=+val('pd_es'); if(mm) PD.excecoes[mm]=s; } else delete PD.excecoes[m]; desenharPadrao(); }
function desenharPadrao(){
  const p=PD, novo=!p.id, porMes=p.freq==='meses', unica=p.freq==='unica';
  const sel=(id,ops,v,on='')=>`<select class="inp" id="${id}" ${on}>${ops.map(([k,t])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${t}</option>`).join('')}</select>`;
  const semOps=[1,2,3,4,5].map(n=>[n,ordP(n,p.dia)]);
  const chk=(cls,l)=>MESES.map((mn,i)=>`<label class="pdm"><input type="checkbox" class="${cls}" value="${i+1}" ${(l||[]).includes(i+1)?'checked':''}>${MES3[i]}</label>`).join('');
  const prev=datasDoPadrao(p).slice(0,6);
  modal(novo?(unica?'Novo evento único':'Novo evento regular'):unica?esc(p.nome):`Padrão: ${esc(p.nome)}`, `<div class="fgrid" oninput="lerPadrao();pdTotal()" onchange="lerPadrao();pdTotal();desenharPrevia()">
    <div class="full"><label class="fl">Nome</label><input class="inp" id="pd_n" value="${esc(p.nome)}" placeholder="Ex.: Comitê comercial, Reunião de coordenação"></div>
    <div><label class="fl">Frequência</label>${sel('pd_f',Object.entries(p.tipo==='rg'?{...FREQ_P,unica:'Uma única vez'}:FREQ_P),p.freq,'onchange="lerPadrao();desenharPadrao()"')}</div>
    ${unica?`<div><label class="fl">Data</label><input class="inp" type="date" id="pd_du" min="${HOJE_ISO}" value="${p.data||''}"><input type="hidden" id="pd_d" value="${p.dia}"></div>`:`<div><label class="fl">Dia da semana</label>${sel('pd_d',DSEM_N.map((d,i)=>[i,d]),p.dia,'onchange="lerPadrao();desenharPadrao()"')}</div>`}
    ${porMes?`<div><label class="fl">Semana do mês</label>${sel('pd_s',semOps,p.semana)}</div><div></div>
    <div class="full"><label class="fl">Meses <span class="muted">· <a href="#" onclick="pdMeses([1,2,3,4,5,6,7,8,9,10,11,12]);return false">todos</a> · <a href="#" onclick="pdMeses([2,4,6,8,10,12]);return false">bimestral</a> · <a href="#" onclick="pdMeses([3,6,9,12]);return false">trimestral</a> · <a href="#" onclick="pdMeses([6,12]);return false">semestral</a></span></label><div class="pdmeses">${chk('pd_m',p.meses)}</div></div>
    <div class="full"><label class="fl">Exceções <span class="muted">(um mês em outra semana, ex.: dezembro antes das festas)</span></label>
      ${Object.entries(p.excecoes||{}).map(([m,s])=>`<span class="tag t-gray" style="margin:0 6px 6px 0">${MESES[m-1]}: ${ordP(+s,p.dia)} ${DSEM_C[p.dia]} <a href="#" onclick="pdExc('-',${m});return false">✕</a></span>`).join('')}
      <div class="row" style="gap:6px">${sel('pd_em',[[0,'mês…'],...MESES.map((mn,i)=>[i+1,mn])],0)}${sel('pd_es',semOps,3)}<button class="btn sm" onclick="pdExc('+')">Incluir</button></div></div>`
    :''}
    ${unica?'':`    <div><label class="fl">Início do padrão <span class="muted">(opcional; vazio = a partir de hoje)</span></label><input class="inp" type="date" id="pd_i" value="${p.inicio||(p.freq==='quinzenal'?HOJE_ISO:'')}"></div>
    <div><label class="fl">Data limite <span class="muted">(opcional; vazio = sem fim)</span></label><div class="row" style="gap:6px"><input class="inp" type="date" id="pd_fim" min="${HOJE_ISO}" value="${p.fim||''}">${p.fim?`<button class="btn ghost sm" title="Sem data limite" onclick="document.getElementById('pd_fim').value='';lerPadrao();desenharPrevia()">✕</button>`:''}</div></div>
    <div class="full"><label class="fl">Pular datas <span class="muted">(feriados ou recessos: o padrão não gera encontro nesses dias)</span></label>
      ${(p.pular||[]).map(d=>`<span class="tag t-gray" style="margin:0 6px 6px 0">${dt(d)} <a href="#" onclick="pdPular('-','${d}');return false">✕</a></span>`).join('')}
      <div class="row" style="gap:6px"><input class="inp" type="date" id="pd_pu" style="max-width:190px"><button class="btn sm" onclick="pdPular('+')">Pular</button></div></div>
    <div class="full tiny muted">Só há encontros entre essas duas datas. Ao aplicar, os que ficarem fora saem da agenda ou mudam para uma data do padrão; os que já têm respostas nunca são apagados.</div>`}
    <div><label class="fl">Horário</label><input class="inp" id="pd_h" value="${esc(p.horario||'')}" placeholder="9h–12h"></div>
    <div><label class="fl">Duração</label>${sel('pd_dias',[[1,'1 dia'],[2,'2 dias'],[3,'3 dias']],p.dias||1)}</div>
    <div><label class="fl">Formato</label>${sel('pd_mo',[['virtual','virtual'],['presencial','presencial'],['híbrido','híbrido']],p.modo)}</div>
    ${p.tipo==='rg'?`<div><label class="fl">Quem participa</label>${sel('pd_pub',[['associados','Somente associados'],['todos','Associados, parceiros e indicados']],p.publico)}</div>`:'<div></div>'}
    <div><label class="fl">Local</label><input class="inp" id="pd_l" value="${esc(p.local||'')}"></div>
    <div><label class="fl">Cidade</label><input class="inp" id="pd_c" value="${esc(p.cidade||'')}"></div>
    <div class="full"><label class="fl">Link fixo da reunião <span class="muted">(Meet, Teams, Zoom… vale para todas as datas deste padrão; vazio = sem link)</span></label><input class="inp" id="pd_lk" type="url" placeholder="https://meet.google.com/…" value="${esc(p.link||'')}"></div>
    ${p.tipo==='hh'||(p.tipo==='rg'&&!unica)?`<div class="full"><label class="fl">Alternar entre cidades <span class="muted">(separadas por vírgula; vazio = sempre a mesma)</span></label><input class="inp" id="pd_cs" value="${esc((p.cidades||[]).join(', '))}"></div>`:''}
    ${porMes?`<div class="full"><label class="fl">Meses com outro formato <span class="muted">(ex.: presencial ou híbrido)</span></label><div class="pdmeses">${chk('pd_ma',p.mesesAlt)}</div></div>
    <div><label class="fl">Formato nesses meses</label>${sel('pd_ma',[['híbrido','híbrido'],['presencial','presencial'],['virtual','virtual']],p.modoAlt||'híbrido')}</div><div></div>
    <div><label class="fl">Local nesses meses</label><input class="inp" id="pd_la" value="${esc(p.localAlt||'')}"></div><div><label class="fl">Cidade nesses meses</label><input class="inp" id="pd_ca" value="${esc(p.cidadeAlt||'')}"></div>`:''}
    ${p.tipo==='rg'?`<div class="full"><label class="fl">Pauta <span class="muted">(cada item ganha um campo de registro em cada data; o tempo é opcional)</span></label>
      <div id="pd_itens">${(pautaLista(p).length?pautaLista(p):[{t:'',m:''}]).map(x=>pdLinha(x.t,x.m)).join('')}</div>
      <div class="row wrap" style="gap:10px"><button class="btn sm" onclick="document.getElementById('pd_itens').insertAdjacentHTML('beforeend',pdLinha('',''));document.querySelector('#pd_itens .pd_row:last-child .pd_pi').focus()">+ Item</button><span id="pd_tot" class="small">${resumoTempo(pautaLista(p).reduce((n,x)=>n+(+x.m||0),0),p.dias>1?'':p.horario)}</span></div></div>`
     : p.tipo==='hh'?`<div class="full"><label class="fl">Pauta livre</label><input class="inp" id="pd_pl" value="${esc(p.pautaLivre||'')}"></div>`
     : p.tipo==='vi'?`<div class="full note small">A pauta do encontro mensal é a pauta padrão A–E (Configuração › Pauta padrão), com rodízio automático dos associados.</div>`:''}
    </div>
    <div class="pdprev" id="pd_prev">${previaPadrao(prev)}</div>`,
    `${!novo&&p.tipo==='rg'?`<button class="btn" style="margin-right:auto;color:var(--red)" onclick="excluirPadrao('${p.id}')">Excluir</button>`:''}<button class="btn" onclick="gerenciarPadroes()">Voltar</button><button class="btn" onclick="salvarPadrao(false)">Salvar</button><button class="btn pri" onclick="salvarPadrao(true)">${novo?(unica?'Criar o evento':'Criar e gerar as datas'):unica?'Salvar e aplicar à agenda':'Salvar e aplicar às datas'}</button>`,'wide');
}
const tagData = d => `<span class="tag t-gray" style="margin:0 6px 4px 0">${DSEM_C[new Date(d+'T12:00:00').getDay()].slice(0,3)} ${dtc(d)}</span>`;
function agendaHojePadrao(){ if(!PD.id) return ''; const a=S.encontros.filter(e=>e.padrao===PD.id&&e.data>=HOJE_ISO).map(e=>e.data).sort(), n=datasDoPadrao(PD);
  if(a.join()===n.join()) return '';
  return `<div class="tiny muted" style="margin:12px 0 4px">Na agenda hoje</div>${a.slice(0,6).map(tagData).join('')||'<span class="small muted">nenhuma data</span>'}${a.length>6?` <span class="tiny muted">e mais ${a.length-6}</span>`:''}<div class="tiny" style="margin-top:6px;color:var(--brass)">A agenda só muda ao clicar em <b>Salvar e aplicar às datas</b>.</div>`; }
const previaPadrao = l => `<div class="tiny muted" style="margin:12px 0 4px">${PD.freq==='unica'?'Data do evento':'Próximas datas pelo padrão'}</div>${l.length?l.map(d=>`<span class="tag t-gray" style="margin:0 6px 4px 0">${DSEM_C[new Date(d+'T12:00:00').getDay()].slice(0,3)} ${dtc(d)}</span>`).join('')+(datasDoPadrao(PD).length>6?` <span class="tiny muted">e mais ${datasDoPadrao(PD).length-6} até ${dtc(datasDoPadrao(PD).pop())}</span>`:''):`<span class="small muted">${PD.freq==='unica'?'Escolha uma data futura':'Nenhuma data: confira '+(PD.fim||PD.inicio?'meses, semana e as datas de início e limite':'meses e semana')}.</span>`}${agendaHojePadrao()}`;
function desenharPrevia(){ const el=document.getElementById('pd_prev'); if(el) el.innerHTML=previaPadrao(datasDoPadrao(PD).slice(0,6)); }
function salvarPadrao(aplicar){
  lerPadrao(); const p=PD; if(p.freq==='quinzenal' && !p.inicio) p.inicio=HOJE_ISO;
  if(p.inicio && p.fim && p.fim<p.inicio) return toast('A data limite é anterior ao início do padrão.');
  if(!p.nome) return toast('Dê um nome ao evento.');
  if(p.freq==='meses' && !p.meses.length) return toast('Escolha pelo menos um mês.');
  if(p.freq==='unica' && !p.data) return toast('Escolha a data do evento.');
  if(p.freq==='unica' && p.data<HOJE_ISO) return toast('Escolha uma data futura.');
  if(p.link && !linkOk(p.link)) return toast('O link precisa começar com https://');
  normalizaPadroes();
  if(!p.id){ p.id=uid('p'); S.padroes.push(p); } else S.padroes[S.padroes.findIndex(x=>x.id===p.id)]=p;
  // o link fixo vale já para as datas marcadas, mesmo sem "Aplicar"
  S.encontros.filter(e=>e.padrao===p.id && (e.dataFim||e.data)>=HOJE_ISO && !e.linkProprio && (e.link||'')!==(p.link||'')).forEach(e=>{ if(p.link) e.link=p.link; else delete e.link; });
  let r=null; if(aplicar) r=aplicarPadrao(p.id);
  save(); render(); gerenciarPadroes(); if(r&&r.avisos.length) return mostrarAvisosTroca(r.avisos);
  toast(`<div>✓</div><div><b>${esc(p.nome)}</b> salvo.${r?'<br>'+resumoAplicar(r)+'.':' As datas da agenda não mudaram; use "Aplicar" quando quiser.'}</div>`,6000);
}
function excluirPadrao(pid){
  const p=padrao(pid); const fut=S.encontros.filter(e=>e.padrao===pid&&e.data>=HOJE_ISO); const livres=fut.filter(e=>!temRespostas(e));
  if(!confirm(`Excluir o ${p.freq==='unica'?'evento único':'evento regular'} "${p.nome}"?\n\n${livres.length} data(s) futura(s) sem respostas saem da agenda.${fut.length-livres.length?` ${fut.length-livres.length} com confirmações ou registros ficam.`:''} As passadas ficam no histórico.`)) return;
  livres.forEach(e=>S.encontros.splice(S.encontros.indexOf(e),1));
  S.padroes=S.padroes.filter(x=>x.id!==pid); save(); render(); gerenciarPadroes(); toast(`"${esc(p.nome)}" excluído.`);
}
/* encontro de um evento regular: pauta com registro por item + confirmações */
function abrirRegular(e){
  const aba = ['pauta','conf'].includes(V.encAba)?V.encAba:'pauta'; const fut=(e.dataFim||e.data)>=HOJE_ISO; const ed=ehAssociado()||nivel()==='admin';
  const itens=e.pautaItens||[];
  let corpo = cabEnc(e) + `<div class="tabs">${[['pauta','Pauta e registros'],...(fut?[['conf','Confirmações ('+statusRsvp(e).vou.length+'/'+statusRsvp(e).cv.length+')']]:[])].map(([k,t])=>`<button class="${aba===k?'on':''}" onclick="abrirEnc('${e.id}','${k}')">${t}</button>`).join('')}</div>`;
  if(aba==='conf') corpo += blocoRsvp(e);
  else corpo += (itens.length? itens.map((t,i)=>`<div class="pitem"><span class="cod">${i+1}</span><div><div>${esc(t)}</div>${tempoItem(e.horario,(e.pautaMin||[]).slice(0,i).reduce((n,x)=>n+(+x||0),0),(e.pautaMin||[])[i])}</div><div style="width:240px">${ed?`<input class="inp" style="padding:5px 8px;font-size:12px" placeholder="Registro / ata" value="${esc((e.notas||{})[i]||'')}" onchange="notaRegular('${e.id}',${i},this.value)">`:`<span class="small">${esc((e.notas||{})[i]||'')}</span>`}</div></div>`).join('')
      : `<div class="empty">Sem itens de pauta. ${nivel()==='admin'&&e.padrao?`<a href="#" onclick="editarPadrao('${e.padrao}');return false">Definir a pauta padrão</a>`:''}</div>`)
    + (()=>{ const tot=(e.pautaMin||[]).reduce((n,x)=>n+(+x||0),0); return tot?`<div class="small" style="margin-top:10px">${resumoTempo(tot,e.dataFim?'':e.horario)}</div>`:''; })()
    + `<label class="fl" style="margin-top:12px">Outros registros</label><textarea class="inp" rows="3" ${ed?'':'readonly'} onchange="notaRegular('${e.id}','obs',this.value)">${esc((e.notas||{}).obs||'')}</textarea>`;
  modal(esc(e.titulo), corpo, `${nivel()==='admin'&&e.padrao?`<button class="btn" style="margin-right:auto" onclick="editarPadrao('${e.padrao}')">⚙ Padrão</button>`:''}<button class="btn" onclick="fecharModal()">Fechar</button>`,'wide');
}
function notaRegular(eid, k, v){ const e=S.encontros.find(x=>x.id===eid); (e.notas=e.notas||{})[k]=v; save(); }
function cardPadroesConfig(){
  return `<div class="card pad"><div class="row" style="margin-bottom:8px"><div class="h2 grow">Padrão dos encontros</div><button class="btn sm" onclick="gerenciarPadroes()">⚙ Editar padrões e eventos regulares</button></div>
    ${padroesAtivos().map(p=>`<div class="small" style="padding:6px 0;border-top:1px dashed var(--line)"><b>${esc(p.nome)}</b> · ${descPadrao(p)}</div>`).join('')}</div>`;
}
