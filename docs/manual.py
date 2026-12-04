# -*- coding: utf-8 -*-
"""Manual dos Primeiros passos da Orchestra — gera o PDF A4 a partir do conteúdo abaixo.

   Segue os MESMOS passos do "★ Primeiros passos" da plataforma (src/6-tutorial.js, TUT):
   um passo por página, com a trilha no alto e o passo aceso. Cada nível (associado,
   parceiro, indicado) faz um subconjunto deles; a página diz quem faz e em que ordem.
   No app, o link "Instrução completa" de cada passo abre o PDF na página dele
   (MANUAL_PAG em src/6-tutorial.js). Mudou a paginação? `python3 docs/manual.py`
   imprime o mapa novo — copie para MANUAL_PAG e publique junto.

   Gerar:  python3 docs/manual.py   →  manual/Manual-Primeiros-passos-Orchestra.pdf
   O PDF é público (quem tiver o endereço abre): nada de dado de cliente aqui.
"""
import os, subprocess, re

BASE = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(BASE)
ASSETS = os.path.join(RAIZ, 'assets')
SAIDA = os.path.join(RAIZ, 'manual', 'Manual-Primeiros-passos-Orchestra.pdf')
APP = 'orchestra-rede.vercel.app'

# paleta da Orchestra (a mesma do app)
NAVY, BRASS, BRASSL, TEAL, GREYM, GREYL, GREYBG = '2B2F42', '6E6592', 'ECE9F3', '23777E', '7F7F7F', 'D9D9D9', 'F3F2F6'

FACES = [('Montserrat','400','Montserrat-Regular.ttf'), ('Montserrat','700','Montserrat-Bold.ttf'),
         ('Montserrat Light','400','Montserrat-Light.ttf'), ('Montserrat ExtraLight','400','Montserrat-ExtraLight.ttf')]

NIVEL = {'associado':'Associado', 'parceiro':'Parceiro', 'indicado':'Indicado'}
TRILHA = {  # a ordem de cada nível, igual à do app
  'associado':['perfil','carteira','oport','agenda','projetos'],
  'parceiro': ['perfil','carteira','apresent','agenda'],
  'indicado': ['perfil','agenda'],
}

