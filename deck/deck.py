# -*- coding: utf-8 -*-
"""Plano de implantação da plataforma Orchestra — PPTX (editável) + PDF de conferência.
   Reaproveita o motor de ~/Aplicativos Claude/comite-priorizacao/deck.py (geometria única em cm)."""
import os, sys, importlib.util, datetime as dt
BASE = os.path.dirname(os.path.abspath(__file__))
ORQ  = os.path.dirname(BASE)
spec = importlib.util.spec_from_file_location('motor', os.path.expanduser('~/Aplicativos Claude/comite-priorizacao/deck.py'))
M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
rect, img, par, txt = M.rect, M.img, M.par, M.txt
W, H, MX = M.W, M.H, M.MX; CW = W-2*MX
MB, MR, MXL, ML, AC = M.MB, M.MR, M.MXL, M.ML, M.AC

# ---- paleta da Orchestra (a mesma do app)
ROXO  = '6E6592'; ROXOC = 'ECE9F3'; NAVY = '2B2F42'; INK = '13233A'
TEAL  = '23777E'; TEALC = 'E0F0F0'; AMBAR = 'C27A1C'; AMBC = 'FBEEDB'
CINZA = '46556B'; CINZA2 = '7A8595'; LINHA = 'E4DFD4'; FUNDO = 'F3F1EC'; BRANCO = 'FFFFFF'; CLARO = 'C9D2DE'
LOGO_COR = os.path.join(ORQ,'assets','logo-orchestra-cor.png')      # 1297×599
LOGO_BR  = os.path.join(ORQ,'assets','logo-orchestra-branco.png')   # 334×202

def cab(secao, titulo, sub=None, pag=None):
    e = [rect(0,0,W,0.42,fill=ROXO),
         txt(MX,1.05,CW-6,0.6,[par(secao,MXL,10.5,ROXO,spc=340)]),
         txt(MX,1.62,CW-6,1.15,[par(titulo,MB,25,INK,b=True,ls=1.05)]),
         rect(MX,3.05,2.6,0.075,fill=TEAL),
         img(W-MX-4.4,0.85,4.4,2.03,LOGO_COR),
         rect(0,H-0.95,W,0.02,fill=LINHA),
         txt(MX,H-0.78,CW*0.7,0.5,[par('Orchestra  ·  Plano de implantação da plataforma',MXL,8.5,CINZA2)])]
    if sub: e.append(txt(MX,3.35,CW*0.8,0.9,[par(sub,AC,14.5,CINZA,ls=1.2)]))
    if pag: e.append(txt(W-MX-2,H-0.78,2,0.5,[par(str(pag),MXL,8.5,CINZA2,align='r')]))
    return e

def cartao(x,y,w,h,titulo,corpo,cor=ROXO,num=None,fundo=FUNDO,sz=13.5):
    e=[rect(x,y,w,h,fill=fundo),rect(x,y,0.11,h,fill=cor)]
    ps=[]
    if num: ps.append(par(num,MB,20,cor,b=True,ls=1.05))
    ps.append(par(titulo,MB,13,INK,b=True,ls=1.16,sb=0.25 if num else 0))
    ps.append(par(corpo,AC,sz,CINZA,ls=1.28,sb=0.3))
    e.append(txt(x+0.6,y+0.6,w-1.1,h-0.9,ps)); return e

def tabela(x,y,cols,cabec,linhas,alt=0.9,altc=0.72,destaque=(),szs=None):
    e=[]; w=sum(cols); cx=[x]
    for c in cols[:-1]: cx.append(cx[-1]+c)
    e.append(rect(x,y,w,altc,fill=NAVY))
    for i,t in enumerate(cabec): e.append(txt(cx[i]+0.3,y+0.2,cols[i]-0.5,0.5,[par(t,MR,9,BRANCO,spc=120)]))
    yy=y+altc
    for n,lin in enumerate(linhas):
        if n%2==0: e.append(rect(x,yy,w,alt,fill=FUNDO))
        if n in destaque: e.append(rect(x,yy,0.09,alt,fill=TEAL))
        for i,t in enumerate(lin):
            f=(i==0)
            e.append(txt(cx[i]+0.3,yy+0.1,cols[i]-0.5,alt-0.2,[par(t,MR if f else AC,10.5 if f else 12.5,INK if f else CINZA,ls=1.12)],va='c'))
        e.append(rect(x,yy+alt,w,0.012,fill=LINHA)); yy+=alt
    return e

