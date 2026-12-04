/* =====================================================================
   INÍCIO
   ===================================================================== */
try{ const t=localStorage.getItem(LS_KEY+'_tema'); if(t) document.documentElement.dataset.theme=t; }catch(e){}
if(MODO_REAL) iniciarNuvem();
else { normalizaProjetos(); if(V.confirmar) V.view=primeiraView(); render(); if(!V.confirmar) setTimeout(()=>mostrarPendencias(true),600); }
</script>
</body>
</html>
