/* =====================================================================
   ORCHESTRA — protótipo navegável (1 arquivo)
   Estado único em S, salvo no localStorage. UI em V (não salva).
   ===================================================================== */
const LS_KEY = 'orchestra_v1';
/* modo REAL (login + banco central) é o padrão no endereço publicado; ?demo=1 abre a demonstração local */
const MODO_REAL = !/[?&]demo\b/.test(location.search) && location.protocol!=='file:';
const HOJE = (()=>{const d=new Date();d.setHours(0,0,0,0);return d;})();
const iso = d => { const x=new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
const HOJE_ISO = iso(HOJE);
const addDias = (s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
const uid = p => p + Math.random().toString(36).slice(2,8);
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MES3 = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];

/* ---------- níveis e módulos ---------- */
const NIVEIS = {
  admin:     {nome:'Administrador', cls:'t-navy',  cor:'#13233A'},
  associado: {nome:'Associado',     cls:'t-brass', cor:'#B7812E'},
  parceiro:  {nome:'Parceiro',      cls:'t-teal',  cor:'#23777E'},
  indicado:  {nome:'Indicado',      cls:'t-plum',  cor:'#7A3E78'},
};
const MODULOS = [
  {id:'novidades',  lt:'A', nome:'Novidades e Oportunidades', curto:'Novidades e Oportunidades'},
  {id:'agenda',     lt:'B', nome:'Agenda Orchestra',          curto:'Agenda Orchestra'},
  {id:'clientes',   lt:'C', nome:'Banco de dados — carteira compartilhada', curto:'Banco de dados'},
  {id:'networking', lt:'D', nome:'Networking da Orchestra',   curto:'Networking'},
  {id:'expertises', lt:'E', nome:'Expertises — a rede',       curto:'Expertises'},
  {id:'resultados', lt:'F', nome:'Resultados',                curto:'Resultados'},
  {id:'prospeccao', lt:'G', nome:'Prospecção',                curto:'Prospecção'},
  {id:'campanhas',  lt:'H', nome:'Campanhas',                 curto:'Campanhas'},
  {id:'eventos',    lt:'I', nome:'Eventos',                   curto:'Eventos'},
  {id:'contratos',  lt:'J', nome:'Contratos',                 curto:'Contratos'},
  {id:'projetos',   lt:'K', nome:'Status dos projetos',       curto:'Status dos projetos'},
  {id:'minhasprosp',lt:'G', nome:'Prospecções da minha empresa', curto:'Minhas prospecções'},
  {id:'meusprojetos',lt:'K', nome:'Projetos em que participo', curto:'Meus projetos'},
  {id:'estrutura',  lt:'L', nome:'Estrutura da Orchestra',    curto:'Estrutura'},
];
/* recursos finos dentro dos módulos (linhas extras da matriz de acesso) */
const RECURSOS = [
  {id:'r_oport',  nome:'Oportunidades (metade direita de A)'},
  {id:'r_valores',nome:'Dados dos projetos: valor, prazo e objetivo'},
  {id:'r_pe',     nome:'Planejamento Estratégico anual (Agenda Orchestra)'},
  {id:'r_postar', nome:'Postar novidades'},
];
const ACESSO_PADRAO = {
  novidades: {associado:1,parceiro:1,indicado:1},
  agenda:    {associado:1,parceiro:1,indicado:1},
  clientes:  {associado:1,parceiro:1,indicado:0},
  networking:{associado:1,parceiro:0,indicado:0},
  expertises:{associado:1,parceiro:1,indicado:1},
  resultados:{associado:1,parceiro:0,indicado:0},
  prospeccao:{associado:1,parceiro:0,indicado:0},
  minhasprosp:{associado:1,parceiro:1,indicado:1},
  meusprojetos:{associado:1,parceiro:1,indicado:1},
  estrutura:{associado:1,parceiro:1,indicado:1},
  campanhas: {associado:1,parceiro:0,indicado:0},
  eventos:   {associado:1,parceiro:0,indicado:0},
  contratos: {associado:1,parceiro:0,indicado:0},
  projetos:  {associado:1,parceiro:1,indicado:0},
  r_oport:   {associado:1,parceiro:0,indicado:0},
  r_valores: {associado:1,parceiro:0,indicado:0},
  r_pe:      {associado:1,parceiro:0,indicado:0},
  r_postar:  {associado:1,parceiro:1,indicado:0},
};

/* ---------- tipos ---------- */
const TIPO_NEWS = {
  comunidade:{nome:'Comunidade', cls:'t-navy'},
  prospeccao:{nome:'Prospecção', cls:'t-teal'},
  oportunidade:{nome:'Oportunidade', cls:'t-plum'},
  evento:    {nome:'Eventos',    cls:'t-amber'},
  contrato:  {nome:'Contratos',  cls:'t-green'},
  membros:   {nome:'Membros',    cls:'t-brass'},
  campanha:  {nome:'Campanhas',  cls:'t-yellow'},
  projeto:   {nome:'Projetos',   cls:'t-gray'},
};
const OP_ETAPAS = ['Identificada','Compartilhada','Em contato','Proposta','Negociação','Ganha'];
const OP_STATUS_CLS = {'Identificada':'t-gray','Compartilhada':'t-plum','Em contato':'t-teal','Proposta':'t-amber','Negociação':'t-brass','Ganha':'t-green','Perdida':'t-red'};
const PROSP_ETAPAS = [
  {id:'mapeada',  nome:'Mapeada',          cor:'#8A94A3'},
  {id:'contato',  nome:'Primeiro contato', cor:'#23777E'},
  {id:'reuniao',  nome:'Reunião',          cor:'#3B4BA8'},
  {id:'proposta', nome:'Proposta',         cor:'#C27A1C'},
  {id:'negoc',    nome:'Negociação',       cor:'#B7812E'},
  {id:'fechada',  nome:'Fechada',          cor:'#2E7D4F'},
  {id:'perdida',  nome:'Perdida',          cor:'#B8433A'},
];
const TIPO_ENC = {
  pe:{nome:'Planejamento Estratégico', curto:'Planej. estratégico', cls:'ev-q1', tag:'t-navy', quem:'Somente associados', freq:'1× ao ano · 1,5 dia · presencial'},
  hh:{nome:'Happy hour',               curto:'Happy hour',          cls:'ev-p1', tag:'t-amber', quem:'Associados, parceiros e indicados', freq:'6× ao ano · 3 em SP e 3 em POA · presencial'},
  vi:{nome:'Encontro mensal',          curto:'Encontro mensal',     cls:'ev-v1', tag:'t-teal', quem:'Associados, parceiros e indicados', freq:'Mensal · 3 horas · virtual ou presencial'},
  rg:{nome:'Evento regular',           curto:'Regular',             cls:'ev-v2', tag:'t-green', quem:'Conforme o padrão',                    freq:'Conforme o padrão definido pela coordenação'},
  ev:{nome:'Evento Orchestra',         curto:'Evento',              cls:'ev-q5', tag:'t-plum', quem:'Convidados, clientes e membros da frente', freq:'Conforme o calendário de eventos (módulo I)'},
  pr:{nome:'Compromisso de prospecção',curto:'Prospecção',          cls:'ev-pr', tag:'t-gray', quem:'Membros da frente de prospecção', freq:'Agendado no cartão da Prospecção (módulo G)'},
};
const PROJ_STATUS = {
  'em dia':   {cls:'t-green', cor:'var(--green)'},
  'atenção':  {cls:'t-yellow',cor:'var(--yellow)'},
  'atrasado': {cls:'t-red',   cor:'var(--red)'},
  'concluído':{cls:'t-gray',  cor:'var(--ink3)'},
};
const TIPOS_CLIENTE = ['Indústria','Serviços','Saúde','Varejo','Agronegócio','Educação','Cooperativa','Construção','Logística','Financeiro','Público'];

/* pauta padrão do encontro mensal (editável pelo Admin em Configuração) */
const PAUTA_PADRAO = [
  {lt:'A', nome:'Resultados e processos', itens:[
    {cod:'A1', txt:'Apresentação dos resultados', auto:'resultados'},
    {cod:'A2', txt:'Identificação de oportunidades de melhoria nos processos da Orchestra — debate'}]},
  {lt:'B', nome:'Associados', itens:[
    {cod:'B1', txt:'Comunicação de novos membros', auto:'novos'},
    {cod:'B2', txt:'Comunicação de desligamento de membros da Orchestra', auto:'desligados'},
    {cod:'B3', txt:'Apresentação dos novos membros / especialidade', auto:'novos'},
    {cod:'B4', txt:'Apresentação regular de um membro (atualizar os demais sobre a especialidade)', auto:'rodizio'}]},
  {lt:'C', nome:'Casos', itens:[
    {cod:'C1', txt:'Apresentação de um caso desenvolvido por associado', auto:'caso'}]},
  {lt:'D', nome:'Oportunidades', itens:[
    {cod:'D1', txt:'Apresentação e debate de oportunidades levantadas pela coordenação', auto:'oport'},
    {cod:'D2', txt:'Dinâmica de "rodada de negócios" entre os associados'}]},
  {lt:'E', nome:'Avaliação e agenda', itens:[
    {cod:'E1', txt:'Avaliação por cartão de cada membro sobre o encontro e o processo', auto:'avaliacao'},
    {cod:'E2', txt:'Divulgação da agenda do próximo encontro', auto:'proximo'}]},
];
const PE_ETAPAS = [
  {id:'coleta',  nome:'Coleta de temas',    desc:'Cada associado sugere temas para a pauta.'},
  {id:'priori',  nome:'Priorização',        desc:'Associados votam nos temas (até 3 votos cada).'},
  {id:'pauta',   nome:'Pauta consolidada',  desc:'Coordenação fecha a pauta do 1,5 dia.'},
  {id:'realiza', nome:'Realização',         desc:'Encontro presencial; estratégia elaborada no Studio.'},
  {id:'homolog', nome:'Homologação',        desc:'Formulário confirma a conclusão do plano anual.'},
];

/* ---------- CNPJ com dígitos válidos ---------- */
function cnpj(base){
  const b = String(base).padStart(8,'0').slice(0,8) + '0001';
  const dv = (s,p)=>{let t=0;for(let i=0;i<s.length;i++)t+= +s[i]*p[i];const r=t%11;return r<2?0:11-r;};
  const d1 = dv(b,[5,4,3,2,9,8,7,6,5,4,3,2]);
  const d2 = dv(b+d1,[6,5,4,3,2,9,8,7,6,5,4,3,2]);
  const s = b+d1+d2;
  return s.slice(0,2)+'.'+s.slice(2,5)+'.'+s.slice(5,8)+'/'+s.slice(8,12)+'-'+s.slice(12);
}

/* =====================================================================
   SEED
   ===================================================================== */
function seedPecas(){
  const L='https://www.linkedin.com/company/orchestra-exemplo/posts/', W='https://orchestra-exemplo.com.br/';
  return [
    {id:'pc1', camp:'k1', data:'2026-08-05', canal:'LinkedIn', formato:'Post', titulo:'Sua obra tem cronograma. E a sucessão da sua empresa?', texto:'Post de abertura da campanha com a mensagem central.', link:L+'?peca=sucessao-obra', autor:'m10', met:{alcance:2100, cliques:64}},
    {id:'pc2', camp:'k1', data:'2026-08-12', canal:'LinkedIn', formato:'Artigo', titulo:'3 sinais de que a construtora precisa de um conselho', texto:'Artigo assinado pela Vértice.', link:L+'?peca=3-sinais-conselho', autor:'m2', met:{alcance:1800, cliques:85}},
    {id:'pc3', camp:'k1', data:'2026-08-15', canal:'E-mail', formato:'E-mail (toque 1)', titulo:'Convite: diagnóstico de governança em 30 minutos', texto:'Primeiro toque para as 60 construtoras-alvo.', link:W+'emails/governanca-toque-1', autor:'m7', met:{enviados:60, aberturas:31}},
    {id:'pc4', camp:'k1', data:'2026-08-22', canal:'E-mail', formato:'E-mail (toque 2)', titulo:'Como a Alvorada estruturou o conselho consultivo', texto:'Caso real (com autorização) como prova social.', link:W+'emails/governanca-toque-2', autor:'m7', met:{enviados:58, aberturas:24}},
    {id:'pc5', camp:'k1', data:'2026-09-02', canal:'LinkedIn', formato:'Carrossel', titulo:'Conselho consultivo em 5 passos', texto:'Carrossel com o método resumido.', link:L+'?peca=conselho-5-passos', autor:'m10', met:{alcance:2500, cliques:120}},
    {id:'pc6', camp:'k1', data:'2026-09-10', canal:'Site', formato:'Landing page', titulo:'Governança para construtoras', texto:'Página de inscrição para o café da manhã de outubro.', link:W+'governanca-construtoras', autor:'m4', met:{visitas:430, inscricoes:12}},
    {id:'pc7', camp:'k2', data:'2026-09-15', canal:'Site', formato:'Caso (PDF)', titulo:'Caso Nova Esperança: metas do plano de governo mês a mês', texto:'Caso em 1 página.', link:W+'casos/nova-esperanca.pdf', autor:'m1', met:{downloads:37}},
    {id:'pc8', camp:'k2', data:'2026-09-18', canal:'LinkedIn', formato:'Post', titulo:'Metas do plano de governo, acompanhadas mês a mês', texto:'Divulgação do caso Nova Esperança.', link:L+'?peca=gestao-publica-caso', autor:'m1', met:{alcance:900, cliques:41}},
    {id:'pc9', camp:'k2', data:'2026-09-22', canal:'WhatsApp', formato:'Mensagem', titulo:'Convite ao webinar para secretários de gestão', texto:'Mensagem para a lista de secretários (opt-in).', link:'https://wa.me/?text=Webinar%20Gest%C3%A3o%20p%C3%BAblica', autor:'m1', met:{enviados:40, respostas:9}},
    {id:'pc10',camp:'k3', data:'2026-04-10', canal:'Site', formato:'E-book', titulo:'Qual linha de produto paga a conta?', texto:'E-book de custos na indústria de alimentos.', link:W+'ebooks/qual-linha-paga-a-conta', autor:'m5', met:{downloads:212}},
    {id:'pc11',camp:'k3', data:'2026-04-15', canal:'LinkedIn', formato:'Anúncio', titulo:'Anúncio do e-book de custos', texto:'Campanha paga segmentada para diretores financeiros.', link:L+'?peca=anuncio-ebook-custos', autor:'m10', met:{alcance:9800, cliques:310}},
    {id:'pc12',camp:'k3', data:'2026-05-06', canal:'E-mail', formato:'Newsletter', titulo:'Custos: o que a margem não mostra', texto:'Newsletter para a base de leads do e-book.', link:W+'emails/newsletter-custos', autor:'m5', met:{enviados:640, aberturas:251}},
    {id:'pc13',camp:'k3', data:'2026-06-02', canal:'YouTube', formato:'Vídeo', titulo:'Custo por SKU em 4 minutos', texto:'Vídeo curto explicando o método.', link:'https://www.youtube.com/@orchestra-exemplo', autor:'m5', met:{visualizacoes:1500}},
  ];
}
const PROSP_G9 = () => ({id:'g9', empresa:'Distribuidora Pampa Sul', cnpj:cnpj(33445566), contato:{nome:'Vanessa Kraemer',cargo:'Diretora comercial',email:'vanessa@pampasul.example',fone:'(51) 3222-8181'}, etapa:'reuniao', valor:95000, frente:'Estruturação comercial + revisão tributária', membros:['m7','m9'], desde:'2026-09-15', origem:'Indicação da Rota Comercial'});
function seed(){
  const membros = [
    {id:'m1', empresa:'Qualitin',          nivel:'associado', cidade:'Porto Alegre', desde:'2024-03-01', site:'https://www.qualitin.com', cor:'#23777E',
      espec:['Gestão por indicadores','Gestiona','Modelo de gestão'], resumo:'Implanta modelos de gestão por indicadores e rotina de acompanhamento com o software Gestiona.',
      contatos:[{nome:'Jorge Süffert',cargo:'Diretor',email:'jorge@qualitin.com',fone:'(51) 99999-1001'}]},
    {id:'m2', empresa:'Vértice Estratégia', nivel:'associado', cidade:'São Paulo', desde:'2024-03-01', site:'https://example.com/vertice', cor:'#3B4BA8',
      espec:['Planejamento estratégico','Governança','Conselhos'], resumo:'Planejamento estratégico, estruturação de conselhos e governança corporativa em empresas familiares.',
      contatos:[{nome:'Marina Costa',cargo:'Sócia-diretora',email:'marina@vertice.example',fone:'(11) 98888-2002'}]},
    {id:'m3', empresa:'Pulsar Pessoas',     nivel:'associado', cidade:'Porto Alegre', desde:'2024-03-01', site:'https://example.com/pulsar', cor:'#B8433A',
      espec:['Cultura','Liderança','Remuneração'], resumo:'Diagnóstico de cultura, desenvolvimento de lideranças e estrutura de cargos e salários.',
      contatos:[{nome:'Fernanda Rocha',cargo:'Sócia',email:'fernanda@pulsar.example',fone:'(51) 98777-3003'}]},
    {id:'m4', empresa:'Trilha Digital',     nivel:'associado', cidade:'São Paulo', desde:'2024-08-15', site:'https://example.com/trilha', cor:'#7A3E78',
      espec:['Transformação digital','Dados e BI','Automação'], resumo:'Projetos de dados, BI e automação de processos com foco em indústria e serviços.',
      contatos:[{nome:'Bruno Tavares',cargo:'CEO',email:'bruno@trilha.example',fone:'(11) 97666-4004'}]},
    {id:'m5', empresa:'Âncora Finanças',    nivel:'associado', cidade:'Porto Alegre', desde:'2025-02-10', site:'https://example.com/ancora', cor:'#2E7D4F',
      espec:['Controladoria','Custos','Reestruturação financeira'], resumo:'Controladoria terceirizada, sistema de custos e reestruturação de dívida.',
      contatos:[{nome:'Carlos Mendes',cargo:'Sócio',email:'carlos@ancora.example',fone:'(51) 98555-5005'}]},
    {id:'m6', empresa:'Lume Processos',     nivel:'associado', cidade:'São Paulo', desde:'2026-08-20', site:'https://example.com/lume', cor:'#C27A1C',
      espec:['Lean','Processos','Produtividade'], resumo:'Lean manufacturing e office, mapeamento e redesenho de processos.',
      contatos:[{nome:'Tatiana Lima',cargo:'Diretora',email:'tatiana@lume.example',fone:'(11) 97444-6006'}]},
    {id:'m7', empresa:'Rota Comercial',     nivel:'parceiro',  cidade:'São Paulo', desde:'2025-05-05', site:'https://example.com/rota', cor:'#1F6FA8',
      espec:['Vendas B2B','CRM','Força de vendas'], resumo:'Estruturação comercial, CRM e treinamento de força de vendas B2B.',
      contatos:[{nome:'Ricardo Lemos',cargo:'Sócio',email:'ricardo@rota.example',fone:'(11) 96333-7007'}]},
    {id:'m8', empresa:'Nexo Jurídico',      nivel:'parceiro',  cidade:'Porto Alegre', desde:'2025-06-12', site:'https://example.com/nexo', cor:'#5A5F6E',
      espec:['Societário','Compliance','Sucessão'], resumo:'Direito societário, compliance e planejamento sucessório.',
      contatos:[{nome:'Helena Prado',cargo:'Advogada sócia',email:'helena@nexo.example',fone:'(51) 96222-8008'}]},
    {id:'m9', empresa:'Atlas Tributário',   nivel:'parceiro',  cidade:'São Paulo', desde:'2025-11-03', site:'https://example.com/atlas', cor:'#8C6A1E',
      espec:['Tributário','Recuperação de créditos','Reforma tributária'], resumo:'Planejamento tributário, recuperação de créditos e preparação para a reforma.',
      contatos:[{nome:'Diego Farias',cargo:'Sócio',email:'diego@atlas.example',fone:'(11) 96111-9009'}]},
    {id:'m10',empresa:'Brisa Comunicação',  nivel:'indicado',  cidade:'Porto Alegre', desde:'2026-04-22', site:'https://example.com/brisa', cor:'#D05E8A',
      espec:['Endomarketing','Comunicação interna'], resumo:'Comunicação interna e campanhas de endomarketing.',
      contatos:[{nome:'Paula Brandt',cargo:'Sócia',email:'paula@brisa.example',fone:'(51) 95999-1010'}]},
    {id:'m11',empresa:'Ciclo ESG',          nivel:'indicado',  cidade:'São Paulo', desde:'2026-07-01', site:'https://example.com/ciclo', cor:'#4E8A3A',
      espec:['ESG','Inventário de carbono','Relato de sustentabilidade'], resumo:'Diagnóstico ESG, inventário de emissões e relatórios de sustentabilidade.',
      contatos:[{nome:'André Nogueira',cargo:'Consultor líder',email:'andre@ciclo.example',fone:'(11) 95888-1111'}]},
  ];
  const usuarios = [
    {id:'u0', nome:'Coordenação Orchestra', membro:null, admin:true},
    {id:'u1', nome:'Jorge Süffert',  membro:'m1'},
    {id:'u2', nome:'Marina Costa',   membro:'m2'},
    {id:'u3', nome:'Fernanda Rocha', membro:'m3'},
    {id:'u4', nome:'Bruno Tavares',  membro:'m4'},
    {id:'u5', nome:'Carlos Mendes',  membro:'m5'},
    {id:'u6', nome:'Tatiana Lima',   membro:'m6'},
    {id:'u7', nome:'Ricardo Lemos',  membro:'m7'},
    {id:'u8', nome:'Helena Prado',   membro:'m8'},
    {id:'u9', nome:'Diego Farias',   membro:'m9'},
    {id:'u10',nome:'Paula Brandt',   membro:'m10'},
    {id:'u11',nome:'André Nogueira', membro:'m11'},
  ];

  /* clientes compartilhados (nome, CNPJ, tipo) — alguns em comum entre membros */
  const baseCli = [
    ['Serrana Metais',10234561,'Indústria'],['Coop. Vale Verde',20345672,'Cooperativa'],['Hospital Santa Clara do Sul',30456783,'Saúde'],
    ['Laticínios Campo Bom',40567894,'Indústria'],['TransLeste Logística',50678905,'Logística'],['Construtora Alvorada',60789016,'Construção'],
    ['Rede Farmavida',70890127,'Varejo'],['Vinícola Serra Alta',80901238,'Agronegócio'],['Unimetal Autopeças',91012349,'Indústria'],
    ['Colégio Horizonte',11123450,'Educação'],['Agropecuária Pampa',12234561,'Agronegócio'],['Tecnoplast Embalagens',13345672,'Indústria'],
    ['Sulcred Cooperativa de Crédito',14456783,'Financeiro'],['Clínica Vida Plena',15567894,'Saúde'],['Moveleira Gramado',16678905,'Indústria'],
    ['Grupo Comercial Litoral',17789016,'Varejo'],['Frigorífico Coxilha',18890127,'Agronegócio'],['Instituto Aprender',19901238,'Educação'],
    ['Eletro Delta Automação',21012349,'Indústria'],['Porto Seco Armazéns',22123450,'Logística'],['Calçados Passo Firme',23234561,'Indústria'],
    ['Nutri Bem Alimentos',24345672,'Indústria'],['Engenharia Pilar',25456783,'Construção'],['Seguros Horizonte Sul',26567894,'Financeiro'],
    ['Prefeitura de Nova Esperança',27678905,'Público'],['Química Aurora',28789016,'Indústria'],['Rede Supermercados Bom Preço',29890127,'Varejo'],
  ];
  const C = i => ({nome:baseCli[i][0], cnpj:cnpj(baseCli[i][1]), tipo:baseCli[i][2]});
  const cart = {
    m1:[[0,'ativo'],[1,'ativo'],[2,'ativo'],[3,'ativo'],[8,'ativo'],[12,'ativo'],[14,'inativo'],[20,'inativo'],[21,'prospeccao'],[25,'prospeccao']],
    m2:[[0,'ativo'],[5,'ativo'],[6,'ativo'],[7,'ativo'],[15,'inativo'],[23,'prospeccao'],[26,'prospeccao']],
    m3:[[2,'ativo'],[9,'ativo'],[13,'ativo'],[17,'ativo'],[1,'inativo'],[22,'prospeccao']],
    m4:[[4,'ativo'],[11,'ativo'],[18,'ativo'],[8,'inativo'],[19,'prospeccao']],
    m5:[[3,'ativo'],[10,'ativo'],[16,'ativo'],[24,'inativo']],
    m7:[[6,'ativo'],[15,'ativo'],[26,'ativo'],[14,'prospeccao']],
    m8:[[0,'ativo'],[7,'ativo'],[5,'inativo']],
    m9:[[12,'ativo'],[16,'ativo'],[20,'prospeccao']],
  };
  const clientes=[];
  Object.entries(cart).forEach(([m,l])=>l.forEach(([i,sit],k)=>clientes.push({id:'c'+m+'_'+k, membro:m, ...C(i), situacao:sit, atualizado:'2026-0'+(3+(k%6))+'-1'+(k%9)})));

  /* oportunidades */
  const ops = [
    {id:'o1', titulo:'Estruturar rotina de indicadores na expansão fabril', cliente:'Serrana Metais', cnpj:C(0).cnpj, especialidade:'Gestão por indicadores',
      descricao:'A diretoria comentou em reunião que a nova planta em Caxias vai começar a operar em jan/27 sem rotina de gestão definida.',
      valor:180000, autor:'m2', para:['m1'], data:'2026-08-04', status:'Proposta',
      hist:[{data:'2026-08-04',quem:'m2',status:'Identificada',nota:'Levantada na reunião de conselho.'},{data:'2026-08-05',quem:'m2',status:'Compartilhada',nota:'Encaminhada à Qualitin.'},{data:'2026-08-19',quem:'m1',status:'Em contato',nota:'Reunião com diretor industrial marcada.'},{data:'2026-09-10',quem:'m1',status:'Proposta',nota:'Proposta enviada: 8 meses de implantação.'}]},
    {id:'o2', titulo:'Revisão de cargos e salários após fusão', cliente:'Coop. Vale Verde', cnpj:C(1).cnpj, especialidade:'Remuneração',
      descricao:'Fusão com cooperativa vizinha gerou dois planos de cargos em paralelo.',
      valor:95000, autor:'m1', para:['m3'], data:'2026-07-22', status:'Negociação',
      hist:[{data:'2026-07-22',quem:'m1',status:'Identificada',nota:''},{data:'2026-07-22',quem:'m1',status:'Compartilhada',nota:'Indicada para a Pulsar.'},{data:'2026-08-01',quem:'m3',status:'Em contato',nota:''},{data:'2026-08-20',quem:'m3',status:'Proposta',nota:''},{data:'2026-09-15',quem:'m3',status:'Negociação',nota:'Cliente pediu parcelamento em 10×.'}]},
    {id:'o3', titulo:'BI de indicadores assistenciais', cliente:'Hospital Santa Clara do Sul', cnpj:C(2).cnpj, especialidade:'Dados e BI',
      descricao:'Hospital quer painel diário de ocupação, giro de leito e tempo de espera.',
      valor:140000, autor:'m3', para:['m4','m1'], data:'2026-09-02', status:'Em contato',
      hist:[{data:'2026-09-02',quem:'m3',status:'Identificada',nota:''},{data:'2026-09-02',quem:'m3',status:'Compartilhada',nota:'Trilha (BI) + Qualitin (rotina).'},{data:'2026-09-12',quem:'m4',status:'Em contato',nota:'Visita técnica agendada para 01/10.'}]},
    {id:'o4', titulo:'Sistema de custos por linha de produto', cliente:'Laticínios Campo Bom', cnpj:C(3).cnpj, especialidade:'Custos',
      descricao:'Margem caindo e ninguém sabe qual linha dá prejuízo.',
      valor:120000, autor:'m1', para:['m5'], data:'2026-06-10', status:'Ganha',
      hist:[{data:'2026-06-10',quem:'m1',status:'Identificada',nota:''},{data:'2026-06-10',quem:'m1',status:'Compartilhada',nota:''},{data:'2026-06-18',quem:'m5',status:'Em contato',nota:''},{data:'2026-07-02',quem:'m5',status:'Proposta',nota:''},{data:'2026-07-20',quem:'m5',status:'Ganha',nota:'Contrato assinado — ver J.'}]},
    {id:'o5', titulo:'Planejamento sucessório da família fundadora', cliente:'Vinícola Serra Alta', cnpj:C(7).cnpj, especialidade:'Sucessão',
      descricao:'Fundador com 74 anos e três herdeiros na operação.',
      valor:160000, autor:'m2', para:['m8'], data:'2026-05-14', status:'Perdida',
      hist:[{data:'2026-05-14',quem:'m2',status:'Identificada',nota:''},{data:'2026-05-14',quem:'m2',status:'Compartilhada',nota:''},{data:'2026-05-30',quem:'m8',status:'Em contato',nota:''},{data:'2026-06-25',quem:'m8',status:'Perdida',nota:'Família decidiu adiar para 2027.'}]},
    {id:'o6', titulo:'Recuperação de créditos de PIS/COFINS', cliente:'Tecnoplast Embalagens', cnpj:C(11).cnpj, especialidade:'Recuperação de créditos',
      descricao:'Controller comentou que nunca revisaram os créditos dos últimos 5 anos.',
      valor:70000, autor:'m4', para:['m9'], data:'2026-09-18', status:'Compartilhada',
      hist:[{data:'2026-09-18',quem:'m4',status:'Identificada',nota:''},{data:'2026-09-18',quem:'m4',status:'Compartilhada',nota:'Encaminhada ao parceiro Atlas.'}]},
    {id:'o7', titulo:'Lean na expedição e armazenagem', cliente:'TransLeste Logística', cnpj:C(4).cnpj, especialidade:'Lean',
      descricao:'Custo de expedição 30% acima do mercado segundo o próprio cliente.',
      valor:110000, autor:'m4', para:'associados', data:'2026-09-22', status:'Identificada',
      hist:[{data:'2026-09-22',quem:'m4',status:'Identificada',nota:'Aberta para todos os associados — quem assume?'}]},
    {id:'o8', titulo:'Estruturação do conselho consultivo', cliente:'Construtora Alvorada', cnpj:C(5).cnpj, especialidade:'Governança',
      descricao:'Sócios querem conselho consultivo com membros externos.',
      valor:85000, autor:'m1', para:['m2'], data:'2026-04-08', status:'Ganha',
      hist:[{data:'2026-04-08',quem:'m1',status:'Identificada',nota:''},{data:'2026-04-08',quem:'m1',status:'Compartilhada',nota:''},{data:'2026-04-20',quem:'m2',status:'Em contato',nota:''},{data:'2026-05-06',quem:'m2',status:'Proposta',nota:''},{data:'2026-05-28',quem:'m2',status:'Ganha',nota:''}]},
    {id:'o9', titulo:'Programa de liderança para supervisores', cliente:'Calçados Passo Firme', cnpj:C(20).cnpj, especialidade:'Liderança',
      descricao:'Rotatividade alta no chão de fábrica atribuída à supervisão.',
      valor:60000, autor:'m5', para:['m3'], data:'2026-08-27', status:'Em contato',
      hist:[{data:'2026-08-27',quem:'m5',status:'Identificada',nota:''},{data:'2026-08-27',quem:'m5',status:'Compartilhada',nota:''},{data:'2026-09-09',quem:'m3',status:'Em contato',nota:''}]},
    {id:'o10',titulo:'Automação do fechamento contábil', cliente:'Sulcred Cooperativa de Crédito', cnpj:C(12).cnpj, especialidade:'Automação',
      descricao:'Fechamento leva 12 dias úteis; meta da diretoria é 5.',
      valor:130000, autor:'m1', para:['m4','m5'], data:'2026-03-16', status:'Ganha',
      hist:[{data:'2026-03-16',quem:'m1',status:'Identificada',nota:''},{data:'2026-03-16',quem:'m1',status:'Compartilhada',nota:''},{data:'2026-03-30',quem:'m4',status:'Em contato',nota:''},{data:'2026-04-15',quem:'m4',status:'Proposta',nota:''},{data:'2026-05-05',quem:'m4',status:'Ganha',nota:''}]},
    {id:'o11',titulo:'Diagnóstico ESG para exigência de exportação', cliente:'Frigorífico Coxilha', cnpj:C(16).cnpj, especialidade:'ESG',
      descricao:'Comprador europeu passou a exigir inventário de emissões.',
      valor:75000, autor:'m5', para:'associados', data:'2026-09-11', status:'Identificada',
      hist:[{data:'2026-09-11',quem:'m5',status:'Identificada',nota:'Talvez o indicado Ciclo ESG possa apoiar.'}]},
  ];

  /* projetos (J = negociados pela Orchestra; K = todos na órbita) */
  const projetos = [
    {id:'p1', cliente:'Laticínios Campo Bom', cnpj:C(3).cnpj, titulo:'Sistema de custos por linha de produto', objetivo:'Custo e margem por SKU e linha, com fechamento mensal.',
      valor:120000, inicio:'2026-08-03', fim:'2027-01-29', origem:'orchestra', oportunidade:'o4', assinatura:'2026-07-20',
      membros:[{m:'m5',papel:'Líder'},{m:'m1',papel:'Rotina de indicadores'}], status:'em dia', avanco:35,
      marcos:[{nome:'Levantamento de processos',data:'2026-08-28',feito:true},{nome:'Modelo de rateio',data:'2026-09-30',feito:false},{nome:'Primeiro fechamento',data:'2026-11-30',feito:false},{nome:'Painel de margem',data:'2027-01-20',feito:false}],
      updates:[{data:'2026-09-19',quem:'m5',txt:'Modelo de rateio validado com a controladoria; faltam 2 centros de custo.'}]},
    {id:'p2', cliente:'Construtora Alvorada', cnpj:C(5).cnpj, titulo:'Conselho consultivo', objetivo:'Regimento, seleção de conselheiros e primeiro ciclo de reuniões.',
      valor:85000, inicio:'2026-06-15', fim:'2026-12-15', origem:'orchestra', oportunidade:'o8', assinatura:'2026-05-28',
      membros:[{m:'m2',papel:'Líder'},{m:'m8',papel:'Regimento e acordo'}], status:'atenção', avanco:55,
      marcos:[{nome:'Regimento interno',data:'2026-07-20',feito:true},{nome:'Seleção de conselheiros',data:'2026-08-31',feito:true},{nome:'1ª reunião do conselho',data:'2026-09-20',est:'2026-10-01',ver:2,feito:false},{nome:'Avaliação do ciclo',data:'2026-12-10',feito:false}],
      updates:[{data:'2026-09-21',quem:'m2',txt:'1ª reunião adiada para 06/10 por agenda de um conselheiro externo.'}]},
    {id:'p3', cliente:'Sulcred Cooperativa de Crédito', cnpj:C(12).cnpj, titulo:'Automação do fechamento contábil', objetivo:'Reduzir o fechamento de 12 para 5 dias úteis.',
      valor:130000, inicio:'2026-05-18', fim:'2026-10-30', origem:'orchestra', oportunidade:'o10', assinatura:'2026-05-05',
      membros:[{m:'m4',papel:'Líder'},{m:'m5',papel:'Processo contábil'}], status:'em dia', avanco:80,
      marcos:[{nome:'Mapeamento',data:'2026-06-15',feito:true},{nome:'Robôs de conciliação',data:'2026-08-15',feito:true},{nome:'Fechamento piloto',data:'2026-09-15',feito:true},{nome:'Operação assistida',data:'2026-10-30',feito:false}],
      updates:[{data:'2026-09-16',quem:'m4',txt:'Fechamento de agosto concluído em 6 dias úteis.'}]},
    {id:'p4', cliente:'Hospital Santa Clara do Sul', cnpj:C(2).cnpj, titulo:'Programa de lideranças de enfermagem', objetivo:'Formar 40 líderes de enfermagem em 6 módulos.',
      valor:98000, inicio:'2026-03-02', fim:'2026-11-27', origem:'recomendado', indicadoPor:'m1',
      membros:[{m:'m3',papel:'Execução'}], status:'em dia', avanco:70,
      marcos:[{nome:'Módulo 1–2',data:'2026-05-15',feito:true},{nome:'Módulo 3–4',data:'2026-08-14',feito:true},{nome:'Módulo 5–6',data:'2026-11-13',feito:false}],
      updates:[{data:'2026-08-20',quem:'m3',txt:'Módulo 4 com NPS 82.'}]},
    {id:'p5', cliente:'Rede Farmavida', cnpj:C(6).cnpj, titulo:'CRM e rotina comercial B2B', objetivo:'Implantar CRM e rotina de visitas para a venda a clínicas.',
      valor:64000, inicio:'2026-07-01', fim:'2026-12-18', origem:'recomendado', indicadoPor:'m2',
      membros:[{m:'m7',papel:'Execução'}], status:'atrasado', avanco:30,
      marcos:[{nome:'Diagnóstico comercial',data:'2026-07-31',feito:true},{nome:'Parametrização do CRM',data:'2026-09-05',feito:false},{nome:'Treinamento',data:'2026-10-30',feito:false}],
      updates:[{data:'2026-09-12',quem:'m7',txt:'Integração com o ERP atrasou 3 semanas por dependência do fornecedor.'}]},
    {id:'p6', cliente:'Unimetal Autopeças', cnpj:C(8).cnpj, titulo:'Implantação do Gestiona', objetivo:'Rotina de indicadores em 4 níveis com o Gestiona.',
      valor:150000, inicio:'2026-02-02', fim:'2026-12-18', origem:'membro',
      membros:[{m:'m1',papel:'Execução'}], status:'em dia', avanco:65,
      marcos:[{nome:'Book de indicadores',data:'2026-04-10',feito:true},{nome:'Rotina N2–N4',data:'2026-07-31',feito:true},{nome:'Rotina N5–N7',data:'2026-11-30',feito:false}],
      updates:[{data:'2026-09-05',quem:'m1',txt:'Rotina N5 iniciada em 3 unidades.'}]},
    {id:'p7', cliente:'Coop. Vale Verde', cnpj:C(1).cnpj, titulo:'Planejamento estratégico 2026–2030', objetivo:'Plano estratégico e desdobramento de metas.',
      valor:110000, inicio:'2025-10-01', fim:'2026-04-30', origem:'orchestra', assinatura:'2025-09-15',
      membros:[{m:'m2',papel:'Líder'},{m:'m1',papel:'Desdobramento de metas'}], status:'concluído', avanco:100,
      marcos:[{nome:'Diagnóstico',data:'2025-11-15',feito:true},{nome:'Oficinas',data:'2026-02-20',feito:true},{nome:'Desdobramento',data:'2026-04-30',feito:true}],
      updates:[{data:'2026-04-30',quem:'m2',txt:'Plano aprovado em assembleia.'}]},
    {id:'p8', cliente:'Eletro Delta Automação', cnpj:C(18).cnpj, titulo:'Dashboard de produção', objetivo:'OEE em tempo real nas 3 linhas.',
      valor:72000, inicio:'2026-08-17', fim:'2027-02-26', origem:'membro',
      membros:[{m:'m4',papel:'Execução'}], status:'em dia', avanco:20,
      marcos:[{nome:'Coleta de dados das máquinas',data:'2026-10-15',feito:false},{nome:'Painel OEE',data:'2026-12-18',feito:false}],
      updates:[]},
  ];

  /* prospecção (kanban) */
  const prosp = [
    {id:'g1', empresa:'Química Aurora', cnpj:C(25).cnpj, contato:{nome:'Rafael Antunes',cargo:'Diretor industrial',email:'rafael@aurora.example',fone:'(51) 3333-1200'}, etapa:'reuniao', valor:210000, frente:'Gestão + custos', membros:['m1','m5'], desde:'2026-09-08', origem:'Evento Orchestra — Café com diretores (ago/26)'},
    {id:'g2', empresa:'Rede Supermercados Bom Preço', cnpj:C(26).cnpj, contato:{nome:'Luciana Weber',cargo:'Gerente de RH',email:'luciana@bompreco.example',fone:'(11) 4004-2020'}, etapa:'proposta', valor:180000, frente:'Cultura + endomarketing', membros:['m3','m10'], desde:'2026-09-14', origem:'Indicação da Rota Comercial'},
    {id:'g3', empresa:'Engenharia Pilar', cnpj:C(22).cnpj, contato:{nome:'Sérgio Pilar',cargo:'Sócio fundador',email:'sergio@pilar.example',fone:'(51) 3222-4545'}, etapa:'contato', valor:90000, frente:'Governança', membros:['m2'], desde:'2026-09-19', origem:'Campanha Governança em construtoras'},
    {id:'g4', empresa:'Porto Seco Armazéns', cnpj:C(19).cnpj, contato:{nome:'Mônica Duarte',cargo:'CEO',email:'monica@portoseco.example',fone:'(51) 3111-7070'}, etapa:'negoc', valor:260000, frente:'Lean + dados', membros:['m6','m4'], desde:'2026-09-01', origem:'Happy hour POA (mai/26)'},
    {id:'g5', empresa:'Seguros Horizonte Sul', cnpj:C(23).cnpj, contato:{nome:'Otávio Ramos',cargo:'Diretor financeiro',email:'otavio@hsul.example',fone:'(11) 3555-8080'}, etapa:'mapeada', valor:150000, frente:'Controladoria', membros:['m5'], desde:'2026-09-23', origem:'Networking'},
    {id:'g6', empresa:'Nutri Bem Alimentos', cnpj:C(21).cnpj, contato:{nome:'Gisele Martins',cargo:'Diretora de operações',email:'gisele@nutribem.example',fone:'(51) 3444-9090'}, etapa:'fechada', valor:135000, frente:'Gestão por indicadores', membros:['m1'], desde:'2026-08-25', origem:'Evento Orchestra — Café com diretores (ago/26)'},
    {id:'g7', empresa:'Instituto Aprender', cnpj:C(17).cnpj, contato:{nome:'Célia Borges',cargo:'Diretora geral',email:'celia@aprender.example',fone:'(51) 3666-1212'}, etapa:'perdida', valor:48000, frente:'Planejamento estratégico', membros:['m2'], desde:'2026-07-30', origem:'Indicação'},
    {id:'g8', empresa:'Prefeitura de Nova Esperança', cnpj:C(24).cnpj, contato:{nome:'Mauro Siqueira',cargo:'Secretário de gestão',email:'mauro@novaesperanca.example',fone:'(51) 3777-0000'}, etapa:'contato', valor:120000, frente:'Gestão pública por indicadores', membros:['m1','m4'], desde:'2026-09-16', origem:'Campanha Gestão pública'},
  ];
  prosp.push(PROSP_G9());
  prosp.find(p=>p.id==='g3').membros.push('m8');
  prosp.forEach(p=>p.hist=[{data:p.desde,etapa:p.etapa,quem:'u0'}]);
  const comp = {g1:['2026-10-01','10:00','Reunião de diagnóstico com a diretoria industrial'], g2:['2026-10-06','15:00','Apresentação da proposta ao RH e à diretoria'], g3:['2026-09-30','09:30','Ligação de qualificação'],
    g4:['2026-10-08','14:00','Rodada de negociação final'], g5:['2026-10-14','11:00','Café de apresentação'], g8:['2026-10-02','10:00','Reunião com o secretário de gestão'], g9:['2026-10-01','15:00','Diagnóstico comercial com a diretoria']};
  prosp.forEach(p=>{ const c=comp[p.id]; p.agenda = c? {data:c[0],hora:c[1],oque:c[2]} : null; });

  /* networking — contatos colecionados */
  const networking = prosp.map((p,i)=>({id:'n'+i, ...p.contato, empresa:p.empresa, origem:'prospeccao', ref:p.id, data:p.desde, dono:p.membros[0], ultima:p.desde}));
  networking.push(
    {id:'nx1', nome:'Beatriz Klein', cargo:'Presidente', empresa:'Associação Comercial de Novo Hamburgo', email:'beatriz@acnh.example', fone:'(51) 3593-0001', origem:'evento', data:'2026-08-20', dono:'m1', ultima:'2026-09-10'},
    {id:'nx2', nome:'Paulo Guedes Filho', cargo:'Diretor', empresa:'Sindicato das Indústrias Metalúrgicas', email:'paulo@sindimetal.example', fone:'(11) 3101-2020', origem:'happy', data:'2026-07-09', dono:'m6', ultima:'2026-07-09'},
    {id:'nx3', nome:'Renata Schmitt', cargo:'Gerente de inovação', empresa:'Parque Tecnológico Vale', email:'renata@parque.example', fone:'(51) 3030-4040', origem:'indicacao', data:'2026-06-02', dono:'m4', ultima:'2026-08-30'},
  );

  /* agenda — encontros do ano */
  const encontros = [];
  const Y = 2026;
  encontros.push({id:'e_pe26', tipo:'pe', data:'2026-02-12', dataFim:'2026-02-13', titulo:'Planejamento Estratégico 2026', local:'Hotel Laje de Pedra', cidade:'Canela/RS', modo:'presencial',
    etapa:'homolog', temas:[{id:'t1',txt:'Meta de receita conjunta 2026',autor:'m2',votos:['m1','m3','m4','m5']},{id:'t2',txt:'Critério de entrada de novos associados',autor:'m1',votos:['m2','m3']},{id:'t3',txt:'Calendário de eventos para prospecção',autor:'m4',votos:['m1','m5','m2']}],
    homologacao:{concluido:true, data:'2026-02-20', por:'u0', objetivos:'1) R$ 1,5 mi em projetos conjuntos; 2) 2 eventos de prospecção por semestre; 3) 2 novos associados.', planoAprovado:true, presentes:['m1','m2','m3','m4','m5'], obs:'Plano registrado no Studio.'}});
  encontros.push({id:'e_pe27', tipo:'pe', data:'2027-02-18', dataFim:'2027-02-19', titulo:'Planejamento Estratégico 2027', local:'A definir', cidade:'Serra gaúcha', modo:'presencial',
    etapa:'coleta', temas:[{id:'t4',txt:'Revisão do modelo de repasse entre associados',autor:'m5',votos:[]},{id:'t5',txt:'Entrada no mercado de SP com escritório compartilhado',autor:'m2',votos:['m4']}], homologacao:null});
  [['2026-03-19','hh','São Paulo','Bar Brahma — Centro'],['2026-05-14','hh','Porto Alegre','Chalé da Praça XV'],['2026-07-09','hh','São Paulo','Riviera Bar'],
   ['2026-09-17','hh','Porto Alegre','Bar Ocidente'],['2026-11-12','hh','São Paulo','A definir'],['2026-12-10','hh','Porto Alegre','A definir']]
    .forEach(([d,t,c,l],i)=>encontros.push({id:'e_hh'+i, tipo:t, data:d, titulo:'Happy hour '+(c==='São Paulo'?'SP':'POA'), local:l, cidade:c, modo:'presencial', pautaLivre:'Pauta livre — relacionamento e apresentação de convidados.', confirmados: d<HOJE_ISO?['m1','m2','m3','m7','m10']:['m1','m3']}));
  const vdatas = ['2026-01-20','2026-02-24','2026-03-24','2026-04-28','2026-05-26','2026-06-23','2026-07-28','2026-08-25','2026-09-29','2026-10-27','2026-11-24','2026-12-15'];
  const rod = ['m2','m3','m4','m5','m1','m7','m8','m9','m2','m3','m4','m6'];
  const casos = ['m1','m2','m3','m4','m5','m1','m2','m3','m4','m5','m6','m1'];
  vdatas.forEach((d,i)=>{
    const past = d < HOJE_ISO;
    encontros.push({id:'e_vi'+i, tipo:'vi', data:d, titulo:'Encontro mensal — '+MESES[+d.slice(5,7)-1], local: i%4===2?'Qualitin — POA (híbrido)':'Google Meet', cidade: i%4===2?'Porto Alegre':'Virtual', modo: i%4===2?'híbrido':'virtual', horario:'9h–12h',
      b4: rod[i], c1: casos[i], c1tema: ['Rotina de indicadores em cooperativa','Conselho em empresa familiar','Cultura pós-fusão','BI hospitalar','Custos em laticínios','Gestiona em autopeças','Governança em construtora','Liderança de enfermagem','Automação contábil','Lean em armazém','Custos por SKU','Planejamento 2027'][i],
      presenca: past ? ['m1','m2','m3','m4','m5','m7'].slice(0, 4 + (i%3)) : [],
      avaliacoes: past ? ['m1','m2','m3','m4'].map((m,k)=>({membro:m, encontro:3+((i+k)%3), processo:3+((i+k+1)%3), comentario:['Boa rodada de negócios.','Faltou tempo para o D2.','Caso muito útil.','Pauta cumprida no horário.'][k]})) : [],
      notas:{}, realizado: past});
  });

  /* news */
  const news = [
    {id:'w1', data:'2026-09-22', autor:'u4', tipo:'oportunidade', titulo:'Nova oportunidade aberta a todos: Lean na TransLeste Logística', texto:'A Trilha identificou custo de expedição 30% acima do mercado. Associado com expertise em Lean pode assumir.', ref:{mod:'op',id:'o7'}},
    {id:'w2', data:'2026-09-21', autor:'u0', tipo:'projeto', titulo:'Conselho da Construtora Alvorada: 1ª reunião adiada para 06/10', texto:'Projeto segue em atenção. A Vértice e a Nexo ajustaram o cronograma com o cliente.', ref:{mod:'proj',id:'p2'}},
    {id:'w3', data:'2026-09-19', autor:'u0', tipo:'prospeccao', titulo:'Engenharia Pilar avançou para Primeiro contato', texto:'Contato com Sérgio Pilar (sócio fundador) veio da campanha Governança em construtoras.', ref:{mod:'prosp',id:'g3'}},
    {id:'w4', data:'2026-09-17', autor:'u1', tipo:'comunidade', titulo:'Happy hour POA reuniu 14 pessoas no Ocidente', texto:'Dois convidados da Associação Comercial de Novo Hamburgo pediram apresentação da Orchestra para a diretoria.', destaque:true},
    {id:'w5', data:'2026-09-14', autor:'u0', tipo:'prospeccao', titulo:'Rede Bom Preço: proposta conjunta Pulsar + Brisa enviada', texto:'Primeira proposta que inclui um indicado da rede.', ref:{mod:'prosp',id:'g2'}},
    {id:'w6', data:'2026-09-10', autor:'u0', tipo:'evento', titulo:'Café com diretores de novembro: local confirmado', texto:'Evento de prospecção avançou para "Local e data confirmados". Próximo passo: lista de convidados.', ref:{mod:'evento',id:'v2'}},
    {id:'w7', data:'2026-08-24', autor:'u0', tipo:'membros', titulo:'Boas-vindas à Lume Processos, novo associado', texto:'Tatiana Lima e equipe trazem Lean e processos para a Orchestra. Apresentação no encontro mensal de agosto (B3).'},
    {id:'w8', data:'2026-08-25', autor:'u0', tipo:'contrato', titulo:'Nutri Bem Alimentos fechou com a Qualitin', texto:'Prospecção originada no Café com diretores de agosto virou contrato.', ref:{mod:'prosp',id:'g6'}},
    {id:'w9', data:'2026-07-20', autor:'u0', tipo:'contrato', titulo:'Contrato assinado: sistema de custos no Laticínios Campo Bom', texto:'Âncora lidera, com a Qualitin na rotina de indicadores. R$ 120 mil, 6 meses.', ref:{mod:'proj',id:'p1'}},
    {id:'w10',data:'2026-09-05', autor:'u0', tipo:'campanha', titulo:'Campanha "Governança em construtoras" chegou a 3 reuniões', texto:'A meta era 5 reuniões até outubro.', ref:{mod:'camp',id:'k1'}},
  ];
  news.forEach(n=>n.disparo={email:true,whats:true,qtd:null});

  const campanhas = [
    {id:'k1', nome:'Governança em construtoras', status:'em curso', inicio:'2026-08-01', fim:'2026-10-31', dono:'m2',
      objetivo:'Abrir conversas sobre conselho consultivo e sucessão em construtoras médias do RS e SP.', publico:'Sócios de construtoras com 80–500 funcionários', mensagem:'"Sua obra tem cronograma. E a sucessão da sua empresa?"', canais:['LinkedIn','E-mail','Evento'],
      producao:[{item:'Briefing e diretrizes aprovadas',resp:'m2',prazo:'2026-07-20',feito:true},{item:'Lista de 60 construtoras-alvo',resp:'m7',prazo:'2026-07-28',feito:true},{item:'3 posts de autoridade',resp:'m10',prazo:'2026-08-10',feito:true},{item:'Sequência de e-mails (4 toques)',resp:'m7',prazo:'2026-08-15',feito:true},{item:'Café da manhã com 10 construtoras',resp:'m2',prazo:'2026-10-08',feito:false}],
      metas:{alcance:8000,leads:30,reunioes:5,oportunidades:3}, real:{alcance:6400,leads:21,reunioes:3,oportunidades:1}},
    {id:'k2', nome:'Gestão pública por indicadores', status:'em curso', inicio:'2026-09-01', fim:'2026-12-15', dono:'m1',
      objetivo:'Posicionar a Orchestra junto a prefeituras de 50–200 mil habitantes.', publico:'Secretários de gestão e planejamento', mensagem:'"Metas do plano de governo, acompanhadas mês a mês."', canais:['E-mail','Evento','WhatsApp'],
      producao:[{item:'Diretrizes e mensagem',resp:'m1',prazo:'2026-08-20',feito:true},{item:'Caso Nova Esperança (1 página)',resp:'m1',prazo:'2026-09-15',feito:true},{item:'Lista de 40 municípios',resp:'m4',prazo:'2026-09-20',feito:false},{item:'Webinar com FAMURS',resp:'m1',prazo:'2026-10-22',feito:false}],
      metas:{alcance:3000,leads:15,reunioes:6,oportunidades:3}, real:{alcance:900,leads:4,reunioes:1,oportunidades:1}},
    {id:'k3', nome:'Custos na indústria de alimentos', status:'concluída', inicio:'2026-04-01', fim:'2026-06-30', dono:'m5',
      objetivo:'Gerar demanda de sistema de custos em indústrias de alimentos.', publico:'Diretores financeiros de indústrias de alimentos', mensagem:'"Qual linha de produto paga a conta?"', canais:['LinkedIn','E-mail'],
      producao:[{item:'Diretrizes',resp:'m5',prazo:'2026-03-20',feito:true},{item:'E-book de custos',resp:'m5',prazo:'2026-04-10',feito:true},{item:'Anúncios LinkedIn',resp:'m10',prazo:'2026-04-15',feito:true}],
      metas:{alcance:10000,leads:40,reunioes:8,oportunidades:4}, real:{alcance:12300,leads:46,reunioes:9,oportunidades:4}},
  ];

  const eventos = [
    {id:'v1', campanha:'k1', nome:'Café com diretores — agosto', data:'2026-08-20', local:'Qualitin — Porto Alegre', objetivo:'Prospecção: 20 diretores industriais', dono:'m1', etapaAtual:6,
      timeline:[{nome:'Tema e formato definidos',prazo:'2026-06-20'},{nome:'Local e data confirmados',prazo:'2026-07-01'},{nome:'Lista de convidados fechada',prazo:'2026-07-10'},{nome:'Convites enviados',prazo:'2026-07-20'},{nome:'Confirmações (meta 20)',prazo:'2026-08-15'},{nome:'Evento realizado',prazo:'2026-08-20'},{nome:'Follow-up e oportunidades registradas',prazo:'2026-08-30'}],
      checklist:[{item:'Reservar sala e café',feito:true},{item:'Material impresso',feito:true},{item:'Lista de presença',feito:true},{item:'Fotógrafo',feito:true},{item:'Registrar contatos no Networking',feito:true}], presentes:22, oportunidades:3},
    {id:'v2', nome:'Café com diretores — novembro (SP)', data:'2026-11-19', local:'Vértice — São Paulo', objetivo:'Prospecção: 20 diretores de serviços', dono:'m2', etapaAtual:2,
      timeline:[{nome:'Tema e formato definidos',prazo:'2026-09-01'},{nome:'Local e data confirmados',prazo:'2026-09-10'},{nome:'Lista de convidados fechada',prazo:'2026-09-30'},{nome:'Convites enviados',prazo:'2026-10-15'},{nome:'Confirmações (meta 20)',prazo:'2026-11-10'},{nome:'Evento realizado',prazo:'2026-11-19'},{nome:'Follow-up e oportunidades registradas',prazo:'2026-11-30'}],
      checklist:[{item:'Reservar sala e café',feito:true},{item:'Material impresso',feito:false},{item:'Lista de presença',feito:false},{item:'Fotógrafo',feito:false},{item:'Registrar contatos no Networking',feito:false}], presentes:0, oportunidades:0},
    {id:'v3', campanha:'k2', nome:'Webinar Gestão pública por indicadores', data:'2026-10-22', local:'Online', objetivo:'Campanha Gestão pública — 60 inscritos', dono:'m1', etapaAtual:1,
      timeline:[{nome:'Tema e formato definidos',prazo:'2026-09-10'},{nome:'Palestrantes confirmados',prazo:'2026-09-25'},{nome:'Página de inscrição no ar',prazo:'2026-10-01'},{nome:'Divulgação (3 disparos)',prazo:'2026-10-15'},{nome:'Webinar realizado',prazo:'2026-10-22'},{nome:'Follow-up',prazo:'2026-10-31'}],
      checklist:[{item:'Plataforma de transmissão',feito:true},{item:'Roteiro',feito:false},{item:'Teste técnico',feito:false}], presentes:0, oportunidades:0},
  ];

  return {
    versao:1, me:'u1', lido:{}, acesso:JSON.parse(JSON.stringify(ACESSO_PADRAO)),
    config:{whatsGrupo:'Orchestra — Comunidade', emailLista:'comunidade@orchestra.example', linkStudio:'https://studio.example.com/orchestra', linkGestiona:'https://gestiona.example.com/orchestra',
      pauta:JSON.parse(JSON.stringify(PAUTA_PADRAO)), desligados:[]},
    membros, usuarios, clientes, ops, projetos, prosp, networking, encontros, news, campanhas, eventos, disparos:[], pecas:seedPecas(),
  };
}

/* =====================================================================
   ESTADO
   ===================================================================== */
let S;
try { S = JSON.parse(localStorage.getItem(LS_KEY)); } catch(e){ S = null; }
if(!S || S.versao!==1) S = seed();
function save(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){} }
const V = {view:'novidades', newsFiltro:'todas', opFiltro:'minhas', agAno:2026, cliSit:'ativo', cliBusca:'', expNivel:'todos', expBusca:'', netBusca:'', campSel:'k1', evSel:'v2', projFiltro:'todos', resAba:'geral', cliMembro:'todos'};

/* ---------- quem sou eu ---------- */
const eu = () => S.usuarios.find(u=>u.id===S.me);
const meuMembro = () => eu().membro;
const nivel = () => eu().admin ? 'admin' : membro(eu().membro).nivel;
const membro = id => S.membros.find(m=>m.id===id) || {empresa:'—',cor:'#888',nivel:'indicado',espec:[],contatos:[]};
const usuario = id => S.usuarios.find(u=>u.id===id);
const pode = k => nivel()==='admin' || !!(S.acesso[k]||{})[nivel()];
const ehAssociado = () => nivel()==='admin' || nivel()==='associado';