S=[]
# 1 · capa ------------------------------------------------------------
S.append(dict(bg=NAVY, el=[
    rect(0,0,0.55,H,fill=ROXO),
    img(MX,2.0,5.6,3.39,LOGO_BR),
    txt(MX,6.7,CW,0.7,[par('REDE DE CONSULTORIAS COMPLEMENTARES',MXL,11,CLARO,spc=420)]),
    txt(MX,7.6,CW*0.75,3.2,[par('Plano de implantação\nda plataforma',MB,40,BRANCO,b=True,ls=1.06)]),
    rect(MX,11.7,3.2,0.09,fill=TEAL),
    txt(MX,12.25,CW*0.6,2.2,[par('A plataforma é construída junto com a rede: um passo por semana, cada um aprovado num check de 45 minutos.',AC,17,CLARO,ls=1.3)]),
    txt(W-MX-8,6.9,8,2.6,[par('13',MB,72,BRANCO,b=True,align='r',ls=1.0)]),
    txt(W-MX-8,9.55,8,0.9,[par('PASSOS, UM POR SEMANA',MXL,11,CLARO,align='r',spc=300)]),
    txt(W-MX-8,10.45,8,0.8,[par('19/10/2026 a 05/02/2027',MR,14,BRANCO,align='r')]),
    rect(0,H-1.6,W,1.6,fill='22263A'),
    txt(MX,H-1.12,CW,0.7,[par('Como vamos construir   ·   Linha do tempo   ·   Os passos   ·   Check semanal   ·   Riscos   ·   Decisões',MXL,11.5,CLARO,spc=200)]),
]))
# 2 · a ideia -----------------------------------------------------------
el=cab('VISÃO GERAL','A rede usa a plataforma enquanto ela é construída',pag=2)
el+=[rect(MX,3.7,CW,3.1,fill=ROXO),
     txt(MX+1.0,3.7,CW-2,3.1,[par('Na 1ª semana a coordenação monta a base (acessos e login). Da 2ª em diante entra um passo novo por semana, validado num check de 45 minutos. Com os três passos que abrem a rede, os associados já usam a plataforma na 4ª semana.',MB,16.5,BRANCO,b=True,ls=1.3)],va='c')]
kp=[('13','passos, um por semana','de 19/10/2026 a 05/02/2027',ROXO),
    ('45 min','de check toda sexta','o passo só vale depois de aprovado',TEAL),
    ('Semana 4','os associados entram','com revista e agenda já preenchidas',AMBAR),
    ('Fevereiro','primeiro ciclo completo','sem ajuda, e o PE 2027 em 18 e 19/02',NAVY)]
kw=(CW-3*0.5)/4
for n,(a,b,c,cor) in enumerate(kp):
    x=MX+n*(kw+0.5)
    el+=[rect(x,7.6,kw,5.6,fill=FUNDO),rect(x,7.6,kw,0.11,fill=cor),
         txt(x+0.7,8.3,kw-1.4,1.6,[par(a,MB,30,cor,b=True)]),
         txt(x+0.7,10.0,kw-1.4,0.8,[par(b,MR,13,INK)]),
         txt(x+0.7,10.9,kw-1.4,2.0,[par(c,AC,13.5,CINZA,ls=1.25)])]
el+=[txt(MX,14.1,CW,2.6,[par('A regra é simples: o que não fechar no check volta para a semana seguinte, antes do passo novo. Entre 21/12 e 08/01 não há passo novo. A Estrutura da Orchestra (Maestro, áreas e indicadores) fica para o passo 10, quando a rede já estiver usando a plataforma.',AC,14.5,CINZA,i=True,ls=1.3)])]
S.append(dict(bg=BRANCO,el=el))
# 3 · linha do tempo ----------------------------------------------------
el=cab('LINHA DO TEMPO','Um passo por semana, com pausa no fim de ano',
       'Em destaque, os três passos que abrem a rede. Cada barra é uma semana fechada por um check.',pag=3)
