# -*- coding: utf-8 -*-
"""Apresentação do protótipo Orchestra — gera o PPTX (editável) e o PDF (paisagem)
   a partir de uma única definição de geometria, no mesmo método do comite-priorizacao/deck.py.
   As telas em telas/*.jpg são capturas do protótipo (orchestra/index.html)."""
import os, subprocess, html
from PIL import Image

BASE   = os.path.dirname(os.path.abspath(__file__))
TELAS  = os.path.join(BASE, 'telas')
ASSETS = os.path.join(os.path.dirname(BASE), 'assets')
LOGO_B = os.path.join(ASSETS, 'logo-orchestra-branco.png')
LOGO_C = os.path.join(ASSETS, 'logo-orchestra-cor.png')

# ---------------------------------------------------------------- marca Orchestra
ROXO   = '6E6592'   # acento do logo
NOITE  = '2B2F42'   # barra lateral do app
INK    = '1F2333'
MUTED  = '585C6E'
SOFT   = 'CFCBE0'
LINE   = 'DDDBE6'
TINT   = 'F3F2F7'
WHITE  = 'FFFFFF'
NIV = {'admin':'13233A', 'associado':'B7812E', 'parceiro':'23777E', 'indicado':'7A3E78'}

MB, MR, ML, MS = 'Montserrat', 'Montserrat', 'Montserrat Light', 'Montserrat SemiBold'

W, H = 33.867, 19.05
MX   = 1.8
CW   = W - 2*MX
URL  = 'orchestra-rede.vercel.app'

# ---------------------------------------------------------------- primitivas
def rect(x,y,w,h,fill=None,line=None,lw=0.03,r=None):
    return dict(t='rect',x=x,y=y,w=w,h=h,fill=fill,line=line,lw=lw,r=r)
def img(x,y,w,h,path):
    return dict(t='img',x=x,y=y,w=w,h=h,path=path)
def par(text,f=MR,sz=13,c=INK,b=False,i=False,align='l',ls=1.25,sb=0,spc=0):
    return dict(text=text,f=f,sz=sz,c=c,b=b,i=i,align=align,ls=ls,sb=sb,spc=spc)
def txt(x,y,w,h,paras,va='t'):
    return dict(t='txt',x=x,y=y,w=w,h=h,paras=paras,va=va)

def tela(nome):  return os.path.join(TELAS, nome+'.jpg')
def aspecto(p):  w,h = Image.open(p).size; return h/w

def badge(x,y,s,letra,cor=ROXO,sz=15):
    return [rect(x,y,s,s,fill=cor,r=s/2),
            txt(x,y,s,s,[par(letra,MB,sz,WHITE,b=True,align='c',ls=1.0)],va='c')]

def cabecalho(secao, titulo, letra=None, pag=None):
    e = []
    tx = MX
    if letra:
        e += badge(MX,1.55,1.25,letra)
        tx = MX+1.75
    e.append(txt(tx,0.95,CW-6,0.5,[par(secao.upper(),MR,9.5,ROXO,spc=300)]))
    e.append(txt(tx,1.45,CW-6,1.4,[par(titulo,MB,23,INK,b=True,ls=1.05)],va='c'))
    lw = 2.9
    e.append(img(W-MX-lw,0.85,lw,lw*599/1297,LOGO_C))
    e.append(txt(MX,H-0.85,CW*0.7,0.45,[par('Orchestra · protótipo navegável · '+URL,ML,8.5,MUTED)]))
    if pag: e.append(txt(W-MX-2,H-0.85,2,0.45,[par(str(pag),ML,8.5,MUTED,align='r')]))
    return e

def moldura(x,y,w,nome):
    p = tela(nome); h = w*aspecto(p)
    return [rect(x-0.06,y-0.06,w+0.12,h+0.12,fill=LINE), img(x,y,w,h,p)], h

