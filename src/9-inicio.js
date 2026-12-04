/* =====================================================================
   INÍCIO
   ===================================================================== */
try{ const t=localStorage.getItem(LS_KEY+'_tema'); if(t) document.documentElement.dataset.theme=t; }catch(e){}
if(MODO_REAL) iniciarNuvem();
else { normalizaProjetos(); render(); setTimeout(()=>mostrarPendencias(true),600); }
</script>
</body>
</html>