d=lambda s: dt.date.fromisoformat(s)
lo,hi=d('2026-10-15'),d('2027-02-24'); X0=MX+9.6; XW=CW-9.6-0.2
X=lambda s: X0+(d(s)-lo).days/(hi-lo).days*XW
linhas=[('Passo 1 · Montagem da base','2026-10-19','2026-10-23','n'),
 ('Passo 2 · Associados envolvidos','2026-10-26','2026-10-30','f'),
 ('Passo 3 · Calendário de encontros','2026-11-02','2026-11-06','f'),
 ('Passo 4 · Notícias (associados entram)','2026-11-09','2026-11-13','f'),
 ('Passo 5 · Carteira de clientes','2026-11-16','2026-11-20','n'),
 ('Passo 6 · Oportunidades','2026-11-23','2026-11-27','n'),
 ('Passo 7 · Prospecção e networking','2026-11-30','2026-12-04','n'),
 ('Passo 8 · Projetos e contratos','2026-12-07','2026-12-11','n'),
 ('Passo 9 · Atualização mensal','2026-12-14','2026-12-18','n'),
 ('Pausa de fim de ano','2026-12-21','2027-01-08','p'),
 ('Passo 10 · Estrutura da Orchestra','2027-01-11','2027-01-15','n'),
 ('Passo 11 · Parceiros e indicados','2027-01-18','2027-01-22','n'),
 ('Passo 12 · Campanhas e eventos','2027-01-25','2027-01-29','n'),
 ('Passo 13 · Resultados e painéis','2027-02-01','2027-02-05','n'),
 ('Primeiro ciclo completo (dias 1 a 5)','2027-02-01','2027-02-05','c'),
 ('Planejamento Estratégico 2027','2027-02-18','2027-02-19','c')]
y0=5.25; rh=0.7
mes=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']
for m in ['2026-11-01','2026-12-01','2027-01-01','2027-02-01']:
    el+=[rect(X(m),y0-0.25,0.012,len(linhas)*rh+0.1,fill=LINHA),
         txt(X(m)-1.2,y0-0.85,2.4,0.5,[par(f"{mes[int(m[5:7])-1]}/{m[2:4]}",MR,9.5,CINZA,align='c')])]
el.append(rect(X0,y0-0.27,XW,0.02,fill=CLARO))
for n,(nome,a,b,k) in enumerate(linhas):
    y=y0+n*rh
    cor={'n':ROXO,'f':TEAL,'p':LINHA,'c':AMBAR}[k]; fundo={'n':ROXOC,'f':TEAL,'p':FUNDO,'c':AMBC}[k]
    el+=[txt(MX,y+0.04,9.4,0.6,[par(nome,MB if k=='f' else MR,10.5,CINZA if k=='p' else INK,b=(k=='f'))])]
    x1=X(a); w=max(X(b)-x1+ (XW/(hi-lo).days),0.25)
    el+=[rect(x1,y+0.1,w,0.45,fill=fundo,line=cor,lw=0.03,r=0.1)]
    lbl=f"{int(a[8:])}/{a[5:7]} a {int(b[8:])}/{b[5:7]}"
    tarde=x1+w>X0+XW*0.7
    el+=[txt((x1-4.3) if tarde else (x1+w+0.25),y+0.1,4.0,0.5,[par(lbl,MR,9,TEAL if k=='f' else CINZA,align='r' if tarde else 'l')])]
S.append(dict(bg=BRANCO,el=el))
# 4 · como vamos construir ---------------------------------------------
el=cab('COMO VAMOS CONSTRUIR','A semana-padrão de cada passo',
       'Um passo por semana, e o passo só vale depois de aprovado no check de sexta-feira.',pag=4)