def pontos(lst, sz=13):
    out=[]
    for n,(t,c) in enumerate(lst):
        out.append(par(t,MB,14,ROXO,b=True,ls=1.15,sb=0 if n==0 else 0.55))
        out.append(par(c,MR,sz,MUTED,ls=1.3,sb=0.15))
    return out

# ---------------------------------------------------------------- slides
S = []
def slide(bg, el, notas=None): S.append(dict(bg=bg, el=el, notas=notas))
pag = lambda: len(S)+1

def slide_tela(letra, secao, titulo, nome, lst, notas=None):
    e = cabecalho(secao, titulo, letra, pag())
    m, h = moldura(MX, 3.75, 20.6, nome)
    e += m
    x = MX+20.6+1.1
    e.append(txt(x,3.75,W-MX-x,13.4,pontos(lst)))
    slide(WHITE, e, notas)

def slide_duas(secao, titulo, a, b, letra=None, notas=None):
    e = cabecalho(secao, titulo, letra, pag())
    w = (CW-1.2)/2
    for i,(nome,tit,corpo,lt) in enumerate((a,b)):
        x = MX + i*(w+1.2)
        m, h = moldura(x, 3.75, w, nome); e += m
        y = 3.75+h+0.6
        tx = x
        if lt:
            e += badge(x,y,0.85,lt,sz=11); tx = x+1.2
        e.append(txt(tx,y+0.05,w-(tx-x),0.8,[par(tit,MB,14,ROXO,b=True)],va='c'))
        e.append(txt(x,y+1.05,w,H-1.2-(y+1.05),[par(corpo,MR,13,MUTED,ls=1.3)]))
    slide(WHITE, e, notas)

# ---- 1. capa ---------------------------------------------------------------
p = tela('novidades'); iw = 17.5; ih = iw*aspecto(p)
slide(NOITE, [
    rect(17.6-0.08,3.3-0.08,iw+0.16,ih+0.16,fill='3C4158'),
    img(17.6,3.3,iw,ih,p),
    img(MX,2.2,6.6,6.6*202/334,LOGO_B),
    txt(MX,7.2,15,1.6,[par('Plataforma Orchestra',MB,36,WHITE,b=True,ls=1.0)]),
    txt(MX,8.9,14.2,2.4,[par('Protótipo navegável da rede de consultorias que se complementam',ML,17,SOFT,ls=1.3)]),
    txt(MX,13.6,14,1.2,[par('Acesse o protótipo',MR,10,SOFT,spc=200),
                        par(URL,MB,15,WHITE,b=True,sb=0.15)]),
    txt(MX,H-1.6,14,0.6,[par('Apresentação do protótipo  ·  outubro de 2026',ML,10,SOFT)]),
], 'Abertura: a Orchestra é uma organização formada por consultorias que se complementam. '
   'O protótipo mostra como a plataforma organiza o que circula entre elas.')

# ---- 2. por que -------------------------------------------------------------
e = cabecalho('Por que uma plataforma', 'Três trocas sustentam a rede, cada uma com o seu lugar', pag=pag())
cards = [
    ('1','O que acontece na rede','Cada movimento vira notícia e chega a todos: na revista semanal, por e-mail e pelo WhatsApp.'),
    ('2','Negócios que circulam','Oportunidades encaminhadas, carteira de clientes em comum, prospecção conjunta e o saldo de quem dá e quem recebe.'),
    ('3','Ritmo e compromisso','Agenda de encontros com presença confirmada, atualização mensal com prazo e projetos com cronograma calculado.'),
]
cw = (CW-2*0.9)/3
for i,(n,t,c) in enumerate(cards):
    x = MX+i*(cw+0.9)
    e += [rect(x,4.1,cw,8.6,fill=TINT,r=0.35)]
    e += badge(x+0.8,4.9,1.5,n,sz=18)
    e.append(txt(x+0.8,6.9,cw-1.6,1.2,[par(t,MB,17,INK,b=True,ls=1.1)]))
    e.append(txt(x+0.8,8.3,cw-1.6,4.2,[par(c,MR,14,MUTED,ls=1.35)]))
