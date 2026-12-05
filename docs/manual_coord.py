# -*- coding: utf-8 -*-
"""Manual dos Primeiros passos da COORDENAÇÃO — o plano de implantação (13 passos).

   Segue os mesmos passos de src/8q-tutorial-coord.js (TUT_COORD): um passo por página,
   com a trilha dos 13 no alto e o passo aceso. No app, o link "Instrução completa" de
   cada passo abre o PDF na página dele (MANUAL_COORD_PAG em src/8q-tutorial-coord.js).
   Mudou a paginação? `python3 docs/manual_coord.py` imprime o mapa novo — copie para
   MANUAL_COORD_PAG e publique junto.

   Usa o mesmo visual de docs/manual.py (importa o CSS de lá).
   Gerar:  python3 docs/manual_coord.py  →  manual/Manual-Coordenacao-Orchestra.pdf
   O PDF é público (quem tiver o endereço abre): nada de dado de cliente aqui.
"""
import os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import manual as M

SAIDA = os.path.join(M.RAIZ, 'manual', 'Manual-Coordenacao-Orchestra.pdf')
ROD = 'Manual da coordenação · Orchestra'

def T(nome, tipo, como):   # tarefa: tipo 'auto' | 'manual' | 'fora'
    return (nome, tipo, como)