# ---------------------------------------------------------------- conteúdo
PASSOS = [
 dict(k='perfil', t='Perfil da sua empresa',
   porque='É o seu cartão de visita na rede. É pelo perfil que associados e parceiros descobrem a especialidade da sua empresa '
          'quando aparece uma oportunidade num cliente, e é ele que alimenta o mapa de especialidades da Orchestra.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Perfil da sua empresa</b>. O formulário abre dentro do próprio passo. '
        'Depois de concluído, o perfil continua editável em <b>E · Expertises</b>.',
   campos=[
     ('Logo','Botão <b>Enviar logo</b>: PNG, JPG ou SVG. Aparece no seu cartão da rede e no mapa de especialidades. '
      'Sem logo agora, siga em frente: fica uma provisória, marcada como tal, e você troca depois.'),
     ('O que a sua empresa faz','Uma frase curta, como você se apresentaria numa reunião da rede. <b>Obrigatório.</b>'),
     ('Especialidades','As áreas em que vocês atuam, separadas por vírgula (ex.: Gestão de pessoas, Processos, Tributário). '
      'São as palavras que a rede usa para encontrar vocês. <b>Obrigatório.</b>'),
     ('Cidade e site','Onde a empresa está e o endereço do site (com https://).'),
     ('Contato principal','Nome, cargo, e-mail e telefone de quem responde pela empresa na rede. Use o celular com DDD: '
      'é por ele que chegam os avisos de WhatsApp quando a pessoa não tem celular na própria conta.'),
   ],
   pronto='Ao clicar em <b>Salvar e concluir o passo</b>. O passo ganha ✓ com a data e libera <b>E · Expertises</b> e <b>L · Estrutura</b> no menu.',
   cuidado='Especialidade genérica demais (“consultoria”, “gestão”) não ajuda ninguém a encontrar vocês. Prefira o nome do serviço '
           'como o cliente o pediria. E mantenha o perfil vivo: mudou o contato, atualize em Expertises.'),
 dict(k='carteira', t='Sua carteira de clientes',
   porque='Com as carteiras de todos cruzadas pelo CNPJ, a coordenação enxerga os clientes em comum e as oportunidades de sinergia: '
          'onde a rede já está presente, quem pode apresentar quem. Entram só nome, CNPJ, tipo e situação, <b>nunca valores ou contratos</b>.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Sua carteira</b> → botões <b>Abrir minha carteira</b> ou <b>⇪ Importar planilha</b>. '
        'Depois, a carteira fica em <b>C · Banco de dados</b>.',
   campos=[
     ('Um a um','<b>Abrir minha carteira</b> → bloco <b>Adicionar cliente</b>: nome, CNPJ, tipo e situação → <b>Adicionar</b>. '
      'O CNPJ é conferido na hora. O × na linha remove o cliente.'),
     ('Pela planilha','<b>⇪ Importar planilha</b> (Excel ou CSV, uma linha por cliente, com cabeçalho). O assistente tem quatro etapas: '
      '<b>Arquivo → Colunas → Revisão → Concluído</b>. Também dá para colar as células direto da planilha.'),
     ('Colunas','Indique qual coluna é o nome, qual é o CNPJ e qual é o tipo. Coluna sem uso fica de fora.'),
     ('Revisão','Mostra cada linha antes de gravar; as com erro (CNPJ inválido, nome vazio) aparecem marcadas e podem ser baixadas para corrigir. '
      'Depois de importar, <b>Desfazer importação</b> apaga o lote inteiro.'),
     ('Situação','<b>Associado</b>: cadastre os clientes <b>ativos</b>. <b>Parceiro</b>: marque também os <b>inativos</b> e os '
      '<b>em prospecção</b>, para a rede saber onde você já está chegando.'),
   ],
   pronto='Com pelo menos <b>1 cliente ativo</b> cadastrado, o botão <b>Minha carteira está completa</b> se acende. '
          'Ao clicar, o passo ganha ✓ e libera <b>C · Banco de dados</b>.',
   cuidado='A carteira só serve se estiver inteira: um cliente esquecido é uma sinergia que ninguém vai ver. '
           'Prefira importar a planilha do seu CRM a digitar um por um. E confira o CNPJ: é ele, não o nome, que cruza as carteiras.'),
 dict(k='oport', t='Sua primeira oportunidade',
   porque='Oportunidade é a necessidade que você enxerga num cliente seu e que <b>outro membro</b> pode atender. '
          'Ela circula entre os associados, vira notícia (e-mail e WhatsApp) e entra na pauta do próximo encontro mensal. '
          'É o motor de negócios da rede.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Sua primeira oportunidade</b> → <b>Registrar oportunidade</b>. '
        'Depois, as oportunidades ficam em <b>A · Novidades e Oportunidades</b>.',
   campos=[
     ('O que foi identificado','Uma linha que diga a necessidade. Ex.: “Reestruturar a área comercial após a troca do diretor”.'),
     ('Cliente e CNPJ','Escolha o cliente na lista: o CNPJ vem junto. Cliente fora da lista? Digite o nome e o CNPJ.'),
     ('Especialidade necessária','O que o cliente precisa. Ao digitar, o app mostra quem da rede tem essa especialidade e já marca essas empresas.'),
     ('Valor estimado','Se souber, em reais. Ajuda a coordenação a priorizar; pode ficar em branco.'),
     ('Contexto','Como surgiu, quem é o interlocutor, qual é a dor. É o que permite ao outro membro decidir se assume.'),
     ('Compartilhar com','<b>Todos os associados</b> (fica aberta até alguém assumir) ou <b>membros específicos</b>.'),
   ],
   pronto='Depois de registrar, clique em <b>Concluir o passo</b>. Se você não tem nenhuma oportunidade agora, '
          '<b>Não tenho nenhuma agora</b> também conclui o passo; registre a primeira quando aparecer.',
   cuidado='Não exponha o que o cliente pediu em sigilo. Descreva a necessidade, não os números do cliente. '
           'E escolha “membros específicos” quando a oportunidade só faz sentido para uma ou duas empresas.'),
 dict(k='apresent', t='Apresente-se à comunidade',
   porque='O parceiro entra na rede se apresentando. A apresentação vai para as Novidades e é avisada por e-mail e no grupo de WhatsApp da Orchestra: '
          'é a primeira vez que os associados ouvem falar de vocês.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Apresente-se à comunidade</b>. O texto abre dentro do próprio passo.',
   campos=[
     ('Texto da apresentação','Já vem montado com o seu perfil: empresa, cidade, especialidades e o que fazem. Leia e ajuste do seu jeito: '
      'quem são, que tipo de cliente atendem, como gostam de trabalhar em parceria.'),
     ('Publicar e concluir','Publica nas Novidades, dispara os avisos e conclui o passo.'),
   ],
   pronto='Ao clicar em <b>Publicar e concluir</b>. O passo ganha ✓ e a apresentação aparece em <b>A · Novidades e Oportunidades</b>.',
   cuidado='A apresentação vai para toda a rede de uma vez, e não dá para desfazer o aviso. Releia antes de publicar. '
           'Por isso faça o <b>Perfil</b> primeiro: o texto pronto sai dele.'),
 dict(k='agenda', t='Agenda Orchestra',
   porque='A rede acontece nos encontros: o encontro mensal segue uma pauta padrão, o happy hour é informal e o Planejamento Estratégico '
          'acontece uma vez por ano. Confirmar presença é o que permite à coordenação reservar lugar e montar a pauta.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Agenda Orchestra</b>. Depois, todas as datas ficam em <b>B · Agenda Orchestra</b>, '
        'com o bloco <b>Status dos próximos encontros</b> no alto.',
   campos=[
     ('A lista','O próximo encontro de cada tipo (mensal, happy hour) e os eventos regulares dos próximos 60 dias para os quais você está convidado.'),
     ('Confirmar presença','Em cada encontro a que você vai, clique em <b>Confirmar presença</b>: o botão vira <b>✓ Vou</b>. Clique de novo para desfazer. '
      'Não vai? Na Agenda dá para responder “não vou” com o motivo.'),
     ('A confirmação é pessoal','Cada pessoa da empresa confirma a própria presença. A empresa conta como presente se ao menos uma pessoa dela vai.'),
     ('Levar para a sua agenda','Em <b>B · Agenda Orchestra</b>, o botão <b>Levar para minha agenda</b> coloca os encontros no Google, Outlook ou Apple, '
      'e eles se atualizam sozinhos quando uma data muda.'),
   ],
   pronto='Com pelo menos uma presença confirmada, clique em <b>Concluir o passo</b>.',
   cuidado='Quem ainda não respondeu recebe um lembrete pelo WhatsApp antes de cada encontro e, às segundas, a lista dos próximos. '
           'O link da mensagem abre direto na confirmação. Responder, mesmo que seja “não vou”, para os lembretes.'
           + ' Associados também participam do Planejamento Estratégico anual (1,5 dia, presencial).'),
 dict(k='projetos', t='Seus projetos na órbita Orchestra',
   porque='Projeto na órbita Orchestra é o contrato fechado entre membros da rede. Quem lidera cadastra e atualiza os marcos, '
          'e é por eles que a rede acompanha o andamento. Os marcos são sincronizados com o PAA Quattrus.',
   onde='Menu <b>★ Primeiros passos</b> → passo <b>Seus projetos na órbita Orchestra</b>. Depois, ficam em <b>K · Status dos projetos</b>.',
   campos=[
     ('A lista','Os projetos de que a sua empresa participa, com o farol do status e o número de marcos. “Você é o líder” aparece em destaque.'),
     ('Conferir marcos','Se você é o líder, abra o projeto e confira datas e entregas. Faltou algum marco? Dentro do projeto, <b>✦ Extrair da proposta</b> '
      'lê a proposta e sugere os marcos.'),
     ('Ver','Se não é o líder, abra só para conhecer o projeto.'),
     ('Sem projetos ainda','Normal no começo. Quando um contrato for fechado com você, ele aparece aqui e em K · Status dos projetos.'),
   ],
   pronto='Clique em <b>Marcos conferidos, concluir</b> (ou <b>Entendi, concluir</b>, se ainda não houver projetos). '
          'É o último passo do associado: o menu inteiro se abre, e a integração vira notícia para a rede.',
   cuidado='Marco atrasado e sem atualização acende o farol do projeto para toda a rede. Atualize quando a data mudar, '
           'não depois que ela passou.'),
]
PK = {p['k']: p for p in PASSOS}