e.append(rect(MX,13.6,CW,2.9,fill=NOITE,r=0.35))
e.append(txt(MX+1.0,13.6,CW-2.0,2.9,[par('Princípio do protótipo',MR,10,SOFT,spc=250),
    par('O que se registra vira notícia e indicador. Ninguém precisa redigir relatório à parte.',MB,17,WHITE,b=True,ls=1.2,sb=0.2)],va='c'))
slide(WHITE, e)

# ---- 3. quem usa -------------------------------------------------------------
e = cabecalho('Quem usa', 'Quatro níveis de acesso, cada um com o seu menu', pag=pag())
niveis = [
    ('admin','C','Coordenação','Configura a plataforma e a matriz de acesso, acompanha a atualização mensal de todos, vê os painéis dos associados e responde às sugestões.'),
    ('associado','A','Associado','Acesso completo: oportunidades, valores dos projetos, Planejamento Estratégico, resultados, prospecção, campanhas e contratos.'),
    ('parceiro','P','Parceiro','Novidades, agenda, banco de clientes, expertises e status dos projetos sem valores. Move a prospecção das frentes em que participa.'),
    ('indicado','I','Indicado','Expertises e agenda, mais as prospecções e os projetos em que participa, com reporte mensal do que fez.'),
]
cw = (CW-3*0.7)/4
for i,(k,l,t,c) in enumerate(niveis):
    x = MX+i*(cw+0.7)
    e.append(rect(x,4.1,cw,9.6,fill=TINT,r=0.35))
    e += badge(x+0.7,4.8,1.4,l,NIV[k],sz=17)
    e.append(txt(x+0.7,6.7,cw-1.4,1.0,[par(t,MB,17,NIV[k],b=True)]))
    e.append(txt(x+0.7,7.9,cw-1.4,5.6,[par(c,MR,13,MUTED,ls=1.35)]))
e.append(txt(MX,14.4,CW,2.6,[
    par('A matriz de acesso é editável em Configuração, módulo a módulo. O que um nível não acessa fica oculto no menu, sem cadeado.',MR,14,INK,ls=1.3),
    par('O padrão por nível é uma proposta e ainda precisa ser confirmado.',MS,14,ROXO,ls=1.3,sb=0.25)]))
slide(WHITE, e, 'Mostrar ao vivo: o seletor de usuário no topo troca a pessoa e o menu muda na hora.')

# ---- 4. mapa dos módulos -------------------------------------------------------
e = cabecalho('Mapa da plataforma', 'Doze módulos em três grupos', pag=pag())
grupos = [
    ('Comunidade', [('A','Novidades e Oportunidades'),('B','Agenda'),('C','Banco de dados'),('D','Networking'),('E','Expertises')]),
    ('Gestão da Orchestra', [('F','Resultados'),('G','Prospecção'),('H','Campanhas'),('I','Eventos'),('J','Contratos'),('K','Status dos projetos'),('L','Estrutura')]),
    ('Minha empresa', [('◔','Meu painel'),('✎','Atualização mensal'),('★','Primeiros passos'),('+','Sugestões do app')]),
]
cw = (CW-2*0.9)/3
for i,(g,itens) in enumerate(grupos):
    x = MX+i*(cw+0.9)
    e.append(txt(x,4.0,cw,0.6,[par(g.upper(),MR,10,ROXO,spc=250)]))
    for j,(l,n) in enumerate(itens):
        y = 4.9+j*1.6
        e.append(rect(x,y,cw,1.35,fill=TINT,r=0.25))
        e += badge(x+0.35,y+0.25,0.85,l,NOITE if i<2 else ROXO,sz=11)
        e.append(txt(x+1.55,y,cw-1.8,1.35,[par(n,MS,14,INK)],va='c'))
slide(WHITE, e)