PASSOS = [
 dict(k='base', c='Base', t='Montagem da base', sem='Passo 1 · Semana 1', datas='19 a 23/10/2026',
   porque='Deixar os acessos e o login prontos antes de qualquer pessoa de fora entrar. Neste passo nada ainda é aberto aos associados: '
          'é a coordenação conferindo quem vê o quê e entrando com o próprio e-mail.',
   onde='<b>Administração → Configuração</b>, bloco <b>Acesso por nível</b> (a matriz). As contas ficam em <b>Sua conta</b> (o seu nome, no alto da tela) '
        '→ <b>Contas e acessos</b>.',
   tarefas=[
     T('Matriz de acesso confirmada','manual','Em <b>Acesso por nível</b>, percorra cada módulo (A a L) e os recursos finos (oportunidades, valores dos projetos, '
       'Planejamento Estratégico, postar novidades) e confira o que associado, parceiro e indicado veem. Conferido, marque a tarefa.'),
     T('Login por pessoa e banco central funcionando','fora','Cada pessoa da coordenação entra com o próprio e-mail e senha. O selo da nuvem, ao lado do seu nome, '
       'mostra que o que você faz é salvo no banco central. Funcionando, marque a tarefa.'),
   ],
   pronto='A coordenação entra com o próprio e-mail e a matriz de acesso está confirmada.',
   cuidado='Mudar a matriz depois que os membros entram muda na hora o que cada um vê. Feche aqui, com calma, o que é de associado e o que é só da coordenação '
           '(valores de projeto, por exemplo).'),
 dict(k='associados', c='Associados', t='Associados envolvidos', sem='Passo 2 · Semana 2', datas='26 a 30/10/2026',
   porque='Saber quem faz parte da primeira leva e deixar cada empresa pronta para entrar: com perfil, especialidades e uma conta de acesso. '
          'É daqui que sai o mapa de especialidades e as lacunas da rede.',
   onde='<b>E · Expertises</b> (empresas e perfis) e <b>Sua conta → Contas e acessos</b> (os usuários de cada empresa).',
   tarefas=[
     T('Associados da primeira leva cadastrados','auto','Em <b>E · Expertises</b>, cadastre cada empresa associada. A tarefa fica pronta com pelo menos 2 e mostra quais estão lá.'),
     T('Perfil completo: especialidades, logo e contato com e-mail','auto','Abra cada empresa e preencha especialidades, logo e o contato principal com e-mail. '
       'A linha da tarefa diz quem está incompleto e o que falta.'),
     T('Usuário de acesso para cada empresa','auto','Em <b>Contas e acessos</b>, crie ao menos um usuário por empresa, ligado a ela, com o celular (WhatsApp). '
       'A tarefa lista as empresas sem usuário.'),
     T('Termo de adesão e LGPD revisados pelo Jurídico','fora','Fora do app: o Jurídico revisa o termo de adesão e a regra de uso dos dados. Revisado, marque a tarefa.'),
   ],
   pronto='Todos os associados aparecem em Expertises e o mapa de especialidades mostra as lacunas da rede.',
   cuidado='O celular do usuário é por onde chegam as mensagens automáticas da agenda. Usuário sem celular não recebe lembrete; '
           'confira a coluna <b>Celular (WhatsApp)</b> em Contas e acessos.'),
 dict(k='calendario', c='Calendário', t='Calendário de encontros', sem='Passo 3 · Semana 3', datas='02 a 06/11/2026',
   porque='Colocar o ano inteiro de encontros na agenda, com a confirmação de presença aberta: o encontro mensal, os happy hours e o Planejamento Estratégico.',
   onde='<b>B · Agenda Orchestra</b>, botões <b>⚙ Padrões</b> (o que se repete) e <b>+ Encontro</b> (data avulsa). A pauta padrão fica em '
        '<b>Configuração → Pauta padrão do encontro mensal</b>.',
   tarefas=[
     T('Planejamento Estratégico do próximo ano marcado','auto','<b>+ Encontro</b> do tipo Planejamento Estratégico, com data no ano que vem e local.'),
     T('6 happy hours nos próximos 12 meses (3 SP, 3 POA)','auto','Use o padrão de happy hour em <b>⚙ Padrões</b>, alternando São Paulo e Porto Alegre. A tarefa conta quantos há em cada cidade.'),
     T('12 encontros mensais nos próximos 12 meses','auto','No próprio passo, <b>Gerar sugestão do calendário</b> cria os encontros pelos padrões (mensal na última terça, happy hours, PE). '
       'Depois ajuste datas e locais na agenda.'),
     T('Pauta padrão do encontro mensal revisada','manual','Em <b>Configuração</b>, revise os blocos e os tempos da pauta padrão. Ela vale para todos os encontros mensais.'),
     T('Confirmação de presença aberta no próximo encontro','auto','Fica pronta sozinha quando há um encontro futuro com confirmação; a linha mostra quantos já confirmaram.'),
   ],
   pronto='A agenda do ano está na plataforma e o próximo encontro já recebe confirmações.',
   cuidado='Mudar a data de um encontro já confirmado avisa quem confirmou. Gere o calendário, revise e só então divulgue. '
           'Os lembretes de WhatsApp só saem com <b>Mensagens automáticas</b> ligadas.'),
 dict(k='noticias', c='Notícias', t='Montagem que permite consumir as notícias', sem='Passo 4 · Semana 4', datas='09 a 13/11/2026',
   porque='Pôr a <b>Em sintonia</b> no ar, com cada notícia indo por e-mail e WhatsApp. Ao fim deste passo, os associados entram na plataforma.',
   onde='<b>Configuração</b>: blocos <b>Compartilhamento automático</b> (grupo de WhatsApp e lista de e-mail) e <b>Disparador de e-mail</b>. '
        'As notícias se publicam em <b>A · Novidades e Oportunidades → Postar novidade</b>.',
   tarefas=[
     T('Grupo de WhatsApp e lista de e-mail configurados','auto','Em <b>Compartilhamento automático</b>, informe o nome do grupo e a lista de e-mail.'),
     T('Disparador de e-mail ativo','auto','Em <b>Disparador de e-mail</b>, cadastre o provedor e o remetente. A senha do provedor é digitada só no painel, por quem cuida dele.'),
     T('Primeiras notícias: boas-vindas, estrutura e calendário','auto','O botão <b>Abrir</b> leva a Novidades com a nova notícia aberta. A tarefa conta as notícias da coordenação desde o início da implantação (3).'),
     T('Acesso liberado aos associados','fora','Envie o convite com o link a cada associado (em <b>Contas e acessos</b>). Enviado, marque a tarefa.'),
   ],
   pronto='Os associados entram com o próprio e-mail, leem a revista e recebem as notícias no e-mail e no WhatsApp.',
   cuidado='Publicar uma notícia dispara e-mail e WhatsApp para a lista inteira, e o aviso não se desfaz. Teste o disparador antes das notícias de boas-vindas. '
           'A partir daqui, cada passo aprovado vira notícia de “construção da plataforma”.'),
 dict(k='carteira', c='Carteira', t='Carteira de clientes', sem='Passo 5 · Semana 5', datas='16 a 20/11/2026',
   porque='Cada associado compartilha a carteira de clientes ativos (nome, CNPJ, tipo). Cruzadas pelo CNPJ, as carteiras mostram os clientes em comum e as sinergias.',
   onde='<b>C · Banco de dados</b>. Cada associado faz a própria carteira no passo <b>Sua carteira</b> dos primeiros passos dele.',
   tarefas=[
     T('Modelo de planilha enviado aos associados','fora','Envie o modelo (uma linha por cliente: nome, CNPJ, tipo). Enviado, marque a tarefa.'),
     T('Associados com carteira de clientes ativos','auto','Fica pronta quando todo associado tem ao menos um cliente ativo; a linha lista quem falta. '
       'Cobre quem falta pelo WhatsApp ou no encontro.'),
   ],
   pronto='Todos os associados com a carteira de clientes ativos.',
   cuidado='A carteira leva só nome, CNPJ, tipo e situação: <b>nunca valores ou contratos</b>. Reforce isso no convite. '
           'Quem importou a planilha errada pode usar <b>Desfazer importação</b>.'),
 dict(k='oportunidades', c='Oportunidades', t='Oportunidades', sem='Passo 6 · Semana 6', datas='23 a 27/11/2026',
   porque='Os associados passam a registrar e encaminhar oportunidades entre si. É o motor de negócios da rede: cada oportunidade vira notícia e entra na pauta do encontro mensal.',
   onde='<b>A · Novidades e Oportunidades</b>, metade direita.',
   tarefas=[
     T('Ao menos uma oportunidade por associado','auto','A linha mostra quantos já registraram e quem falta. Quem não tem nenhuma agora pode concluir o próprio passo com “Não tenho nenhuma agora”, '
       'mas a tarefa da coordenação só fecha com uma oportunidade de cada.'),
   ],
   pronto='Ao menos uma oportunidade registrada por associado.',
   cuidado='Oportunidade não é venda própria: é a necessidade que o associado enxerga num cliente dele e que <b>outro</b> membro atende. '
           'Use o encontro mensal para mostrar dois ou três bons exemplos.'),
 dict(k='prospeccao', c='Prospecção', t='Prospecção e networking', sem='Passo 7 · Semana 7', datas='30/11 a 04/12/2026',
   porque='O funil de prospecção da Orchestra, com o relato de evolução de cada lead. Cada prospecção leva o contato para o Networking.',
   onde='<b>G · Prospecção</b> (e <b>D · Networking</b>, para os contatos).',
   tarefas=[
     T('Prospecções em curso cadastradas','auto','Cadastre as prospecções abertas, com a frente, os membros envolvidos e o contato.'),
     T('Todas as prospecções abertas com relato de evolução','auto','Abra cada prospecção e registre como ela está. A linha lista as que estão sem relato.'),
   ],
   pronto='Prospecções em curso cadastradas, cada uma com relato.',
   cuidado='Mudar a etapa de uma prospecção vira notícia para os associados. Escreva o relato pensando que a rede vai ler.'),
 dict(k='projetos', c='Projetos', t='Projetos e contratos', sem='Passo 8 · Semana 8', datas='07 a 11/12/2026',
   porque='Os projetos da órbita Orchestra no PAA, com líder, marcos e o contato do contratante, que recebe a pesquisa NPS.',
   onde='<b>K · Status dos projetos</b> (e <b>J · Contratos</b>). A ligação com o PAA fica em <b>Configuração → PAA Quattrus</b>.',
   tarefas=[
     T('Projetos ativos com líder e marcos','auto','Abra cada projeto ativo e confira líder e marcos. <b>✦ Extrair da proposta</b> sugere os marcos a partir da proposta.'),
     T('Contato do contratante cadastrado (NPS)','auto','Em cada projeto, informe nome e e-mail de quem contratou. A linha lista os projetos sem contato.'),
   ],
   pronto='Projetos vigentes com marcos e líder.',
   cuidado='O líder é quem mantém os marcos em dia; combine isso com ele. Marco vencido sem atualização acende o farol do projeto para toda a rede.'),
 dict(k='mensal', c='Mensal', t='Atualização mensal', sem='Passo 9 · Semana 9', datas='14 a 18/12/2026',
   porque='O formulário mensal por tipo de membro, com os avisos dos dias de envio e de corte e as pendências que aparecem ao entrar.',
   onde='<b>Administração → Atualização mensal</b>: blocos <b>Formulário por tipo</b> e <b>Regras do ciclo</b>. A condução do encontro fica no próprio encontro, na <b>B · Agenda Orchestra</b>.',
   tarefas=[
     T('Dias de envio e de corte definidos','auto','Em <b>Regras do ciclo</b>, escolha o dia em que o formulário abre e o dia de corte.'),
     T('Encontro mensal conduzido pela plataforma','manual','No encontro de dezembro, abra-o na agenda e use a pauta, a lista de presença e a avaliação. Feito, marque a tarefa.'),
   ],
   pronto='Encontro de dezembro conduzido pela plataforma.',
   cuidado='Atualização atrasada segura parte do menu do membro até ele fazer. Avise antes do primeiro corte, para ninguém ser pego de surpresa. '
           '<b>Depois deste passo vem a pausa de fim de ano</b>; o passo 10 começa em janeiro.'),
 dict(k='estrutura', c='Estrutura', t='Estrutura da Orchestra', sem='Passo 10 · Semana 10', datas='11 a 15/01/2027',
   porque='Definir quem conduz a Orchestra: o Maestro, as áreas e os indicadores de cada área.',
   onde='<b>L · Estrutura da Orchestra</b>.',
   tarefas=[
     T('Maestro com responsável definido','auto','No quadro do Maestro, escolha a pessoa responsável.'),
     T('Áreas com responsável (ou assumidas como vagas)','auto','Defina o responsável de cada área. Se alguma vai ficar vaga por um tempo, marque <b>manter as áreas vagas por enquanto</b>.'),
     T('Indicadores com meta em todas as áreas','auto','Até 5 indicadores por área, todos com meta. A linha lista as áreas que faltam.'),
   ],
   pronto='A Estrutura da Orchestra aparece na plataforma com os nomes de verdade.',
   cuidado='Indicador sem dono não anda. Prefira poucos indicadores com meta clara a muitos sem dado: no passo 13 todos precisam ter valor.'),
 dict(k='parceiros', c='Parceiros', t='Parceiros e indicados', sem='Passo 11 · Semana 11', datas='18 a 22/01/2027',
   porque='Parceiros e indicados entram, com as prospecções e os projetos de que participam.',
   onde='<b>Configuração → Integração dos membros</b> (andamento dos primeiros passos de cada um) e <b>Contas e acessos</b> (convites).',
   tarefas=[
     T('Parceiros e indicados com primeiros passos concluídos','auto','Convide cada um em <b>Contas e acessos</b>. A linha mostra quantos concluíram e quem ainda está em integração. '
       'O manual dos Primeiros passos dos membros ajuda a orientar quem trava.'),
   ],
   pronto='Parceiros e indicados com acesso e primeiros passos concluídos.',
   cuidado='O parceiro se apresenta à comunidade num dos passos dele, e a apresentação vai para toda a rede. Vale conversar antes com quem está entrando.'),
 dict(k='campanhas', c='Campanhas', t='Campanhas e eventos', sem='Passo 12 · Semana 12', datas='25 a 29/01/2027',
   porque='As campanhas e os eventos do ano cadastrados, com as peças postadas.',
   onde='<b>H · Campanhas</b> (com o mapa das campanhas e as peças postadas) e <b>I · Eventos</b>.',
   tarefas=[
     T('Campanhas do ano cadastradas','auto','Cadastre as campanhas em curso ou planejadas, com início e fim.'),
     T('Eventos futuros com timeline','auto','Cadastre os eventos do ano com a timeline de preparação.'),
   ],
   pronto='Campanhas e eventos do ano na plataforma.',
   cuidado='Campanha sem data de fim fica “em curso” para sempre e confunde os resultados. Feche as que terminaram.'),
 dict(k='resultados', c='Resultados', t='Resultados e painéis', sem='Passo 13 · Semana 13', datas='01 a 05/02/2027',
   porque='Os resultados da rede e o painel particular de cada associado com dados reais. É o fechamento da implantação: a partir daqui a rede roda o ciclo sozinha.',
   onde='<b>L · Estrutura da Orchestra</b> (indicadores), <b>F · Resultados</b> e <b>Administração → Painéis dos associados</b>.',
   tarefas=[
     T('Indicadores das áreas com dado','auto','Todos os indicadores precisam ter valor. A linha diz quantos estão em branco e em que áreas.'),
     T('Cada associado conferiu o seu painel','manual','Peça a cada associado que abra <b>Meu painel</b> e confira os números. Conferido por todos, marque a tarefa.'),
   ],
   pronto='Cada associado vê o seu painel.',
   cuidado='Número errado no painel derruba a confiança na plataforma inteira. Corrija a origem do dado, não o painel.'),
]