DEPOIS = [
 ('Agenda e confirmações','<b>B · Agenda Orchestra</b>: todas as datas, a confirmação de cada encontro e o link para levar a agenda ao seu calendário.'),
 ('Novidades e Oportunidades','<b>A</b>: a revista da rede, as oportunidades abertas e o que cada membro publicou.'),
 ('Atualização mensal','Todo mês a plataforma pede a atualização da sua empresa (carteira, oportunidades, projetos) até a data indicada no aviso do alto da tela. '
  'Atrasada, ela segura parte do menu até ser feita.'),
 ('Pendências','O botão <b>Pendências</b>, no alto da tela, reúne o que espera por você: confirmações de presença, avisos de troca de data, atualização mensal.'),
 ('Sugestões do app','<b>Sugerir melhoria</b>, no alto: a ideia vai direto para a coordenação.'),
]

# ---------------------------------------------------------------- HTML
def css():
    faces = '\n'.join("@font-face{font-family:'%s';font-weight:%s;src:url('file:///Users/jorgeesuffert/Library/Fonts/%s') format('truetype')}"
                      % f for f in FACES)
    return faces + """
@page{size:21cm 29.7cm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Montserrat';color:#%(NAVY)s;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{padding:1.5cm 1.9cm 1.1cm;break-before:page}
.pg:first-child{break-before:auto}
h1{font-size:21pt;font-weight:700;line-height:1.12;margin-bottom:.2cm}
h2{font-size:15pt;font-weight:700;line-height:1.2;margin:.75cm 0 .22cm}
h3{font-size:9.5pt;font-weight:700;color:#%(TEAL)s;letter-spacing:.14em;text-transform:uppercase;margin:.38cm 0 .12cm}
p,li{font-family:'Montserrat Light';font-size:9.8pt;line-height:1.5;color:#2f3446}
p+p{margin-top:.22cm}
b{font-family:'Montserrat';font-weight:700;color:#%(NAVY)s}
a{color:#%(TEAL)s;text-decoration:none}
.capa{position:relative;height:29.7cm;background:#%(NAVY)s;padding:0}
.capa .faixa{position:absolute;left:0;top:0;width:.5cm;height:100%%;background:#%(BRASS)s}
.capa .logoc{position:absolute;left:2.6cm;top:2.6cm;width:5.4cm}
.capa .bloco{position:absolute;left:2.6cm;top:8.4cm;width:15cm}
.capa h1{color:#fff;font-size:34pt}
.capa b{color:#fff}
.capa .et{font-family:'Montserrat ExtraLight';font-size:10pt;color:#B3A9D6;letter-spacing:.34em;text-transform:uppercase;margin-bottom:.2cm}
.capa .sub{font-family:'Montserrat ExtraLight';font-size:13pt;color:#D9D6E6;line-height:1.5;margin-top:.5cm}
.capa .rod{position:absolute;left:0;bottom:0;width:100%%;height:2.1cm;background:#22263A;border:0;margin:0;padding:0}
.capa .rod div{position:absolute;left:2.6cm;top:.72cm;font-family:'Montserrat ExtraLight';font-size:10.5pt;color:#B3A9D6;letter-spacing:.22em}
.topo{display:flex;align-items:flex-end;gap:.4cm;border-bottom:.06cm solid #%(BRASS)s;padding-bottom:.25cm;margin-bottom:.5cm}
.topo .sec{font-family:'Montserrat ExtraLight';font-size:9.5pt;color:#%(TEAL)s;letter-spacing:.3em;text-transform:uppercase}
.trilhas{margin:.2cm 0 .45cm}
.trilha{display:flex;align-items:center;gap:.16cm;margin-bottom:.14cm}
.trilha i{font-style:normal;font-family:'Montserrat ExtraLight';font-size:8pt;color:#%(GREYM)s;width:2.1cm;letter-spacing:.08em;text-transform:uppercase}
.trilha span{flex:1;height:.42cm;border-radius:.21cm;background:#%(GREYBG)s;color:#%(GREYM)s;font-size:7.5pt;
  display:flex;align-items:center;justify-content:center;font-weight:700;white-space:nowrap;overflow:hidden}
.trilha span.on{background:#%(BRASS)s;color:#fff}
.trilha span.ok{background:#%(GREYL)s;color:#56606b}
.trilha.fora i{opacity:.55}
.quem{font-family:'Montserrat Light';font-size:9.5pt;color:#%(GREYM)s;margin:-.15cm 0 .2cm}
.cx{background:#%(GREYBG)s;border-left:.1cm solid #%(TEAL)s;padding:.28cm .5cm;margin:.22cm 0;break-inside:avoid}
.cx.br{border-left-color:#%(BRASS)s}
.cx .r{font-weight:700;font-size:9pt;color:#%(TEAL)s;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.1cm}
.cx.br .r{color:#%(BRASS)s}
table{width:100%%;border-collapse:collapse;margin:.25cm 0}
td{font-family:'Montserrat Light';font-size:9.3pt;line-height:1.42;color:#2f3446;padding:.17cm .3cm;border-bottom:.02cm solid #%(GREYL)s;vertical-align:top}
td.k{font-family:'Montserrat';font-weight:700;color:#%(NAVY)s;width:5.2cm}
tr:nth-child(even) td{background:#fafafc}
tr{break-inside:avoid}
.sum a{display:flex;gap:.3cm;align-items:baseline;padding:.2cm 0;border-bottom:.02cm dotted #%(GREYL)s;font-family:'Montserrat Light';font-size:11pt;color:#2f3446}
.sum a b{min-width:2.4cm;color:#%(TEAL)s}
.sum a small{margin-left:auto;font-size:8.5pt;color:#%(GREYM)s}
.nota{font-family:'Montserrat ExtraLight';font-size:9.5pt;color:#%(GREYM)s;line-height:1.5;margin-top:.5cm}
.rod{border-top:.02cm solid #%(GREYL)s;margin-top:.5cm;padding-top:.2cm;font-family:'Montserrat ExtraLight';font-size:8.5pt;color:#%(GREYM)s;display:flex;justify-content:space-between}
h1,h2,h3,.topo{break-after:avoid}
""" % dict(NAVY=NAVY, BRASS=BRASS, TEAL=TEAL, GREYM=GREYM, GREYL=GREYL, GREYBG=GREYBG)