# ---- 5..  telas ---------------------------------------------------------------
slide_tela('A','Módulo A · Novidades e Oportunidades','Em sintonia, a revista semanal da rede','novidades',[
    ('Uma edição por semana','Capa, "Nesta edição" e notas rápidas. Cada notícia é um quadro com a cor da sua editoria.'),
    ('Negócios na rede','À direita, as oportunidades, coloridas pelo potencial, com a barra de evolução registrada por quem recebeu.'),
    ('Ler, curtir, compartilhar','Abrir marca como lido. Publicar dispara e-mail e WhatsApp para a rede.'),
])
slide_tela('B','Módulo B · Agenda','Todos os encontros, com presença confirmada','agenda',[
    ('Quatro tipos de encontro','Planejamento Estratégico (só associados), happy hours em SP e POA, encontro mensal com pauta padrão e eventos.'),
    ('Vou / Não vou','Cada encontro mostra quem vai, quem não vai e quem não respondeu. A coordenação cobra os que faltam.'),
    ('Dia, semana, mês e ano','Os compromissos de prospecção aparecem tracejados, com menos destaque.'),
])
slide_tela('C','Módulo C · Banco de dados','A carteira de clientes compartilhada','clientes_graf',[
    ('Clientes por CNPJ','O mesmo CNPJ em duas carteiras vira "cliente em comum", um ponto de sinergia.'),
    ('Quem mais contribui','A pizza mostra quem provê a carteira, com os clientes exclusivos e os em comum.'),
    ('Importação assistida','CSV, Excel ou vCard, com as colunas reconhecidas, o CNPJ validado e a opção de desfazer.'),
])
slide_duas('Módulos D e E · Networking e Expertises','Quem a rede conhece e o que ela sabe fazer',
    ('networking','Networking','Os contatos entram sozinhos a partir da prospecção. Também dá para importar do Google Contatos e do Outlook.','D'),
    ('expertises_mapa','Expertises','Cada empresa tem um cartão com logo e habilidades. O mapa de especialidades mostra cobertura forte, média, fraca e as lacunas.','E'))
slide_tela('F','Módulo F · Resultados','O total da rede e os meus resultados','resultados',[
    ('Dois painéis','"Orchestra, total da rede", agregado e sem abrir por associado, e "Meus resultados".'),
    ('O que se mede','Receita negociada, recomendações feitas e convertidas, NPS dos projetos e atraso de cronograma.'),
    ('F1 e F2','Indicadores de processo e gráficos, com link para o Gestiona.'),
])
slide_tela('G','Módulo G · Prospecção','Um funil comum, com o histórico de cada lead','prospeccao',[
    ('Kanban por etapa','Cada movimento de cartão vira notícia para a rede.'),
    ('Evolução do lead','Relatos datados no cartão. A atualização mensal pede um relato de cada lead aberto.'),
    ('Todas ou só as minhas','Parceiros e indicados veem as frentes em que participam, sem valores.'),
])
slide_tela('H','Módulo H · Campanhas','O mapa das campanhas no formato PAA','campanhas',[
    ('Uma linha por campanha','CR pela produção atrasada, cronograma, produção programada × realizada e reuniões contra a meta.'),
    ('Linha do tempo','Início, itens de produção, peças por canal, evento e fim, mês a mês.'),
    ('Peças postadas','Canal, formato, métricas e link direto. Cada peça registrada vira notícia.'),
])
slide_duas('Módulos I e J · Eventos e Contratos','O que a rede promove e o que ela fecha',
    ('eventos','Eventos','Cada evento tem linha do tempo e checklist. Cada avanço vira notícia e o evento entra na Agenda com cor própria.','I'),
    ('contratos','Contratos','Os projetos negociados pela Orchestra, com quem executa, assinatura, prazo, valor e status.','J'))
