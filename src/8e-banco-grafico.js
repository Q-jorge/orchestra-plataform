
/* =====================================================================
   C — BANCO DE DADOS, 2ª vista: pizza de quem provê a maior parte dos
   clientes (ou contatos do Networking). Cor fixa por empresa (paleta
   categórica validada, slots em ordem fixa); passando de 8, "Outros".
   ===================================================================== */
function contribuicao(fonte, sit){
  if(fonte==='net') return S.networking.map(c=>({m:c.dono, chave:c.email||c.nome, sit:'—'}));
  return S.clientes.filter(c=>!membro(c.membro).desligado).map(c=>({m:c.membro, chave:c.cnpj||c.nome, sit:c.situacao}));
}
/* slots estáveis: decididos pelo total sem filtro, na ordem do cadastro → filtro não repinta ninguém */
function slotsDe(fonte){
  const tot={}; contribuicao(fonte).forEach(x=>tot[x.m]=(tot[x.m]||0)+1);
  const quem=Object.keys(tot); const manter = quem.length<=8 ? quem : quem.sort((a,b)=>tot[b]-tot[a]).slice(0,7);
  const ordem=S.membros.map(m=>m.id).filter(id=>manter.includes(id));
  return Object.fromEntries(ordem.map((id,i)=>[id,i+1]));
}
function vCliGrafico(){
  const fonte = V.cliFonte || 'cli', sit = V.cliSitG || 'todos';
  const slots = slotsDe(fonte);
  const base = contribuicao(fonte).filter(x=>fonte==='net'||sit==='todos'||x.sit===sit);
  const porChave={}; base.forEach(x=>{ (porChave[x.chave]=porChave[x.chave]||new Set()).add(x.m); });
  const agg={}; base.forEach(x=>{ const k=slots[x.m]?x.m:'outros'; const a=agg[k]=agg[k]||{id:k,n:0,excl:0,comum:0,membros:new Set()}; a.n++; a.membros.add(x.m); if(porChave[x.chave].size>1) a.comum++; else a.excl++; });
  const total = base.length;
  const lista = Object.values(agg).sort((a,b)=> (a.id==='outros')-(b.id==='outros') || b.n-a.n);
  const cor = id => id==='outros' ? 'var(--cat-outros)' : `var(--cat${slots[id]})`;
  const nome = id => id==='outros' ? `Outros (${[...agg.outros.membros].length})` : membro(id).empresa;
  /* pizza: fatias em ordem decrescente a partir das 12h, 2px de respiro na cor da superfície */
  const R=120, C=130; let ang=-Math.PI/2;
  const fatias = lista.map(a=>{ const f=a.n/total, a0=ang, a1=ang+f*2*Math.PI; ang=a1;
    const p = f>=0.999 ? `M${C} ${C-R}A${R} ${R} 0 1 1 ${C-0.01} ${C-R}Z` : `M${C} ${C}L${C+R*Math.cos(a0)} ${C+R*Math.sin(a0)}A${R} ${R} 0 ${f>0.5?1:0} 1 ${C+R*Math.cos(a1)} ${C+R*Math.sin(a1)}Z`;
    const pct=Math.round(f*1000)/10; const am=(a0+a1)/2;
    return `<path d="${p}" fill="${cor(a.id)}" data-id="${a.id}" data-tip="${esc(nome(a.id))}|${a.n}|${pct.toLocaleString('pt-BR')}%|${a.excl}" class="fatia"/>`
      + (f>=0.06 ? `<text x="${C+R*0.66*Math.cos(am)}" y="${C+R*0.66*Math.sin(am)+4}" text-anchor="middle" class="plbl">${Math.round(f*100)}%</text>` : ''); }).join('');
  const lider = lista.find(a=>a.id!=='outros');
  const unid = fonte==='net' ? 'contatos' : 'clientes';
  const chipsSit = fonte==='net' ? '' : `<div class="chips">${[['todos','Todas as situações'],['ativo','Ativos'],['inativo','Inativos'],['prospeccao','Em prospecção']].map(([k,t])=>`<button class="chip ${sit===k?'on':''}" onclick="V.cliSitG='${k}';render()">${t}</button>`).join('')}</div>`;
  return `
  <div class="agbar"><div class="segctl">${[['cli','Carteira de clientes'],...(pode('networking')?[['net','Contatos do Networking']]:[])].map(([k,t])=>`<button class="${fonte===k?'on':''}" onclick="V.cliFonte='${k}';render()">${t}</button>`).join('')}</div>${chipsSit}</div>
  ${total? `<div class="grid2 pizza-wrap" style="grid-template-columns:minmax(280px,380px) 1fr;align-items:start">
    <div class="card pad viz-pizza">
      <div class="h2">Quem provê ${fonte==='net'?'os contatos':'a carteira'}</div>
      <div class="small muted" style="margin:2px 0 10px">${total} ${unid}${fonte==='net'?'':' (vínculos membro × cliente)'} · ${lider?`<b>${esc(membro(lider.id).empresa)}</b> lidera com ${Math.round(lider.n/total*100)}%`:''}</div>
      <svg viewBox="0 0 ${C*2} ${C*2}" role="img" aria-label="Participação de cada membro no total de ${unid}" onmousemove="tipPizza(event)" onmouseleave="tipPizza(null)">${fatias}</svg>
      <div class="ptip" id="ptip" hidden></div>
    </div>
    <div class="card"><div class="tblwrap"><table class="tb"><thead><tr><th>Membro</th><th class="num">${unid[0].toUpperCase()+unid.slice(1)}</th><th class="num">%</th>${fonte==='net'?'':'<th class="num" title="Clientes que só este membro tem">Exclusivos</th><th class="num" title="Clientes que outro membro também tem">Em comum</th>'}<th style="width:28%"></th></tr></thead><tbody>
      ${lista.map(a=>`<tr class="prow" data-id="${a.id}" onmouseenter="realca('${a.id}')" onmouseleave="realca(null)"><td><div class="row" style="gap:8px"><span class="sw" style="background:${cor(a.id)}"></span>${a.id==='outros'?'':avM(a.id,'sm')}<b class="small">${esc(nome(a.id))}</b>${a.id!=='outros'?`<span class="tiny muted">${NIVEIS[membro(a.id).nivel].nome}</span>`:''}</div></td>
        <td class="num"><b>${a.n}</b></td><td class="num">${(Math.round(a.n/total*1000)/10).toLocaleString('pt-BR')}%</td>${fonte==='net'?'':`<td class="num">${a.excl}</td><td class="num muted">${a.comum}</td>`}
        <td><div class="bar"><i style="width:${a.n/lista[0].n*100}%;background:${cor(a.id)}"></i></div></td></tr>`).join('')}
      <tr class="tot"><td><b>Total</b></td><td class="num"><b>${total}</b></td><td class="num">100%</td>${fonte==='net'?'':`<td class="num">${lista.reduce((s,a)=>s+a.excl,0)}</td><td class="num muted">${lista.reduce((s,a)=>s+a.comum,0)}</td>`}<td></td></tr>
    </tbody></table></div></div>
  </div>
  <div class="note small" style="margin-top:12px">${fonte==='net'
    ? 'Cada contato do Networking conta para o membro responsável pelo relacionamento.'
    : '<b>Exclusivos</b> são os clientes que só aquele membro trouxe para a rede. <b>Em comum</b> são os clientes (mesmo CNPJ) que aparecem também na carteira de outro membro e mostram onde há sinergia.'} Cada empresa mantém a mesma cor em qualquer filtro.</div>`
  : '<div class="card empty">Nenhum registro neste filtro.</div>'}`;
}
function realca(id){ document.querySelectorAll('.viz-pizza .fatia').forEach(f=>f.classList.toggle('apaga', !!id && f.dataset.id!==id)); }
function tipPizza(ev){
  const t=document.getElementById('ptip'); if(!t) return;
  const f = ev && ev.target.closest && ev.target.closest('.fatia');
  if(!f){ t.hidden=true; realca(null); return; }
  const [n,q,p,x]=f.dataset.tip.split('|'); const box=t.parentElement.getBoundingClientRect();
  t.innerHTML=`<b>${n}</b><br>${q} · ${p}${V.cliFonte!=='net'?`<br><span class="muted">${x} exclusivos</span>`:''}`; t.hidden=false;
  t.style.left=(ev.clientX-box.left+14)+'px'; t.style.top=(ev.clientY-box.top+10)+'px'; realca(f.dataset.id);
}