CURTO = {'perfil':'Perfil','carteira':'Carteira','oport':'Oportunidade','apresent':'Apresentação','agenda':'Agenda','projetos':'Projetos'}

def trilhas(k):
    out = []
    for nv, ordem in TRILHA.items():
        i = ordem.index(k) if k in ordem else -1
        spans = ''.join('<span class="%s">%d · %s</span>' % ('on' if j == i else ('ok' if i >= 0 and j < i else ''), j+1, CURTO[x])
                        for j, x in enumerate(ordem))
        out.append('<div class="trilha %s"><i>%s</i>%s</div>' % ('' if i >= 0 else 'fora', NIVEL[nv], spans))
    return '<div class="trilhas">%s</div>' % ''.join(out)

def quem(k):
    l = ['%s: passo %d de %d' % (NIVEL[nv], o.index(k)+1, len(o)) for nv, o in TRILHA.items() if k in o]
    return '<div class="quem">Quem faz · %s</div>' % ' · '.join(l)

def pagina(corpo, sec):
    topo = '<div class="topo"><div class="sec">%s</div><span style="flex:1"></span><img style="width:3.4cm" src="file://%s/logo-orchestra-cor.png"></div>' % (sec, ASSETS)
    return '<div class="pg">%s%s<div class="rod"><span>Manual dos Primeiros passos · Orchestra</span><span>Orchestra · Soluções de gestão</span></div></div>' % (topo, corpo)

