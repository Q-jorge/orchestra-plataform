/* =====================================================================
   KIT INDICADORES + BI — instrumento único para todos os apps do grupo
   Fonte única: ~/Aplicativos Claude/kit-indicadores-bi/indbi.js
   Para levar uma melhoria a todos os apps: edite ESTE arquivo e rode
   python3 distribuir.py   (copia para cada app da lista; depois publique os apps)

   O que entrega
   - IndBI.indicadores(opts) → HTML da aba Indicadores (modelo Gestiona):
       cartões com o valor de hoje · bloco do selecionado com o valor de CADA DIA
       (gráfico de LINHA) · "Mês a mês": um gráfico de BARRAS de 12 meses por
       indicador, todos visíveis, o selecionado em destaque.
       Guarda o valor de cada dia e o fechamento de cada mês; o de hoje é sempre
       recalculado.
   - IndBI.bi(opts) → HTML da aba BI: conjuntos de dados em tabela no padrão
       planilha (ordenar, filtrar, ocultar colunas) + exportar para Excel
       (uma aba por conjunto; sem internet, CSV do conjunto aberto).
   - IndBI.historicoMensal(opts) → linhas "indicador × mês" para usar no BI.

   Cores: usa os tokens do padrão de layout (--teal, --gold, --line, --card…)
   com valores de reserva, então funciona nas roupas Dia, Noite e Planilha.
   ===================================================================== */