cw=(CW-2*0.55)/3
sem=[('Segunda','A coordenação confirma o que entra na semana e o que precisa dos associados.',ROXO),
     ('Terça a quinta','Cadastro e montagem do passo na plataforma.',ROXO),
     ('Sexta · 45 minutos','Check com demonstração do passo pronto, decisões e o passo da semana seguinte.',TEAL)]
for n,(t,c,cor) in enumerate(sem): el+=cartao(MX+n*(cw+0.55),5.0,cw,5.4,t,c,cor,num=f'0{n+1}',sz=15)
el+=[rect(MX,11.3,CW,4.9,fill=NAVY),
     txt(MX+1.0,11.9,7,0.6,[par('BANCO CENTRAL',MXL,10.5,CLARO,spc=300)]),
     txt(MX+1.0,12.7,CW-2,3.2,[par('A plataforma vai sendo ligada ao banco central aos poucos: cada passo já entra na versão com login e dados compartilhados, e o protótipo atual serve de referência para o que cada tela deve fazer.',AC,16,BRANCO,ls=1.3)])]
S.append(dict(bg=BRANCO,el=el))
# 5 · passo 1 -----------------------------------------------------------
el=cab('PASSO 1 · SEMANA 1 · 19 A 23/10','Montagem da base',
       'O que cada nível vê e o acesso de cada pessoa. Nada ainda é aberto aos associados.',pag=5)
el+=tabela(MX,5.1,[7.0,11.9,11.0],['O QUE SE MONTA','DETALHE','PRONTO QUANDO'],
   [('Matriz de acesso','O que associado, parceiro e indicado veem','Proposta atual confirmada ou ajustada'),
    ('Base técnica','Login por pessoa e banco de dados central','A coordenação entra com o próprio e-mail')],alt=1.6,altc=0.8)
el+=[rect(MX,10.6,CW,2.4,fill=TEALC),rect(MX,10.6,0.11,2.4,fill=TEAL),
     txt(MX+1.0,10.6,CW-2,2.4,[par('Check de 23/10: a coordenação entra na plataforma com o próprio e-mail e a matriz de acesso está confirmada.',MB,15,INK,b=True,ls=1.25)],va='c'),
     txt(MX,13.8,CW,2.4,[par('A Estrutura da Orchestra (Maestro, áreas e indicadores) fica para o passo 10, de 11 a 15/01, quando a rede já estiver usando a plataforma.',AC,14.5,CINZA,i=True,ls=1.3)])]
S.append(dict(bg=BRANCO,el=el))
# 6 · os três passos ----------------------------------------------------
el=cab('PASSOS 2 A 4 · SEMANAS 2 A 4','Os três passos que abrem a rede',
       'Com eles a Orchestra já funciona como rede: sabe quem faz parte, quando se encontra e por onde as novidades circulam.',pag=6)
tres=[('Passo 2 · 26 a 30/10','Quem são os associados envolvidos',
   ['Lista final da primeira leva e, se já houver, parceiros e indicados (nível de cada um)','Cadastro de cada empresa: especialidades, cidade, site, logo e resumo','Contato principal com o e-mail de acesso','Termo de adesão e LGPD revisados pelo Jurídico'],
   'Todos aparecem em Expertises e o mapa de especialidades mostra as lacunas da rede.'),
 ('Passo 3 · 02 a 06/11','Calendário de encontros',
   ['Planejamento Estratégico 2027 (1,5 dia, presencial, só associados), com coleta de temas','6 happy hours: 3 em São Paulo e 3 em Porto Alegre','12 encontros mensais virtuais de 3 h, pauta A–E e rodízio de apresentações','Confirmação de presença ligada para o próximo encontro'],
   'A agenda do ano está na plataforma e o próximo encontro já recebe confirmações.'),
 ('Passo 4 · 09 a 13/11','Montagem que permite consumir as notícias',
   ['A revista Em sintonia no ar: editorias, capa e notas rápidas','Cada notícia vai por e-mail e para o grupo de WhatsApp','Ler, curtir e compartilhar funcionando','Primeiras notícias: boas-vindas, estrutura, calendário e perfis'],
   'Os associados entram com o próprio e-mail, leem a revista e recebem as notícias.')]