def monta():
    pgs = ['<div class="pg capa"><div class="faixa"></div><img class="logoc" src="file://%s/logo-orchestra-branco.png">'
      '<div class="bloco"><div class="et">Manual do usuário</div><h1>Primeiros passos na Orchestra</h1>'
      '<div class="sub">Como fazer a integração da sua empresa à plataforma, passo a passo, na mesma ordem do '
      '<b>★ Primeiros passos</b> que aparece dentro dela.<br>Cada página é um passo: a trilha no alto diz onde você está.</div></div>'
      '<div class="rod"><div>Perfil · Carteira · Oportunidades · Agenda · Projetos</div></div></div>' % ASSETS]

    corpo = ['<h1>Como usar este manual</h1>',
      '<p>Ao entrar pela primeira vez, a plataforma abre no <b>★ Primeiros passos</b>: um roteiro curto, de uns 10 minutos, que cadastra a sua empresa na rede. '
      'O menu vai aparecendo à medida que você conclui cada passo; no último, ele se abre inteiro.</p>',
      '<p>Cada nível de membro faz um roteiro: o <b>associado</b> faz cinco passos, o <b>parceiro</b> quatro e o <b>indicado</b> dois. '
      'Este manual tem uma página por passo e, no alto de cada uma, as três trilhas, com o passo aceso na de quem o faz.</p>',
      '<div class="cx"><div class="r">Dentro da plataforma</div><p>Cada passo tem o bloco <b>Como fazer</b>, com o roteiro resumido, '
      'o botão <b>Mostrar onde</b>, que aponta na tela o campo ou botão a usar, e o link <b>Instrução completa</b>, que abre este manual na página do passo.</p></div>',
      '<div class="cx br"><div class="r">Antes de tudo: entrar</div><p>O acesso é por convite da coordenação. Abra o link do e-mail de convite, '
      'crie a sua senha e entre em <b>%s</b> com o seu e-mail e essa senha. Esqueceu a senha? Use <b>Esqueci a senha / primeiro acesso</b> na tela de entrada.</p></div>' % APP,
      '<h2>Sumário</h2><div class="sum">']
    for p in PASSOS:
        corpo.append('<a href="#p%s"><b>%s</b><span>%s</span><small>%s</small></a>'
                     % (p['k'], CURTO[p['k']], p['t'], ' · '.join(NIVEL[nv] for nv, o in TRILHA.items() if p['k'] in o)))
    corpo += ['<a href="#depois"><b>Depois</b><span>O dia a dia quando os passos terminam</span><small></small></a></div>',
              '<p class="nota">Este manual descreve a plataforma como ela está hoje. O que muda aparece no aviso de nova versão, no rodapé do menu.</p>']
    pgs.append(pagina('\n'.join(corpo), 'Introdução'))

    for p in PASSOS:
        corpo = ['<a id="p%s"></a>' % p['k'], trilhas(p['k']), '<h1>%s</h1>' % p['t'], quem(p['k']),
                 '<h3>Para que serve</h3><p>%s</p>' % p['porque'],
                 '<h3>Onde fica</h3><p>%s</p>' % p['onde'], '<h3>O que preencher</h3><table>']
        corpo += ['<tr><td class="k">%s</td><td>%s</td></tr>' % c for c in p['campos']]
        corpo += ['</table>', '<div class="cx"><div class="r">Como saber que terminou</div><p>%s</p></div>' % p['pronto'],
                  '<div class="cx br"><div class="r">Cuidados</div><p>%s</p></div>' % p['cuidado']]
        pgs.append(pagina('\n'.join(corpo), 'Passo · %s' % CURTO[p['k']]))

    corpo = ['<a id="depois"></a><h1>Quando os passos terminam</h1>',
             '<p>Concluído o roteiro, o menu do seu nível fica inteiro e a rotina passa a ser esta:</p><table>']
    corpo += ['<tr><td class="k">%s</td><td>%s</td></tr>' % d for d in DEPOIS]
    corpo += ['</table>', '<p class="nota">O roteiro continua disponível para consulta em <b>★ Rever os primeiros passos</b>, no rodapé do menu.</p>']
    pgs.append(pagina('\n'.join(corpo), 'Depois dos passos'))
    return ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Manual dos Primeiros passos · Orchestra</title>'
            '<style>%s</style></head><body>%s</body></html>' % (css(), '\n'.join(pgs)))

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
if __name__ == '__main__':
    hp = os.path.join(BASE, '_manual.html')
    open(hp, 'w', encoding='utf-8').write(monta())
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
                    '--no-pdf-header-footer', '--generate-pdf-document-outline', '--run-all-compositor-stages-before-draw',
                    '--virtual-time-budget=8000', '--print-to-pdf=' + SAIDA, 'file://' + hp.replace(' ', '%20')],
                   check=True, capture_output=True)
    print(os.path.basename(SAIDA), os.path.getsize(SAIDA)//1024, 'KB')
    try:   # mapa passo → página, para MANUAL_PAG
        import fitz
        d = fitz.open(SAIDA); mapa = {}
        for i, pg in enumerate(d, 1):
            m = re.search(r'PASSO·(\w+)', re.sub(r'\s', '', pg.get_text()[:300]).upper())
            if m:
                k = {v.upper(): k for k, v in CURTO.items()}.get(m.group(1).replace('ASSOCIADO','').replace('1','').split('1')[0])
                if k and k not in mapa: mapa[k] = i
        print('MANUAL_PAG =', mapa)
    except ImportError:
        print('(sem PyMuPDF: confira as páginas à mão)')