slide_tela('K','Módulo K · Status dos projetos','O PAA dos projetos da rede','projetos',[
    ('Uma linha por projeto','Nr, CR, CRON, progresso programado × real e os marcos distribuídos nos meses.'),
    ('CR calculado','Marcos em aberto contra hoje, com limites de amarelo e vermelho. Os marcos vêm da proposta ou do líder.'),
    ('Fechamento de etapa','Status da etapa e pesquisa NPS para o contratante. Sincroniza com o PAA Quattrus.'),
])
slide_tela('L','Módulo L · Estrutura','O Maestro e as áreas da Orchestra','estrutura',[
    ('Organograma','O Maestro no topo e as áreas, cada uma com responsável, apoio e responsabilidades.'),
    ('Até 5 indicadores por área','Automáticos, calculados da própria plataforma, ou manuais, com meta, realizado e farol.'),
    ('Área vaga à vista','Conhecimento e Inovação aparece sem responsável, de propósito.'),
])
slide_duas('Minha empresa · rotina do membro','Atualização mensal e pendências',
    ('mensal','Atualização mensal','Formulário por tipo de membro, já pré-preenchido. Aviso no dia 1 e corte no dia 5. Quem atrasa fica com acesso reduzido até enviar.','✎'),
    ('pendencias','Pendências ao entrar','A plataforma lista o que falta, por gravidade (urgente, atenção, lembrete), com link direto para resolver.','!'))
slide_duas('Minha empresa · entrada e participação','Primeiros passos e os projetos do indicado',
    ('tutorial','Primeiros passos','Cada passo concluído libera novos itens do menu. A coordenação acompanha quem está em integração.','★'),
    ('meusprojetos','Meus projetos','O indicado reporta todo mês o que fez no projeto. Sem o reporte do ciclo, só esta tela fica liberada.','K'))
slide_duas('Minha empresa · painel e melhorias','Meu painel e Sugestões do app',
    ('painel','Meu painel','Particular: só o associado e a coordenação veem. Recomendados × recebidos, receita proporcionada e saldo de dar e receber.','◔'),
    ('sugestoes','Sugestões do app','Os associados propõem melhorias dizendo o porquê, apoiam as dos colegas, e a coordenação responde.','+'))