DEPOIS = [
 ('Toda semana','<b>Pendências</b> no alto da tela; prospecções e projetos com relato e marcos em dia.'),
 ('Todo mês','Encontro mensal conduzido pela plataforma; <b>Atualização mensal</b> dos membros acompanhada até o corte.'),
 ('Mensagens automáticas','Em <b>Administração → Mensagens automáticas</b>: a confirmação de cada encontro e o reforço semanal saem pelo WhatsApp do sistema; '
  'a <b>Prévia e histórico</b> mostra quem receberia e o que saiu.'),
 ('Sugestões do app','<b>Administração → Sugestões do app</b>: o que os membros pediram.'),
 ('Uma vez por ano','O Planejamento Estratégico e o calendário do ano seguinte (Agenda → ⚙ Padrões).'),
]

CSS_EXTRA = """
.trilha13{margin:.15cm 0 .35cm}
.trilha13 .ln{display:flex;gap:.1cm;margin-bottom:.1cm}
.trilha13 span{flex:1;height:.46cm;border-radius:.23cm;background:#%(GREYBG)s;color:#%(GREYM)s;font-size:6.8pt;font-weight:700;
  display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden}
.trilha13 span.on{background:#%(BRASS)s;color:#fff}
.trilha13 span.ok{background:#%(GREYL)s;color:#56606b}
.trilha13 span.pausa{flex:.35;background:none;color:#%(GREYM)s;font-weight:400}

.sum a{padding:.13cm 0;font-size:10pt}
td.tp{width:2.1cm;font-family:'Montserrat';font-size:7.5pt;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
td.tp.auto{color:#%(TEAL)s} td.tp.manual,td.tp.fora{color:#%(BRASS)s}
""" % dict(GREYBG=M.GREYBG, GREYM=M.GREYM, GREYL=M.GREYL, BRASS=M.BRASS, TEAL=M.TEAL)