(function(){
  const VERSAO = '1.0.0';
  const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hojeISO = () => { const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
  const dt = iso => new Date(iso+'T12:00:00');
  const iso = d => { d=new Date(d); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
  const addDias = (s,n) => { const d=dt(s); d.setDate(d.getDate()+n); return iso(d); };
  const addMeses = (s,n) => { const d=dt(s); d.setMonth(d.getMonth()+n); return iso(d); };
  const fimMes = m => addDias(addMeses(m+'-01',1),-1);
  const fmtD = s => s ? `${s.slice(8,10)}/${s.slice(5,7)}/${s.slice(0,4)}` : '';
  const fmtR = v => 'R$ ' + Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
  const fmtV = (v,un) => v==null || v==='' || isNaN(v) ? '—' : (un==='%' ? v+'%' : un==='dias' ? v+' dia'+(Number(v)===1?'':'s') : un==='R$' ? fmtR(v) : (un ? v+' '+un : String(v)));
  const mesCurto = m => MESES[Number(m.slice(5))-1].slice(0,3);
  const num = v => { if(v==null || v==='') return NaN; if(typeof v==='number') return v; return parseFloat(String(v).replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')); };

  /* ---------- armazenamento (padrão: localStorage do navegador) ---------- */
  const lsStore = app => ({ ler:k => { try{ return JSON.parse(localStorage.getItem(`indbi:${app}:${k}`)||'null'); }catch(e){ return null; } },
                            gravar:(k,v) => { try{ localStorage.setItem(`indbi:${app}:${k}`, JSON.stringify(v)); }catch(e){} } });
  const store = o => o.armazenamento || lsStore(o.app||'app');

  /* ---------- estado de tela e re-render ---------- */
  const EST = {sel:{}, set:{}, tb:{}}; const REG = {};
  const rerender = id => { const o = REG[id]; if(o && o.aoMudar) o.aoMudar(); };

  /* ---------- estilos (injetados uma vez) ---------- */
  function estilos(){ if(document.getElementById('indbi-css')) return; const st=document.createElement('style'); st.id='indbi-css'; st.textContent = `
  .ibi-cab{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}.ibi-cab h1{font-size:22px;margin:0;color:var(--on-ground,#0B1B2B)}.ibi-cab .ibi-sub{color:var(--on-ground-2,#6B7883);font-size:13.5px}.ibi-cab .ibi-esp{flex:1}
  .ibi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:14px}
  .ibi-card{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;background:var(--card,#fff);border:1px solid var(--line,#D9DEE1);border-top:4px solid var(--teal,#469AA3);border-radius:var(--r,10px);padding:12px 14px;cursor:pointer;font:inherit;color:var(--ink,#0B1B2B)}
  .ibi-card:hover{border-color:var(--teal,#469AA3)}.ibi-card.on{box-shadow:0 0 0 2px var(--teal,#469AA3)}
  .ibi-card .ibi-nm{font-family:var(--f-disp,inherit);font-weight:600;font-size:13px;color:var(--ink2,#3C4A57);min-height:34px}
  .ibi-card b{font-family:var(--f-disp,inherit);font-size:28px;line-height:1.1}.ibi-card .ibi-vs{font-size:12px;color:var(--muted,#6B7883)}.ibi-card .ibi-vs.bom{color:var(--green,#2F8A57)}.ibi-card .ibi-vs.ruim{color:var(--red,#C2463F)}.ibi-card small{font-size:11px;color:var(--muted,#6B7883)}
  .ibi-box{background:var(--card,#fff);border:1px solid var(--line,#D9DEE1);border-radius:var(--r,10px);padding:14px 16px;margin-bottom:14px}
  .ibi-box h2{font-family:var(--f-disp,inherit);font-size:18px;margin:0}.ibi-tit{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px}.ibi-tit .ibi-sub{color:var(--muted,#6B7883);font-size:13px}
  .ibi-res{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--muted,#6B7883);margin-bottom:4px}.ibi-res b{color:var(--ink,#0B1B2B)}
  .ibi-nota{font-size:12.5px;color:var(--muted,#6B7883);margin:6px 0 0}
  .ibi-linha{width:100%;height:auto;display:block;margin:4px 0}
  .ibi-linha .g{stroke:var(--line,#D9DEE1);stroke-width:1}.ibi-linha .y,.ibi-linha .x{fill:var(--muted,#6B7883);font-size:11px;font-family:var(--f-ui,inherit)}
  .ibi-linha .a{fill:var(--teal-l,#E3F0F1);opacity:.7}.ibi-linha .l{fill:none;stroke:var(--teal,#469AA3);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
  .ibi-linha .p{fill:var(--card,#fff);stroke:var(--teal,#469AA3);stroke-width:2}.ibi-linha .p.hoje{fill:var(--gold,#D1AB47);stroke:var(--gold,#D1AB47)}.ibi-linha .v{fill:var(--ink,#0B1B2B);font-size:13px;font-weight:700;font-family:var(--f-disp,inherit)}
  .ibi-bt{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 10px}.ibi-bt h2{font-family:var(--f-disp,inherit);font-size:16px;margin:0;color:var(--on-ground,#0B1B2B)}.ibi-bt .ibi-sub{color:var(--on-ground-2,#6B7883);font-size:13px}
  .ibi-mes-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
  .ibi-mes{display:block;text-align:left;font:inherit;color:var(--ink,#0B1B2B);background:var(--card,#fff);border:1px solid var(--line,#D9DEE1);border-radius:var(--r,10px);padding:10px 12px;cursor:pointer;opacity:.82}
  .ibi-mes:hover{opacity:1;border-color:var(--teal,#469AA3)}.ibi-mes.on{opacity:1;border:2px solid var(--teal,#469AA3);box-shadow:0 0 0 3px var(--teal-l,#E3F0F1)}
  .ibi-mes .mt{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:6px}.ibi-mes .mt b{font-family:var(--f-disp,inherit);font-size:13px}
  .ibi-tag{font-size:11px;padding:1px 8px;border-radius:999px;background:var(--teal-l,#E3F0F1);color:var(--teal-d,#2E7880)}
  .ibi-mes .mg{display:flex;gap:4px;align-items:flex-end}.ibi-mes .mm{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px}
  .ibi-mes .mm small{font-size:10px;color:var(--ink2,#3C4A57);height:12px;white-space:nowrap}.ibi-mes .mm .bar{height:70px;width:100%;display:flex;align-items:flex-end;background:var(--sunken,#F5F7F8);border-radius:3px}
  .ibi-mes .mm .bar i{display:block;width:100%;background:var(--line2,#C3CCD1);border-radius:3px}.ibi-mes.on .mm .bar i{background:var(--teal,#469AA3)}.ibi-mes .mm.atual .bar i{background:var(--gold,#D1AB47)}
  .ibi-mes .mm span{font-size:10px;color:var(--muted,#6B7883)}.ibi-mes .mr{display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted,#6B7883);margin-top:4px}
  .ibi-sets{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.ibi-sets button{border:1px solid var(--line2,#C3CCD1);background:var(--card,#fff);color:var(--ink,#0B1B2B);border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}.ibi-sets button.on{background:var(--navy,#071728);color:#fff;border-color:var(--navy,#071728)}
  .ibi-btn{border:1px solid var(--line2,#C3CCD1);background:var(--card,#fff);color:var(--ink,#0B1B2B);border-radius:8px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.ibi-btn.pri{background:var(--teal,#469AA3);border-color:var(--teal,#469AA3);color:#fff}.ibi-btn.peq{padding:3px 9px;font-size:12px}
  .ibi-barra{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;font-size:12.5px;color:var(--muted,#6B7883)}
  .ibi-wrap{overflow:auto;max-height:70vh;background:var(--card,#fff);border:1px solid var(--line,#D9DEE1);border-radius:var(--r,10px)}
  .ibi-tb{border-collapse:separate;border-spacing:0;font-size:13px;min-width:100%}
  .ibi-tb th,.ibi-tb td{padding:6px 8px;border-bottom:1px solid var(--line,#D9DEE1);white-space:nowrap;text-align:left}
  .ibi-tb thead th{position:sticky;top:0;background:var(--head,#F4F7F8);z-index:2;font-weight:600;cursor:pointer}.ibi-tb thead tr.f th{top:31px;cursor:default;padding:4px 6px}
  .ibi-tb th.n,.ibi-tb td.n{text-align:right;font-variant-numeric:tabular-nums}.ibi-tb input{width:100%;min-width:60px;font:inherit;font-size:12px;padding:3px 5px;border:1px solid var(--line2,#C3CCD1);border-radius:5px;background:var(--field,#fff);color:var(--ink,#0B1B2B)}
  .ibi-tb .x{opacity:0;margin-left:4px;border:0;background:none;color:var(--muted,#6B7883);cursor:pointer}.ibi-tb th:hover .x{opacity:1}
  .ibi-tb tfoot td{position:sticky;bottom:0;background:var(--head,#F4F7F8);font-weight:600}
  .ibi-vm{position:relative}.ibi-vm summary{list-style:none;cursor:pointer;font-size:12px;border:1px solid var(--line2,#C3CCD1);border-radius:5px;padding:3px 6px;background:var(--field,#fff)}.ibi-vm summary::-webkit-details-marker{display:none}
  .ibi-vm[open] .ibi-vl{position:absolute;z-index:20;top:100%;left:0;background:var(--card,#fff);border:1px solid var(--line2,#C3CCD1);border-radius:8px;padding:6px;box-shadow:0 6px 20px rgba(0,0,0,.15);max-height:260px;overflow:auto;min-width:180px;font-weight:400}
  .ibi-vl label{display:flex;gap:6px;align-items:center;font-size:12.5px;padding:2px 4px;white-space:nowrap}.ibi-vl label em{margin-left:auto;font-style:normal;color:var(--muted,#6B7883)}
  `; document.head.appendChild(st); }

  /* =====================================================================
     INDICADORES
     ===================================================================== */
  function historico(o){ // {d:{data:{id:v}}, m:{mes:{v:{id:v}, fech}}}
    const S = store(o), k = 'hist:'+o.escopo, H = S.ler(k) || {d:{}, m:{}}, hj = o.hoje || hojeISO(), mesAt = hj.slice(0,7), nd = o.dias||30, nm = o.meses||12; let mudou=false;
    for(let i=nd-1;i>=1;i--){ const d=addDias(hj,-i); if(!H.d[d]){ H.d[d]=o.calcular(d)||{}; mudou=true; } }
    H.d[hj] = o.calcular(hj)||{};
    let m = mesAt; for(let i=0;i<nm;i++){ if(m<mesAt && !H.m[m]){ H.m[m]={v:o.calcular(fimMes(m))||{}, fech:fimMes(m)}; mudou=true; } m = addMeses(m+'-01',-1).slice(0,7); }
    H.m[mesAt] = {v:H.d[hj], hoje:true};
    S.gravar(k, H); return {H, hj, mesAt}; }
  function meses(n, mesAt){ const out=[]; let m=mesAt; for(let i=0;i<n;i++){ out.unshift(m); m=addMeses(m+'-01',-1).slice(0,7); } return out; }

  function linha(vals, ind){
    const W=900, H=200, l=44, r=22, t=30, b=28, n=vals.length, nums=vals.map(x=>Number(x.v)).filter(x=>!isNaN(x)), mx=Math.max(1,...nums), mn=Math.min(0,...nums);
    const X = i => l + (n>1 ? i*(W-l-r)/(n-1) : 0), Y = v => t + (H-t-b)*(1-(v-mn)/((mx-mn)||1));
    const pts = vals.map((x,i)=>x.v==null||isNaN(x.v)?null:[X(i), Y(Number(x.v))]).filter(Boolean);
    const grade = [...new Set([0,.25,.5,.75,1].map(f=>Math.round(mn+f*(mx-mn))))].map(v=>`<line class="g" x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="y" x="${l-6}" y="${Y(v)+4}" text-anchor="end">${v}${ind.un==='%'?'%':''}</text>`).join('');
    const area = pts.length ? `<path class="a" d="M${pts[0][0]},${Y(Math.max(mn,0))} L${pts.map(p=>p.join(',')).join(' L')} L${pts[pts.length-1][0]},${Y(Math.max(mn,0))} Z"/>` : '';
    const poli = pts.length ? `<polyline class="l" points="${pts.map(p=>p.join(',')).join(' ')}"/>` : '';
    const pontos = vals.map((x,i)=> x.v==null||isNaN(x.v) ? '' : `<circle class="p ${i===n-1?'hoje':''}" cx="${X(i)}" cy="${Y(Number(x.v))}" r="${i===n-1?5.5:3.2}"><title>${fmtD(x.d)}: ${fmtV(x.v, ind.un)}</title></circle>`).join('');
    const eixo = vals.map((x,i)=> i%5===0 || i===n-1 ? `<text class="x" x="${X(i)}" y="${H-8}" text-anchor="middle">${x.d.slice(8)}/${x.d.slice(5,7)}</text>` : '').join('');
    const u = vals[n-1], rot = u && u.v!=null && !isNaN(u.v) ? `<text class="v" x="${X(n-1)}" y="${Y(Number(u.v))-11}" text-anchor="end">${esc(fmtV(u.v, ind.un))}</text>` : '';
    return `<svg class="ibi-linha" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ind.n)}: valor de cada dia">${grade}${area}${poli}${pontos}${eixo}${rot}</svg>`; }

  function indicadores(o){
    estilos(); REG['ind:'+o.escopo] = o;
    const L = o.lista||[], {H, hj, mesAt} = historico(o), nm = o.meses||12, nd = o.dias||30, ms = meses(nm, mesAt), ant = ms[ms.length-2];
    const sel = L.find(i=>i.id===EST.sel[o.escopo]) || L[0]; if(sel) EST.sel[o.escopo] = sel.id;
    const val = (m,id) => ((H.m[m]||{}).v||{})[id];
    const card = i => { const v=val(mesAt,i.id), a=val(ant,i.id), dif = v!=null && a!=null && v!==a ? (v>a?'▲':'▼')+' '+Math.round(Math.abs(v-a)*10)/10+(i.un==='%'?' p.p.':'') : '=';
      const melhor = v!=null && a!=null && v!==a ? ((v<a)===!!i.menor) : null;
      return `<button class="ibi-card ${sel&&sel.id===i.id?'on':''}" data-ibi-sel="${esc(o.escopo)}|${esc(i.id)}"><span class="ibi-nm">${esc(i.n)}</span><b>${esc(fmtV(v,i.un))}</b><span class="ibi-vs ${melhor===true?'bom':melhor===false?'ruim':''}">${dif} vs ${mesCurto(ant)}</span><small>${i.menor?'quanto menor, melhor':i.maior?'quanto maior, melhor':'acompanhamento'}</small></button>`; };
    let det = ''; if(sel){ const dias=[]; for(let i=nd-1;i>=0;i--) dias.push(addDias(hj,-i)); const vals = dias.map(d=>({d, v:(H.d[d]||{})[sel.id]})), ns = vals.map(x=>Number(x.v)).filter(x=>!isNaN(x));
      const med = ns.length ? Math.round(10*ns.reduce((a,x)=>a+x,0)/ns.length)/10 : null;
      det = `<div class="ibi-box"><div class="ibi-tit"><h2>${esc(sel.n)}</h2><span class="ibi-sub">${esc(sel.d||'')}</span></div>
        <div class="ibi-res"><span>Hoje: <b>${esc(fmtV(vals[vals.length-1].v, sel.un))}</b></span><span>Máximo no período: <b>${esc(fmtV(ns.length?Math.max(...ns):null, sel.un))}</b></span><span>Mínimo: <b>${esc(fmtV(ns.length?Math.min(...ns):null, sel.un))}</b></span><span>Média: <b>${esc(fmtV(med, sel.un))}</b></span></div>
        ${linha(vals, sel)}<p class="ibi-nota">Valor de cada dia nos últimos ${nd} dias (passe o mouse sobre um ponto). Os dias passados ficam guardados; o de hoje é recalculado a cada abertura.</p></div>`; }
    const mensal = i => { const vals = ms.map(m=>({m, v:val(m,i.id)})), mx = Math.max(1,...vals.map(x=>Number(x.v)||0));
      return `<button class="ibi-mes ${sel&&sel.id===i.id?'on':''}" data-ibi-sel="${esc(o.escopo)}|${esc(i.id)}"><div class="mt"><b>${esc(i.n)}</b>${sel&&sel.id===i.id?'<span class="ibi-tag">selecionado</span>':''}</div>
        <div class="mg">${vals.map(x=>`<div class="mm ${x.m===mesAt?'atual':''}" title="${MESES[Number(x.m.slice(5))-1]} de ${x.m.slice(0,4)}: ${esc(fmtV(x.v,i.un))}${x.m===mesAt?' (hoje)':''}"><small>${x.v==null?'':esc(fmtV(x.v,i.un==='dias'?'':i.un))}</small><div class="bar"><i style="height:${x.v==null?0:Math.max(3,Math.round((Number(x.v)||0)/mx*100))}%"></i></div><span>${MESES[Number(x.m.slice(5))-1].slice(0,1).toUpperCase()}</span></div>`).join('')}</div>
        <div class="mr"><span>${mesCurto(ms[0])}/${ms[0].slice(2,4)}</span><span>${i.un==='dias'?'em dias':i.un==='%'?'em %':i.un||''}</span><span>${mesCurto(mesAt)}/${mesAt.slice(2,4)} · hoje</span></div></button>`; };
    return `<div class="ibi-cab"><h1>${esc(o.titulo||'Indicadores')}</h1><span class="ibi-sub">${esc(o.sub||'')} · valores de hoje (${fmtD(hj)}) · clique em um indicador para ver os valores de cada dia</span></div>
      <div class="ibi-grid">${L.map(card).join('')}</div>${det}
      <div class="ibi-bt"><h2>Mês a mês</h2><span class="ibi-sub">últimos ${nm} meses de cada indicador · cada mês guarda o valor do fechamento; o mês atual é o valor de hoje</span></div>
      <div class="ibi-mes-grid">${L.map(mensal).join('')}</div>`;
  }
  function historicoMensal(o){ const {H} = historico(o); const out=[];
    Object.keys(H.m).sort().forEach(m => (o.lista||[]).forEach(i => out.push({mes:m, indicador:i.n, valor:(H.m[m].v||{})[i.id], unidade:i.un||'', fechamento:H.m[m].hoje?'hoje (parcial)':fmtD(H.m[m].fech||'')})));
    return out; }

  /* =====================================================================
     BI — tabela padrão planilha + exportação
     ===================================================================== */
  const ver = (c,r) => { const v=r[c.k]; if(v==null||v==='') return '—'; if(c.tipo==='data') return fmtD(v); if(c.tipo==='moeda') return fmtR(v); return esc(v); };
  function linhasFiltradas(id, cols, rows, semK){ const st = EST.tb[id] || (EST.tb[id] = {ord:null, dir:1, f:{}, oc:[]});
    let r = rows.filter(x => Object.entries(st.f).every(([k,f]) => { if(k===semK || f==null || f==='' || (Array.isArray(f) && !f.length)) return true; const c=cols.find(c=>c.k===k); if(!c) return true; const v=x[k];
      if(Array.isArray(f)) return f.includes(String(v==null||v===''?'(vazio)':v));
      if(c.tipo==='num' || c.tipo==='moeda'){ const m=String(f).trim().match(/^(>=|<=|>|<|=)?\s*(-?[\d.,]+)$/); if(!m) return true; const a=num(v), b=num(m[2]); return m[1]==='>'?a>b:m[1]==='<'?a<b:m[1]==='>='?a>=b:m[1]==='<='?a<=b:a===b; }
      return String(c.tipo==='data'?fmtD(v):v||'').toLowerCase().includes(String(f).toLowerCase()); }));
    if(st.ord){ const c=cols.find(c=>c.k===st.ord), n = c && (c.tipo==='num'||c.tipo==='moeda'); r = r.slice().sort((a,b)=>{ const x=a[st.ord], y=b[st.ord]; return st.dir*(n ? (num(x)||0)-(num(y)||0) : String(x??'').localeCompare(String(y??''),'pt-BR')); }); }
    return r; }
  function tabela(id, cols, rows){ const st = EST.tb[id] || (EST.tb[id] = {ord:null, dir:1, f:{}, oc:[]}), vis = cols.filter(c=>!st.oc.includes(c.k)), r = linhasFiltradas(id, cols, rows);
    const fil = c => { const f = st.f[c.k];
      if(c.tipo==='fech'){ const base = linhasFiltradas(id, cols, rows, c.k), cont = {}; base.forEach(x=>{ const v=String(x[c.k]==null||x[c.k]===''?'(vazio)':x[c.k]); cont[v]=(cont[v]||0)+1; });
        const vs = Object.keys(cont).sort((a,b)=>a.localeCompare(b,'pt-BR')), sel = Array.isArray(f) ? f : [];
        return `<details class="ibi-vm"><summary>${sel.length?sel.length+' de '+vs.length:'todos'} ▾</summary><div class="ibi-vl">${vs.map(v=>`<label><input type="checkbox" data-ibi-fv="${esc(id)}|${esc(c.k)}" value="${esc(v)}" ${!sel.length||sel.includes(v)?'checked':''}>${esc(v)}<em>${cont[v]}</em></label>`).join('')||'<em>sem valores</em>'}</div></details>`; }
      return `<input data-ibi-ft="${esc(id)}|${esc(c.k)}" value="${esc(f||'')}" placeholder="${c.tipo==='num'||c.tipo==='moeda'?'>, <, =':'filtrar'}">`; };
    const totais = vis.map(c => c.tot && (c.tipo==='num'||c.tipo==='moeda') ? r.reduce((a,x)=>a+(num(x[c.k])||0),0) : null);
    return `<div class="ibi-barra"><button class="ibi-btn peq" data-ibi-limpa="${esc(id)}">limpar filtros</button>${st.oc.length?`<span>${st.oc.length} coluna(s) oculta(s) · <button class="ibi-btn peq" data-ibi-mostra="${esc(id)}">mostrar todas</button></span>`:''}<span>${r.length} de ${rows.length} linha(s)</span></div>
      <div class="ibi-wrap"><table class="ibi-tb"><thead><tr>${vis.map(c=>`<th class="${c.tipo==='num'||c.tipo==='moeda'?'n':''}" data-ibi-ord="${esc(id)}|${esc(c.k)}">${esc(c.t)}${st.ord===c.k?(st.dir>0?' ▴':' ▾'):''}<button class="x" data-ibi-oc="${esc(id)}|${esc(c.k)}" title="Ocultar coluna">✕</button></th>`).join('')}</tr>
        <tr class="f">${vis.map(c=>`<th>${fil(c)}</th>`).join('')}</tr></thead>
        <tbody>${r.map(x=>`<tr>${vis.map(c=>`<td class="${c.tipo==='num'||c.tipo==='moeda'?'n':''}">${ver(c,x)}</td>`).join('')}</tr>`).join('')}</tbody>
        ${totais.some(t=>t!=null)?`<tfoot><tr>${totais.map((t,i)=>`<td class="${t!=null?'n':''}">${t==null?(i===0?'Total':''):(vis[i].tipo==='moeda'?fmtR(t):Math.round(t*100)/100)}</td>`).join('')}</tr></tfoot>`:''}</table></div>`; }

  function bi(o){ estilos(); REG['bi:'+o.escopo] = o;
    const C = o.conjuntos||[], k = C.find(c=>c.k===EST.set[o.escopo]) ? EST.set[o.escopo] : (C[0]||{}).k, cj = C.find(c=>c.k===k);
    return `<div class="ibi-cab"><h1>${esc(o.titulo||'BI')}</h1><span class="ibi-sub">${esc(o.sub||'')} · filtre, ordene e exporte para o Excel</span><span class="ibi-esp"></span><button class="ibi-btn pri" data-ibi-exp="${esc(o.escopo)}">⬇ Exportar para Excel</button></div>
      <div class="ibi-sets">${C.map(c=>`<button class="${c.k===k?'on':''}" data-ibi-set="${esc(o.escopo)}|${esc(c.k)}">${esc(c.n)} (${c.linhas.length})</button>`).join('')}</div>
      ${cj ? (cj.linhas.length ? tabela('bi:'+o.escopo+':'+cj.k, cj.cols, cj.linhas) : '<div class="ibi-box"><p class="ibi-nota">Sem dados neste conjunto.</p></div>') : ''}
      <p class="ibi-nota">O Excel sai com uma aba para cada conjunto (${C.map(c=>esc(c.n)).join(', ')}), com os dados completos, sem os filtros da tela.</p>`; }

  async function exportar(o){
    const C = o.conjuntos||[], nome = `${o.arquivo||'BI'}-${hojeISO()}`;
    const lin = c => c.linhas.map(r => Object.fromEntries(c.cols.map(col => [col.t, r[col.k]==null?'':r[col.k]])));
    try{
      if(!window.XLSX) await new Promise((ok,erro)=>{ const sc=document.createElement('script'); sc.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload=ok; sc.onerror=erro; document.head.appendChild(sc); });
      const wb = XLSX.utils.book_new(), usados = new Set();
      C.forEach(c => { let n = c.n.replace(/[\\/?*\[\]:]/g,' ').slice(0,31); while(usados.has(n)) n = n.slice(0,28)+'_'+usados.size; usados.add(n); const L=lin(c); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(L.length?L:[{}]), n); });
      XLSX.writeFile(wb, nome+'.xlsx'); return 'xlsx';
    }catch(e){ const c = C.find(c=>c.k===EST.set[o.escopo]) || C[0]; if(!c) return null; const L=lin(c), cab=c.cols.map(x=>x.t);
      const csv = '﻿'+[cab.join(';'), ...L.map(r=>cab.map(h=>`"${String(r[h]).replace(/"/g,'""')}"`).join(';'))].join('\r\n');
      const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download=nome+'-'+c.k+'.csv'; a.click(); return 'csv'; } }

  /* ---------- eventos (delegados; cada render registra o seu aoMudar) ---------- */
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-ibi-sel],[data-ibi-set],[data-ibi-exp],[data-ibi-ord],[data-ibi-oc],[data-ibi-limpa],[data-ibi-mostra]'); if(!b) return;
    const d = b.dataset;
    if(d.ibiSel){ const [e,id]=d.ibiSel.split('|'); EST.sel[e]=id; rerender('ind:'+e); }
    else if(d.ibiSet){ const [e,k]=d.ibiSet.split('|'); EST.set[e]=k; rerender('bi:'+e); }
    else if(d.ibiExp){ const o=REG['bi:'+d.ibiExp]; if(o) exportar(o).then(t=>{ if(o.aviso) o.aviso(t==='xlsx'?'Planilha exportada.':t==='csv'?'Sem acesso à biblioteca do Excel: exportei o conjunto aberto em CSV.':'Nada para exportar.'); }); }
    else if(d.ibiOc){ ev.stopPropagation(); const [id,k]=splitId(d.ibiOc); const st=EST.tb[id]; if(st && !st.oc.includes(k)) st.oc.push(k); rerender(regDe(id)); }
    else if(d.ibiOrd){ const [id,k]=splitId(d.ibiOrd); const st=EST.tb[id]; if(!st) return; if(st.ord===k) st.dir*=-1; else { st.ord=k; st.dir=1; } rerender(regDe(id)); }
    else if(d.ibiLimpa){ const st=EST.tb[d.ibiLimpa]; if(st){ st.f={}; st.ord=null; } rerender(regDe(d.ibiLimpa)); }
    else if(d.ibiMostra){ const st=EST.tb[d.ibiMostra]; if(st) st.oc=[]; rerender(regDe(d.ibiMostra)); } });
  document.addEventListener('change', ev => { const t=ev.target, d=t.dataset;
    if(d.ibiFv){ const [id,k]=splitId(d.ibiFv), box=t.closest('.ibi-vl'), todos=[...box.querySelectorAll('input')], marc=todos.filter(x=>x.checked).map(x=>x.value); EST.tb[id].f[k] = marc.length===todos.length ? [] : marc; abertoFv=id+'|'+k; rerender(regDe(id)); }
    else if(d.ibiFt){ const [id,k]=splitId(d.ibiFt); EST.tb[id].f[k]=t.value; rerender(regDe(id)); } });
  let abertoFv = null; // reabre o menu de valores depois de redesenhar
  new MutationObserver(() => { if(!abertoFv) return; const el=[...document.querySelectorAll('[data-ibi-fv]')].find(x=>x.dataset.ibiFv===abertoFv); if(el){ el.closest('details').open=true; abertoFv=null; } }).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('click', ev => { if(!ev.target.closest('.ibi-vm')) document.querySelectorAll('.ibi-vm[open]').forEach(x=>x.open=false); });
  const splitId = s => { const i=s.lastIndexOf('|'); return [s.slice(0,i), s.slice(i+1)]; };
  const regDe = tbId => { const p=tbId.split(':'); return 'bi:'+p.slice(1,-1).join(':'); }; // 'bi:<escopo>:<conjunto>'

  window.IndBI = {versao:VERSAO, indicadores, bi, historicoMensal, exportar:o=>exportar(o), linha};
})();