# ---- automatismos ---------------------------------------------------------------
e = cabecalho('O que a plataforma faz sozinha', 'Menos digitação, mais rede funcionando', pag=pag())
auto = [
    ('1','Vira notícia','Movimentos de prospecção, eventos, peças de campanha, relatos de lead e contratos.'),
    ('2','Dispara mensagens','E-mail e WhatsApp a cada publicação. No protótipo, os envios são simulados e ficam no sino.'),
    ('3','Calcula o CR','Projetos e campanhas comparados com a data de hoje, com farol amarelo e vermelho.'),
    ('4','Cobra no prazo','Atualização mensal (dia 1 e dia 5), confirmação de presença e reporte dos projetos.'),
    ('5','Pede o NPS','Ao fechar cada etapa de projeto, a pesquisa vai para o contratante.'),
    ('6','Encontra o que é comum','Clientes em comum pelo CNPJ e lacunas no mapa de especialidades.'),
]
cw = (CW-0.9)/2
for i,(n,t,c) in enumerate(auto):
    x = MX+(i%2)*(cw+0.9); y = 4.0+(i//2)*4.3
    e.append(rect(x,y,cw,3.7,fill=TINT,r=0.3))
    e += badge(x+0.7,y+0.75,1.3,n,sz=16)
    e.append(txt(x+2.5,y+0.55,cw-3.1,0.9,[par(t,MB,16,INK,b=True)],va='c'))
    e.append(txt(x+2.5,y+1.5,cw-3.1,2.0,[par(c,MR,13,MUTED,ls=1.3)]))
slide(WHITE, e)

# ---- como explorar e próximos passos ----------------------------------------------
e = [img(W-MX-4.6,1.2,4.6,4.6*202/334,LOGO_B),
     txt(MX,1.3,20,1.4,[par('Como explorar e o que decidir',MB,28,WHITE,b=True)],va='c')]
cw = (CW-1.0)/2
colunas = [
    ('Para explorar o protótipo',[
        ('Acesse', URL),
        ('Troque de usuário no topo','Veja a plataforma como associado, parceiro, indicado ou coordenação.'),
        ('Dados de exemplo','As consultorias são fictícias, exceto a Qualitin.'),
        ('Cada navegador tem a própria cópia','O que um visitante cadastra não aparece para os outros.'),
    ]),
    ('Para decidir',[
        ('Padrão de acesso por nível','Confirmar o que parceiros e indicados veem.'),
        ('Disparo de e-mail e WhatsApp','Escolher o provedor para os envios saírem de verdade.'),
        ('Versão para uso real','Login e base compartilhada, para a rede usar junta.'),
    ]),
]
for i,(tit,itens) in enumerate(colunas):
    x = MX+i*(cw+1.0)
    e.append(rect(x,4.4,cw,12.9,fill='363B52',r=0.35))
    ps=[par(tit.upper(),MR,11,SOFT,spc=250)]
    for t,c in itens:
        ps.append(par(t,MB,17,WHITE,b=True,sb=0.7))
        ps.append(par(c,MR,14,SOFT,ls=1.3,sb=0.12))
    e.append(txt(x+1.0,5.3,cw-2.0,11.6,ps))
slide(NOITE, e)

# ================================================================ PPTX
def gera_pptx(destino):
    from pptx import Presentation
    from pptx.util import Cm, Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
    from pptx.enum.shapes import MSO_SHAPE
    AL = {'l':PP_ALIGN.LEFT,'c':PP_ALIGN.CENTER,'r':PP_ALIGN.RIGHT}
    VA = {'t':MSO_ANCHOR.TOP,'c':MSO_ANCHOR.MIDDLE,'b':MSO_ANCHOR.BOTTOM}
    prs = Presentation(); prs.slide_width = Cm(W); prs.slide_height = Cm(H)
    for sl in S:
        sd = prs.slides.add_slide(prs.slide_layouts[6])
        fundo = sd.background.fill; fundo.solid(); fundo.fore_color.rgb = RGBColor.from_string(sl['bg'])
        for e in sl['el']:
            if e['t']=='rect':
                sh = sd.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if e['r'] else MSO_SHAPE.RECTANGLE,
                                         Cm(e['x']),Cm(e['y']),Cm(e['w']),Cm(e['h']))
                if e['r']: sh.adjustments[0] = min(0.5, e['r']/min(e['w'],e['h']))
                if e['fill']: sh.fill.solid(); sh.fill.fore_color.rgb = RGBColor.from_string(e['fill'])
                else: sh.fill.background()
                if e['line']: sh.line.color.rgb = RGBColor.from_string(e['line']); sh.line.width = Pt(e['lw']*28.35)
                else: sh.line.fill.background()
                sh.shadow.inherit = False
            elif e['t']=='img':
                sd.shapes.add_picture(e['path'], Cm(e['x']),Cm(e['y']),Cm(e['w']),Cm(e['h']))
            elif e['t']=='txt':
                tb = sd.shapes.add_textbox(Cm(e['x']),Cm(e['y']),Cm(e['w']),Cm(e['h']))
                tf = tb.text_frame; tf.word_wrap = True
                tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
                tf.vertical_anchor = VA[e['va']]
                primeiro = True
                for pa in e['paras']:
                    for n,linha in enumerate(pa['text'].split('\n')):
                        p = tf.paragraphs[0] if primeiro else tf.add_paragraph()
                        primeiro = False
                        p.alignment = AL[pa['align']]; p.line_spacing = pa['ls']
                        if pa['sb'] and n==0: p.space_before = Cm(pa['sb'])
                        r = p.add_run(); r.text = linha
                        f = r.font; f.name = pa['f']; f.size = Pt(pa['sz'])
                        f.bold = pa['b']; f.italic = pa['i']
                        f.color.rgb = RGBColor.from_string(pa['c'])
                        if pa['spc']: r._r.get_or_add_rPr().set('spc', str(int(pa['spc'])))
        if sl['notas']: sd.notes_slide.notes_text_frame.text = sl['notas']
    prs.save(destino)
    return destino