TIPO = {'auto':'automático', 'manual':'manual', 'fora':'manual · fora do app'}

def trilha(i):
    def sp(j):
        cls = 'on' if j == i else ('ok' if j < i else '')
        return '<span class="%s">%d · %s</span>' % (cls, j+1, PASSOS[j]['c'])
    l1 = ''.join(sp(j) for j in range(0, 7))
    l2 = ''.join(sp(j) for j in range(7, 9)) + '<span class="pausa">pausa</span>' + ''.join(sp(j) for j in range(9, 13))
    return '<div class="trilha13"><div class="ln">%s</div><div class="ln">%s</div></div>' % (l1, l2)

def pagina(corpo, sec):
    topo = '<div class="topo"><div class="sec">%s</div><span style="flex:1"></span><img style="width:3.4cm" src="file://%s/logo-orchestra-cor.png"></div>' % (sec, M.ASSETS)
    return '<div class="pg">%s%s<div class="rod"><span>%s</span><span>Orchestra · Soluções de gestão</span></div></div>' % (topo, corpo, ROD)

def monta():
    pgs = ['<div class="pg capa"><div class="faixa"></div><img class="logoc" src="file://%s/logo-orchestra-branco.png">'
      '<div class="bloco"><div class="et">Manual da coordenação</div><h1>Implantação da Orchestra</h1>'
      '<div class="sub">Os 13 passos dos <b>★ Primeiros passos da coordenação</b>, um por semana, cada um aprovado num check de 45 minutos.'
      '<br>Cada página é um passo: a trilha no alto diz onde a implantação está.</div></div>'
      '<div class="rod"><div>Base · Associados · Agenda · Notícias · Carteira · … · Resultados</div></div></div>' % M.ASSETS]

    corpo = ['<h1>Como a implantação funciona</h1>',
      '<p>Só a coordenação (nível <b>admin</b>) vê este roteiro, em <b>Administração → ★ Primeiros passos</b>. São <b>13 passos, um por semana</b>, '
      'com uma pausa de fim de ano entre o 9 e o 10. Os quatro primeiros montam a casa; ao fim do passo 4 os associados entram.</p>',
      '<div class="cx"><div class="r">As tarefas</div><p>Cada passo tem uma lista de tarefas. As <b>automáticas</b> se conferem sozinhas pelo que está cadastrado '
      'e mostram, embaixo, o que falta (quem está sem perfil, quantos encontros há…). As <b>manuais</b> dependem de algo que o app não enxerga: '
      'marque a caixa quando estiver pronto. O botão <b>Abrir</b> leva à tela da tarefa.</p></div>',
      '<div class="cx br"><div class="r">O check de 45 minutos (sexta)</div><p>Cada passo fecha num check com pauta fixa: '
      '<b>demonstração do passo</b> (15 min) · <b>pendências do anterior</b> (10) · <b>decisões</b> (10) · <b>próximo passo</b> (10). '
      'No passo atual, <b>Registrar o check de 45 min</b> abre o registro. <b>Aprovar o passo</b> libera o seguinte; <b>Não fechou</b> mantém o passo para a semana seguinte. '
      'O registro pode ser aberto e corrigido depois. A partir do passo 4, cada passo aprovado vira notícia para a rede.</p></div>',
      '<p>Dentro de cada passo, o link <b>📘 Instrução completa</b> abre este manual na página dele.</p>',
      '<h2>Sumário</h2><div class="sum">']
    for i, p in enumerate(PASSOS):
        corpo.append('<a href="#p%s"><b>Passo %d</b><span>%s</span><small>%s</small></a>' % (p['k'], i+1, p['t'], p['datas']))
    corpo += ['<a href="#depois"><b>Depois</b><span>A rotina da coordenação</span><small></small></a></div>']
    pgs.append(pagina('\n'.join(corpo), 'Introdução'))

    for i, p in enumerate(PASSOS):
        corpo = ['<a id="p%s"></a>' % p['k'], trilha(i), '<h1>%s</h1>' % p['t'],
                 '<div class="quem">%s · %s · check na sexta</div>' % (p['sem'], p['datas']),
                 '<h3>Para que serve</h3><p>%s</p>' % p['porque'],
                 '<h3>Onde fica</h3><p>%s</p>' % p['onde'], '<h3>As tarefas</h3><table>']
        corpo += ['<tr><td class="k">%s</td><td class="tp %s">%s</td><td>%s</td></tr>' % (n, tp, TIPO[tp], como) for n, tp, como in p['tarefas']]
        corpo += ['</table>', '<div class="cx"><div class="r">Como saber que terminou</div><p><b>Pronto quando:</b> %s '
                  'Com as tarefas prontas, registre o check de 45 min e clique em <b>Aprovar o passo</b>.</p></div>' % p['pronto'],
                  '<div class="cx br"><div class="r">Cuidados</div><p>%s</p></div>' % p['cuidado']]
        pgs.append(pagina('\n'.join(corpo), 'Passo %d · %s' % (i+1, p['c'])))

    corpo = ['<a id="depois"></a><h1>Depois da implantação</h1>',
             '<p>Com os 13 passos aprovados, a rede fecha o primeiro ciclo completo sozinha. A rotina da coordenação passa a ser esta:</p><table>']
    corpo += ['<tr><td class="k">%s</td><td>%s</td></tr>' % d for d in DEPOIS]
    corpo += ['</table>', '<p class="nota">O roteiro e os registros dos checks continuam em <b>Administração → ★ Primeiros passos</b>, para consulta.</p>']
    pgs.append(pagina('\n'.join(corpo), 'Depois da implantação'))
    return ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Manual da coordenação · Orchestra</title>'
            '<style>%s%s</style></head><body>%s</body></html>' % (M.css(), CSS_EXTRA, '\n'.join(pgs)))

if __name__ == '__main__':
    hp = os.path.join(M.BASE, '_manual_coord.html')
    open(hp, 'w', encoding='utf-8').write(monta())
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    subprocess.run([M.CHROME, '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
                    '--no-pdf-header-footer', '--generate-pdf-document-outline', '--run-all-compositor-stages-before-draw',
                    '--virtual-time-budget=8000', '--print-to-pdf=' + SAIDA, 'file://' + hp.replace(' ', '%20')],
                   check=True, capture_output=True)
    print(os.path.basename(SAIDA), os.path.getsize(SAIDA)//1024, 'KB')
    try:
        import fitz
        d = fitz.open(SAIDA); mapa = {}
        print('páginas:', len(d))
        for n, pg in enumerate(d, 1):
            m = re.search(r'PASSO(\d+)·', re.sub(r'\s', '', pg.get_text()[:200]).upper())
            if m:
                k = PASSOS[int(m.group(1))-1]['k']
                if k not in mapa: mapa[k] = n
        print('MANUAL_COORD_PAG =', mapa)
    except ImportError:
        print('(sem PyMuPDF: confira as páginas à mão)')