cw=(CW-2*0.5)/3
for n,(q,t,bs,pr) in enumerate(tres):
    x=MX+n*(cw+0.5)
    ps=[par(q.upper(),MXL,9.5,TEAL,spc=200),par(t,MB,14,INK,b=True,ls=1.15,sb=0.2)]
    for b in bs: ps.append(par('•  '+b,AC,12.5,CINZA,ls=1.22,sb=0.22))
    el+=[rect(x,4.75,cw,9.5,fill=FUNDO),rect(x,4.75,cw,0.11,fill=TEAL),txt(x+0.6,5.25,cw-1.1,8.9,ps),
         rect(x,14.45,cw,2.7,fill=TEALC),
         txt(x+0.6,14.45,cw-1.1,2.7,[par('Pronto quando: ',MB,11,TEAL,b=True),par(pr,AC,12.5,INK,ls=1.2,sb=0.1)],va='c')]
S.append(dict(bg=BRANCO,el=el))
# 7 · passos seguintes ---------------------------------------------------
el=cab('PASSOS 5 A 13','Os passos seguintes, um por semana',
       'Cada semana liga um módulo, na ordem do que os associados já usam no dia a dia. Entre 21/12 e 08/01 não há passo novo.',pag=7)
seg=[('5 · Carteira de clientes','16 a 20/11','Banco de dados compartilhado e importação por planilha','Todos os associados com a carteira de clientes ativos'),
 ('6 · Oportunidades','23 a 27/11','Registrar, encaminhar e acompanhar a evolução dos negócios','Ao menos uma oportunidade por associado'),
 ('7 · Prospecção e networking','30/11 a 04/12','Funil, relatos de evolução do lead, contatos','Prospecções em curso cadastradas, com relato'),
 ('8 · Projetos e contratos','07 a 11/12','Mapa PAA, marcos, status de etapa, NPS, contratos','Projetos vigentes com marcos e líder'),
 ('9 · Atualização mensal','14 a 18/12','Formulário por tipo, avisos dos dias 1 e 5, pendências','Encontro de 15/12 conduzido pela plataforma'),
 ('10 · Estrutura da Orchestra','11 a 15/01','Maestro, áreas e papéis, até 5 indicadores por área com meta','A Estrutura aparece com os nomes de verdade'),
 ('11 · Parceiros e indicados','18 a 22/01','Minhas prospecções, Meus projetos e o reporte do indicado','Parceiros e indicados com acesso'),
 ('12 · Campanhas e eventos','25 a 29/01','Mapa das campanhas, peças postadas, timeline de eventos','Campanhas e eventos de 2027 cadastrados'),
 ('13 · Resultados','01 a 05/02','Resultados da rede, painel particular, sugestões do app','Cada associado vê o seu painel')]
el+=tabela(MX,4.75,[7.4,3.6,10.0,8.87],['PASSO','SEMANA','O QUE ENTRA','PRONTO QUANDO'],seg,alt=1.0,altc=0.7,destaque=(5,))
el+=[txt(MX,14.75,CW,2.3,[par('Em fevereiro a rede fecha o primeiro ciclo completo sem ajuda: aviso no dia 1, atualização mensal até o dia 5 e o Planejamento Estratégico 2027 em 18 e 19/02, com a pauta montada na plataforma.',AC,13.5,CINZA,i=True,ls=1.28)])]
S.append(dict(bg=BRANCO,el=el))
# 8 · check ---------------------------------------------------------------
el=cab('RITO','O check semanal de 45 minutos',
       'Toda sexta-feira, com o Maestro, o responsável da área ligada ao passo e quem constrói a plataforma.',pag=8)
pa=[('15','Demonstração do passo da semana','Na tela, com dados de verdade.'),
    ('10','Pendências do passo anterior','O que não fechou e quando fecha.'),
    ('10','Decisões','O que precisa de aprovação para seguir.'),
    ('10','Próximo passo','O que a coordenação e os associados precisam trazer na semana seguinte.')]