# ================================================================ HTML → PDF
FONTS = os.path.expanduser('~/Library/Fonts/')
FACES = [('Montserrat','400','Montserrat-Regular.ttf'),('Montserrat','700','Montserrat-Bold.ttf'),
         ('Montserrat Light','400','Montserrat-Light.ttf'),('Montserrat SemiBold','400','Montserrat-SemiBold.ttf')]
def css_fontes():
    return '\n'.join("@font-face{font-family:'%s';font-weight:%s;src:url('file://%s') format('truetype')}"
                     % (f,w,(FONTS+p).replace(' ','%20')) for f,w,p in FACES)

def gera_html(destino):
    JUST = {'t':'flex-start','c':'center','b':'flex-end'}
    TA   = {'l':'left','c':'center','r':'right'}
    pgs = []
    for sl in S:
        it = ['<div class="pg" style="background:#%s">' % sl['bg']]
        for e in sl['el']:
            box = 'left:%.4fcm;top:%.4fcm;width:%.4fcm;height:%.4fcm' % (e['x'],e['y'],e['w'],e['h'])
            if e['t']=='rect':
                st = box + (';background:#%s' % e['fill'] if e['fill'] else '')
                if e['line']: st += ';border:%.3fcm solid #%s' % (e['lw'],e['line'])
                if e['r']: st += ';border-radius:%.3fcm' % e['r']
                it.append('<div class="el" style="%s"></div>' % st)
            elif e['t']=='img':
                it.append('<img class="el" style="%s;object-fit:fill" src="file://%s">' % (box, e['path'].replace(' ','%20')))
            elif e['t']=='txt':
                ps = []
                for pa in e['paras']:
                    sty = ("font-family:'%s';font-size:%.2fpt;color:#%s;line-height:%.3f;text-align:%s"
                           % (pa['f'],pa['sz'],pa['c'],pa['ls'],TA[pa['align']]))
                    if pa['b']: sty += ';font-weight:700'
                    if pa['i']: sty += ';font-style:italic'
                    if pa['spc']: sty += ';letter-spacing:%.4fpt' % (pa['spc']/100.0)
                    if pa['sb']: sty += ';margin-top:%.4fcm' % pa['sb']
                    ps.append('<p style="%s">%s</p>' % (sty, html.escape(pa['text']).replace('\n','<br>')))
                it.append('<div class="el tx" style="%s;justify-content:%s">%s</div>' % (box, JUST[e['va']], ''.join(ps)))
        it.append('</div>')
        pgs.append('\n'.join(it))
    doc = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>
%s
@page{size:%.3fcm %.3fcm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
.pg{position:relative;width:%.3fcm;height:%.3fcm;overflow:hidden;break-after:page}
.pg:last-child{break-after:auto}
.el{position:absolute}
.tx{display:flex;flex-direction:column}
p{font-weight:400;-webkit-font-smoothing:antialiased}
</style></head><body>
%s
</body></html>""" % (css_fontes(), W, H, W, H, '\n'.join(pgs))
    open(destino,'w',encoding='utf-8').write(doc)
    return destino

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
def gera_pdf(html_path, destino):
    subprocess.run([CHROME,'--headless=new','--disable-gpu','--no-sandbox',
                    '--allow-file-access-from-files','--no-pdf-header-footer',
                    '--run-all-compositor-stages-before-draw','--virtual-time-budget=8000',
                    '--print-to-pdf='+destino,'file://'+html_path.replace(' ','%20')],
                   check=True, capture_output=True)
    return destino

if __name__ == '__main__':
    nome = 'Orchestra-Apresentacao-do-Prototipo'
    p1 = gera_pptx(os.path.join(BASE, nome+'.pptx'))
    p2 = gera_html(os.path.join(BASE, '_deck.html'))
    p3 = gera_pdf(p2, os.path.join(BASE, nome+'.pdf'))
    for f in (p1,p3): print(os.path.basename(f), os.path.getsize(f)//1024, 'KB')
    print(len(S), 'slides')
