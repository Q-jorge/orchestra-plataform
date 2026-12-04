
/* =====================================================================
   B — AGENDA: visualizações Dia / Semana / Mês / Ano
   V.agModo = 'dia'|'semana'|'mes'|'ano' · V.agRef = data ISO de referência
   ===================================================================== */
const DSEM = ['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
const H_INI = 7, H_FIM = 22, H_PX = 40;
function horasEnc(e){
  if(e.tipo==='vi'||e.tipo==='rg'||(e.tipo==='hh'&&e.horario)){ const m=String(e.horario||'').match(/(\d{1,2})h(\d{2})?\D+(\d{1,2})h(\d{2})?/); return m?[+m[1]+(+m[2]||0)/60,+m[3]+(+m[4]||0)/60]:[9,12]; }
  if(e.tipo==='hh') return [19,22];
  if(e.tipo==='pr'){ const m=String(e.local||'').match(/(\d{1,2}):(\d{2})/); if(!m) return null; const h=+m[1]+(+m[2])/60; return [h,h+1]; }
  return null;   // dia inteiro (planejamento, eventos)
}
function diasDe(e){ const l=[]; let d=e.data; while(d<=(e.dataFim||e.data)){ l.push(d); d=addDias(d,1); } return l; }
function itensDoDia(encs, d){ return encs.filter(e=>diasDe(e).includes(d)); }
const segundaDe = s => { const d=new Date(s+'T12:00:00'); return addDias(s, -((d.getDay()+6)%7)); };
const fmtH = h => `${Math.floor(h)}h${h%1?String(Math.round(h%1*60)).padStart(2,'0'):''}`;
function navAgenda(dir){
  const m=V.agModo, r=V.agRef;
  if(dir===0) V.agRef=HOJE_ISO;
  else if(m==='dia') V.agRef=addDias(r,dir);
  else if(m==='semana') V.agRef=addDias(r,7*dir);
  else { const d=new Date(r+'T12:00:00'); if(m==='mes'){ d.setDate(1); d.setMonth(d.getMonth()+dir); } else d.setFullYear(d.getFullYear()+dir); V.agRef=iso(d); }
  render();
}
function irDia(d){ V.agModo='dia'; V.agRef=d; render(); }
function tituloAgenda(){
  const r=V.agRef, d=new Date(r+'T12:00:00');
  if(V.agModo==='ano') return `Calendário ${d.getFullYear()}`;
  if(V.agModo==='mes') return `${MESES[d.getMonth()][0].toUpperCase()+MESES[d.getMonth()].slice(1)} de ${d.getFullYear()}`;
  if(V.agModo==='semana'){ const a=segundaDe(r), b=addDias(a,6); return `${+a.slice(8,10)} ${a.slice(5,7)!==b.slice(5,7)?MES3[+a.slice(5,7)-1]+' ':''}a ${+b.slice(8,10)} de ${MES3[+b.slice(5,7)-1]} de ${b.slice(0,4)}`; }
  return `${DSEM[(d.getDay()+6)%7][0].toUpperCase()+DSEM[(d.getDay()+6)%7].slice(1)}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}
function barraAgenda(){
  return `<div class="agbar">
    <div class="segctl">${[['dia','Dia'],['semana','Semana'],['mes','Mês'],['ano','Ano']].map(([k,t])=>`<button class="${V.agModo===k?'on':''}" onclick="V.agModo='${k}';render()">${t}</button>`).join('')}</div>
    <div class="row" style="gap:4px"><button class="btn sm" onclick="navAgenda(-1)" aria-label="Anterior">‹</button><button class="btn sm" onclick="navAgenda(0)">Hoje</button><button class="btn sm" onclick="navAgenda(1)" aria-label="Próximo">›</button></div>
    <div class="h2 grow agtit">${tituloAgenda()}</div>
    <button class="btn sm" onclick="abrirAgendaPessoal()" title="Sincronizar com o Google, Outlook ou Apple, ou baixar o arquivo">Levar para minha agenda</button>
    ${nivel()==='admin'?`<button class="btn sm" onclick="gerenciarPadroes()" title="Padrões e eventos regulares">⚙ Padrões</button><button class="btn sm" onclick="novoEnc()">${ICON.plus} Encontro</button>`:''}</div>`;
}
function chipEnc(e, curto){ const h=horasEnc(e);
  return `<div class="agchip ${e.secundario?'sec':clsEnc(e)}" onclick="event.stopPropagation();abrirEnc('${e.id}')" title="${esc(e.titulo)}">${h&&!curto?`<b>${fmtH(h[0])}</b> `:''}${esc(e.titulo)}</div>`; }
function vistaMes(encs){
  const r=new Date(V.agRef+'T12:00:00'); const y=r.getFullYear(), mo=r.getMonth();
  const pri=iso(new Date(y,mo,1)); let d=segundaDe(pri); const ult=iso(new Date(y,mo+1,0));
  let cells='';
  while(d<=ult || (new Date(d+'T12:00:00').getDay()+6)%7!==0){
    const its=itensDoDia(encs,d).sort((a,b)=>(a.secundario-b.secundario)||((horasEnc(a)||[0])[0]-(horasEnc(b)||[0])[0])); const fora=+d.slice(5,7)!==mo+1;
    cells += `<div class="mcell ${fora?'fora':''} ${d===HOJE_ISO?'hoje':''} ${d<HOJE_ISO?'past':''}" onclick="irDia('${d}')"><div class="mnum">${+d.slice(8,10)}</div>
      ${its.slice(0,3).map(e=>chipEnc(e)).join('')}${its.length>3?`<div class="mais">+${its.length-3} mais</div>`:''}</div>`;
    d=addDias(d,1);
  }
  return `<div class="card mgrid"><div class="mhead">${DSEM.map(s=>`<div>${s.slice(0,3)}</div>`).join('')}</div><div class="mbody">${cells}</div></div>`;
}
function gradeHoras(encs, dias){
  const agoraH = new Date().getHours()+new Date().getMinutes()/60;
  const allday = dias.map(d=>{ const l=itensDoDia(encs,d).filter(e=>!horasEnc(e)); return `<div class="adcell">${l.map(e=>chipEnc(e,true)).join('')}</div>`; }).join('');
  const cols = dias.map(d=>{
    const l=itensDoDia(encs,d).map(e=>({e,h:horasEnc(e)})).filter(x=>x.h).sort((a,b)=>a.h[0]-b.h[0]);
    const lanes=[]; l.forEach(x=>{ let i=lanes.findIndex(end=>end<=x.h[0]); if(i<0){ i=lanes.length; lanes.push(0);} lanes[i]=x.h[1]; x.lane=i; });
    const n=Math.max(1,lanes.length);
    const blocos=l.map(({e,h,lane})=>{ const a=Math.max(h[0],H_INI), b=Math.min(h[1],H_FIM);
      return `<div class="tblk ${e.secundario?'sec':clsEnc(e)}" style="top:${(a-H_INI)*H_PX}px;height:${Math.max(22,(b-a)*H_PX-3)}px;left:calc(${lane/n*100}% + 2px);width:calc(${100/n}% - 4px)" onclick="abrirEnc('${e.id}')" title="${esc(e.titulo)}"><b>${fmtH(h[0])}–${fmtH(h[1])}</b><span>${esc(e.titulo)}</span></div>`; }).join('');
    const now = d===HOJE_ISO && agoraH>=H_INI && agoraH<=H_FIM ? `<div class="nowline" style="top:${(agoraH-H_INI)*H_PX}px"></div>` : '';
    return `<div class="tcol ${d===HOJE_ISO?'hoje':''}">${blocos}${now}</div>`; }).join('');
  const horas=[]; for(let h=H_INI; h<H_FIM; h++) horas.push(`<div class="hlbl" style="top:${(h-H_INI)*H_PX}px">${h}h</div>`);
  const cab = dias.map(d=>{ const dd=new Date(d+'T12:00:00'); return `<div class="dhd ${d===HOJE_ISO?'hoje':''}" ${dias.length>1?`onclick="irDia('${d}')"`:''}><span>${DSEM[(dd.getDay()+6)%7].slice(0,3)}</span><b>${dd.getDate()}</b></div>`; }).join('');
  return `<div class="card tgrid" style="--nd:${dias.length}">
    <div class="trow thead"><div class="gut"></div>${cab}</div>
    <div class="trow tallday"><div class="gut tiny muted">dia todo</div>${allday}</div>
    <div class="tscroll"><div class="trow tbody" style="height:${(H_FIM-H_INI)*H_PX}px"><div class="gut">${horas.join('')}</div>${cols}</div></div></div>`;
}
function vistaSemana(encs){ const a=segundaDe(V.agRef); return gradeHoras(encs,[0,1,2,3,4,5,6].map(i=>addDias(a,i))); }
function vistaDia(encs){
  const d=V.agRef; const l=itensDoDia(encs,d);
  return gradeHoras(encs,[d]) + `<div class="card" style="margin-top:14px"><div class="halfhead"><div class="h2">Neste dia</div><span class="tiny muted">${l.length} item${l.length===1?'':'s'}</span></div>
    ${l.length? l.map(e=>{ const h=horasEnc(e); return `<div class="evrow ${e.secundario?'secrow':''}" onclick="abrirEnc('${e.id}')"><div class="datebox ${e.secundario?'ev-pr':clsEnc(e)}" style="width:58px"><b style="font-size:13px">${h?fmtH(h[0]):'dia'}</b><span>${h?'até '+fmtH(h[1]):'todo'}</span></div>
      <div class="grow"><div style="font-weight:700;font-size:13.3px">${esc(e.titulo)}</div><div class="small muted">${e.tipo==='pr'?'Compromisso de prospecção':esc([e.local,e.cidade].filter(Boolean).join(' · '))}</div></div><span class="tag ${TIPO_ENC[e.tipo].tag}">${TIPO_ENC[e.tipo].curto}</span></div>`; }).join('') : '<div class="empty">Nada agendado.</div>'}</div>`;
}