y=4.8
for n,(m,t,c) in enumerate(pa):
    yy=y+n*2.35; cor=TEAL if n==0 else ROXO
    el+=[rect(MX,yy,CW,2.1,fill=FUNDO),rect(MX,yy,2.4,2.1,fill=cor),
         txt(MX,yy,2.4,2.1,[par(m,MB,22,BRANCO,b=True,align='c'),par('min',MR,9.5,BRANCO,align='c')],va='c'),
         txt(MX+3.1,yy,9.8,2.1,[par(t,MB,14,INK,b=True,ls=1.15)],va='c'),
         rect(MX+13.3,yy+0.5,0.02,1.1,fill=LINHA),
         txt(MX+14.0,yy,CW-14.6,2.1,[par(c,AC,15,CINZA,ls=1.25)],va='c')]
el+=[txt(MX,14.4,CW,2.2,[par('O registro de cada check vira notícia na Em sintonia a partir do passo 4, para os associados acompanharem a construção.',AC,14,CINZA,i=True,ls=1.28)])]
S.append(dict(bg=BRANCO,el=el))
# 9 · riscos + decisões --------------------------------------------------
el=cab('ANTES DE COMEÇAR','Riscos e decisões pendentes',pag=9)
cw=(CW-0.8)/2
ris=[('Passo que não fecha empurra os outros','A sexta decide se o passo seguinte entra ou se a semana termina o anterior; nunca dois passos novos na mesma semana.'),
     ('Plataforma vazia na estreia','Os associados só recebem acesso no passo 4, com a revista e a agenda já preenchidas.'),
     ('Dados que dependem dos associados','Carteira, oportunidades e projetos são pedidos no check da semana anterior.'),
     ('Trava de acesso cedo demais','O bloqueio por atualização mensal atrasada só vale a partir de fevereiro.'),
     ('Fim de ano','Sem passo novo entre 21/12 e 08/01.')]
ps=[par('RISCOS E CUIDADOS',MXL,10.5,AMBAR,spc=300)]
for t,c in ris: ps+= [par(t,MB,12,INK,b=True,ls=1.15,sb=0.38),par(c,AC,12.5,CINZA,ls=1.22,sb=0.06)]
el+=[rect(MX,3.7,cw,13.4,fill=FUNDO),rect(MX,3.7,cw,0.11,fill=AMBAR),txt(MX+0.8,4.3,cw-1.6,12.6,ps)]
dec=['Confirmar o dia e o horário do check semanal (proposta: sexta-feira, 45 minutos).',
     'Definir quem constrói a plataforma (login e banco central) a partir da semana 1.',
     'Fechar a lista dos associados da primeira leva, para o passo 2.',
     'Confirmar a matriz de acesso para associado, parceiro e indicado.',
     'Indicar o responsável pela área de Conhecimento e Inovação, hoje vaga.',
     'Contratar o provedor de e-mail e definir o número de WhatsApp da Orchestra, necessários no passo 4.',
     'Definir se a trava do reporte do indicado vale a partir do dia 1 ou do dia 5 do mês.']
x2=MX+cw+0.8
ps=[par('DECISÕES PENDENTES',MXL,10.5,CLARO,spc=300)]
for t in dec: ps.append(par('☐   '+t,AC,13,BRANCO,ls=1.22,sb=0.42))
el+=[rect(x2,3.7,cw,13.4,fill=NAVY),rect(x2,3.7,cw,0.11,fill=TEAL),txt(x2+0.8,4.3,cw-1.6,12.6,ps)]
S.append(dict(bg=BRANCO,el=el))

if __name__=='__main__':
    M.S=S
    nome='Plano-de-implantacao-Orchestra'
    p1=M.gera_pptx(os.path.join(ORQ,nome+'.pptx'))
    h=M.gera_html(os.path.join(BASE,'_deck.html'))
    p2=M.gera_pdf(h,os.path.join(BASE,nome+'-conferencia.pdf'))
    import fitz
    doc=fitz.open(p2)
    for i,pg in enumerate(doc): pg.get_pixmap(dpi=55).save(os.path.join(BASE,f'_p{i+1}.png'))
    print(os.path.getsize(p1)//1024,'KB', len(doc),'páginas')
