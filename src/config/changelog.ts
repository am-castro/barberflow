export type ChangelogItemType = "feature" | "improvement" | "fix";

export interface ChangelogItem {
  type: ChangelogItemType;
  text: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: ChangelogItem[];
}

export const APP_VERSION = "1.19.0";

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.19.0",
    date: "21/12/2026",
    title: "Links de Indicação para Parceiros (?partner=) e Barbearias (?invite=)",
    items: [
      {
        type: "feature",
        text: "Parceiros agora recebem link automático (?partner=CODIGO) em /parceiros: quando uma barbearia se cadastra pelo link e realiza o 1º pagamento, a comissão do 1º mês é registrada automaticamente.",
      },
      {
        type: "feature",
        text: "Nova área 'Indique e Ganhe +30 dias grátis' na aba Assinatura do painel da barbearia com link exclusivo (?invite=CODIGO): cada barbearia convidada que pagar a 1ª mensalidade credita automaticamente +30 dias grátis no saldo de quem indicou.",
      },
    ],
  },
  {
    version: "1.18.0",
    date: "21/12/2026",
    title: "Compra de Templates via Mercado Pago e Modal Centralizado",
    items: [
      {
        type: "feature",
        text: "Compra de templates da landing page agora é feita diretamente via Pix do Mercado Pago com liberação e ativação automática na hora (sem precisar ir para o WhatsApp).",
      },
      {
        type: "improvement",
        text: "Botão do lembrete de mensalidade vencida agora direciona diretamente para a área de pagamento do Mercado Pago.",
      },
      {
        type: "fix",
        text: "Corrigido o posicionamento do modal de compra de templates para abrir sempre fixo e centralizado na tela, independentemente da rolagem.",
      },
    ],
  },
  {
    version: "1.17.0",
    date: "21/12/2026",
    title: "Preview Ao Vivo de Templates e Cor Principal na Landing Page",
    items: [
      {
        type: "feature",
        text: "Novo botão 'Visualizar Preview' em cada card da Loja de Templates para ver como a landing page fica ao vivo (com dados de exemplo e na sua cor escolhida) antes de ativar ou comprar.",
      },
      {
        type: "improvement",
        text: "A cor principal configurada em Config → Ajustes agora também é aplicada nos botões, destaques e brilho de fundo da landing page da barbearia.",
      },
    ],
  },
  {
    version: "1.16.0",
    date: "21/12/2026",
    title: "Personalização da Cor Principal do Sistema",
    items: [
      {
        type: "feature",
        text: "Nova opção 'Cor Principal do Sistema' em Config → Ajustes com cores prontas (Laranja padrão, Verde, Azul, Lilás, Vermelho e Dourado) além de seletor livre de cor personalizada, aplicando em tempo real no painel e no site da barbearia.",
      },
      {
        type: "fix",
        text: "Corrigido o aviso de boas-vindas dos 30 dias grátis para não reaparecer após clicar em 'Começar a Usar Grátis'.",
      },
    ],
  },
  {
    version: "1.15.1",
    date: "21/12/2026",
    title: "Faixa Compacta de Licença no Topo do Painel",
    items: [
      {
        type: "fix",
        text: "Removido o card duplicado de licença no Painel e mantida apenas a linha compacta no topo com dias restantes e link 'Estender Tempo' (melhor visualização no mobile).",
      },
    ],
  },
  {
    version: "1.15.0",
    date: "21/12/2026",
    title: "Login Único Inteligente (/login) e Assistente de Configuração em 4 Passos",
    items: [
      {
        type: "feature",
        text: "Botão laranja 'Entrar' no topo do site (ao lado de 'Testar') levando para a tela de login genérica (/login), que identifica automaticamente a barbearia do usuário e redireciona para o painel correto.",
      },
      {
        type: "feature",
        text: "Novo passo a passo guiado em 4 etapas após o login para novos clientes configurarem barbearia, logo, responsável, CPF/CNPJ, WhatsApp, modo de agendamento, horários e plano com 30 dias grátis.",
      },
      {
        type: "improvement",
        text: "Nome do responsável e CPF/CNPJ cadastrados são usados automaticamente na emissão do contrato oficial após o pagamento.",
      },
    ],
  },
  {
    version: "1.14.0",
    date: "21/12/2026",
    title: "Cadastro Automático com 30 Dias Grátis, Boas-Vindas e Saldo Acumulativo",
    items: [
      {
        type: "feature",
        text: "Nova página /cadastro (login com Google + ativação imediata da barbearia) conectada aos botões 'Quero na Minha Barbearia' dos planos.",
      },
      {
        type: "feature",
        text: "Tela de boas-vindas no primeiro login informando o período gratuito de 30 dias.",
      },
      {
        type: "feature",
        text: "Novo card no Painel inicial exibindo os dias restantes para expirar e botão 'Estender Tempo' — toda compra de +30 dias soma automaticamente com o tempo restante.",
      },
    ],
  },
  {
    version: "1.13.0",
    date: "21/12/2026",
    title: "Termos de Uso Oficiais e Contrato Automático Após Pagamento",
    items: [
      {
        type: "feature",
        text: "Adicionados Termos de Uso completos da plataforma Navalhete em /contratos (somente leitura) com link no rodapé e na tela de Assinatura.",
      },
      {
        type: "improvement",
        text: "O contrato de assinatura não é mais preenchido manualmente pelo usuário: agora é gerado e preenchido automaticamente na aba Assinatura somente após a confirmação do pagamento.",
      },
    ],
  },
  {
    version: "1.12.1",
    date: "21/12/2026",
    title: "Ajuste na Política de Teste 30 Dias e Suporte Sempre Acessível",
    items: [
      {
        type: "improvement",
        text: "Removida a opção de reembolso pós-pagamento — o período gratuito de 30 dias já serve como avaliação completa sem compromisso antes de assinar.",
      },
      {
        type: "improvement",
        text: "Área de Suporte (Tickets com texto e prints) mantida sempre acessível no topo do painel, mesmo quando a assinatura estiver pendente.",
      },
    ],
  },
  {
    version: "1.12.0",
    date: "21/12/2026",
    title: "Licença de Teste 30 Dias, Pagamento Mercado Pago (Pix e Recorrente) e Novos Preços",
    items: [
      {
        type: "feature",
        text: "Nova área de Assinatura / Pagamento no painel administrativo com pagamento via Pix instantâneo (QR Code e Copia e Cola) e Cartão de Crédito recorrente pelo Mercado Pago.",
      },
      {
        type: "feature",
        text: "Licença de teste gratuita de 30 dias para novas barbearias com bloqueio automático após o vencimento (mantendo sempre a tela de pagamento liberada para regularizar e desbloquear na hora).",
      },
      {
        type: "feature",
        text: "Botão de Solicitar Reembolso liberado dentro dos primeiros 30 dias após o primeiro pagamento confirmado e webhook automático do Mercado Pago para renovação.",
      },
      {
        type: "improvement",
        text: "Novos preços de lançamento mais acessíveis nos planos Essencial (R$ 29/mês), Profissional (R$ 49/mês) e Rede (R$ 89/mês).",
      },
    ],
  },
  {
    version: "1.11.0",
    date: "21/12/2026",
    title: "Paginação, Filtros Avançados na Agenda e Confirmação no WhatsApp",
    items: [
      {
        type: "feature",
        text: "Paginação nas telas de Agenda e Clientes (25 itens por página por padrão, com seletor para 10, 20, 25, 30, 50 ou 100 por página).",
      },
      {
        type: "feature",
        text: "Novos filtros avançados na Agenda: busca por nome/telefone, forma de pagamento, status de pagamento (Pago / A pagar), origem (Agendado / Sem Agendamento) e barbeiro.",
      },
      {
        type: "feature",
        text: "Seleção visual de múltiplos horários disponíveis ao cadastrar um atendimento na Agenda (substituindo o campo Término) e bloqueio automático no site.",
      },
      {
        type: "feature",
        text: "Botão 'Confirmar no WhatsApp' nos agendamentos e banner rápido logo após cadastrar um horário para abrir o WhatsApp com a mensagem pronta.",
      },
    ],
  },
  {
    version: "1.10.0",
    date: "21/12/2026",
    title: "Nova Navegação, Financeiro, Corte sem Agendamento e Horário Especial",
    items: [
      {
        type: "feature",
        text: "Nova aba Financeiro dedicada para lançar, editar e excluir gastos e mantimentos, com suporte a Gastos Recorrentes (mensais e anuais) e lembrete automático ao abrir o Painel.",
      },
      {
        type: "feature",
        text: "Cadastro de Corte sem Agendamento (Avulso) na Agenda sem bloquear horários online, com novo comparativo de Lucro via Agendamento vs Sem Agendamento no Painel.",
      },
      {
        type: "feature",
        text: "Horário Especial em Data Específica (ex: meio período) refletindo automaticamente para clientes e barbeiros.",
      },
      {
        type: "improvement",
        text: "Na tela do cliente (/agendar), agora é possível selecionar múltiplos serviços com botão Próximo (sem scroll automático forçado), e no admin aparecem apenas horários disponíveis para evitar conflitos.",
      },
      {
        type: "improvement",
        text: "Menu inferior mais limpo com 6 abas (Catálogo e Fotos dentro de Config, Backups por último, alerta de backup do dia no Painel e faixa verde compacta quando todos os clientes estão ativos).",
      },
    ],
  },
  {
    version: "1.9.0",
    date: "21/12/2026",
    title: "Suporte por Tickets (Chat com Imagens), Vitrine de Produtos e Garantia 30 Dias",
    items: [
      {
        type: "feature",
        text: "Nova área de Suporte & Tickets no topo do painel administrativo: abra chamados com texto e prints/imagens e acompanhe as respostas em formato de chat direto com a equipe Navalhete.",
      },
      {
        type: "feature",
        text: "Vitrine pública de Produtos na landing page da barbearia com carrinho de compras que envia o pedido direto para o WhatsApp e botão Ativo/Oculto no estoque.",
      },
      {
        type: "feature",
        text: "Programa de Parceiros (/parceiros) com comissão de 100% do 1º mês e Gerador de Contratos/Termos de Concordância (/contratos) para clientes e parceiros.",
      },
      {
        type: "improvement",
        text: "Retenção automática de backups de 7 dias no Firestore e Google Drive.",
      },
    ],
  },
  {
    version: "1.8.0",
    date: "21/12/2026",
    title: "Venda de Produtos, Estoque e Gastos / Mantimentos",
    items: [
      {
        type: "feature",
        text: "Nova aba Produtos para cadastrar pomadas, óleos e acessórios com valor de compra, valor de venda, margem automática e controle de estoque.",
      },
      {
        type: "feature",
        text: "Registro rápido de vendas com baixa automática de estoque, cálculo de taxas e lucro líquido real.",
      },
      {
        type: "feature",
        text: "Lançamento de gastos e mantimentos (secador, pentes, lâminas, aluguel) descontados no novo card Resultado Final no Bolso do Painel.",
      },
    ],
  },
  {
    version: "1.7.0",
    date: "21/12/2026",
    title: "Loja de Templates da Landing Page & Avisos de Mensalidade",
    items: [
      {
        type: "feature",
        text: "Nova Loja de Templates em Config: escolha e alterne entre temas visuais exclusivos (Clássico Navalha, Urban Street Neon, Royal Gentleman Gold e Minimal Studio Clean).",
      },
      {
        type: "feature",
        text: "Compra simplificada via WhatsApp/Pix com liberação automática no seu painel para ativar quando quiser.",
      },
      {
        type: "improvement",
        text: "Lembrete amigável de vencimento no painel administrativo quando a mensalidade estiver em aberto.",
      },
    ],
  },
  {
    version: "1.6.0",
    date: "20/12/2026",
    title: "Relatório por Barbeiro, Edição de Serviços e Changelog",
    items: [
      {
        type: "feature",
        text: "Novo Relatório por Barbeiro no Painel: lucro bruto, líquido, taxas, ticket médio, tempo em cadeira, clientes exclusivos (que cortam só com ele) e resumo copiável para WhatsApp.",
      },
      {
        type: "feature",
        text: "Agora é possível alterar o(s) serviço(s) de um agendamento mesmo depois de confirmado ou pago — com recálculo automático do valor bruto, taxa e lucro líquido.",
      },
      {
        type: "feature",
        text: "Suporte a Domínio Próprio em Config para sua barbearia abrir com a própria URL exclusiva.",
      },
      {
        type: "feature",
        text: "Histórico de atualizações (Changelog) automático ao entrar em novas versões e acessível a qualquer momento em Config.",
      },
    ],
  },
  {
    version: "1.5.0",
    date: "20/12/2026",
    title: "Tema Light & Dark, Modo de Agendamento e Logo Própria",
    items: [
      {
        type: "feature",
        text: "Alternância entre Modo Claro e Modo Escuro em todas as telas do sistema.",
      },
      {
        type: "feature",
        text: "Escolha o fluxo de agendamento da barbearia: Agendamento Direto com Aprovação (1 clique) ou Solicitação via WhatsApp.",
      },
      {
        type: "feature",
        text: "Upload da própria logo da barbearia e liberação de e-mails da equipe/funcionários direto em Config.",
      },
      {
        type: "fix",
        text: "Login Google estabilizado em projeto dedicado sem bloqueio de popup no Chrome e Safari.",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "19/12/2026",
    title: "Lançamento Navalhete — Gestão Completa para Barbearias",
    items: [
      {
        type: "feature",
        text: "Dashboard financeiro com Bruto, Taxas decimais (ex: 0,37%), Líquido, gráfico semanal clicável e ranking de clientes fiéis (apenas cortes pagos).",
      },
      {
        type: "feature",
        text: "Agenda inteligente com multi-serviços, duração personalizada, horários livres copiáveis e parser automático de mensagens do WhatsApp.",
      },
      {
        type: "feature",
        text: "Base de clientes com alertas de inativos, mensagens com macros e backup completo (JSON, Google Drive e diário automático).",
      },
    ],
  },
];

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number(n) || 0);
  const pb = b.split(".").map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Retorna todas as versões estritamente mais novas que `lastSeenVersion`.
 * Se `lastSeenVersion` for nulo (usuário ainda não clicou em "Entendi"), retorna todas as versões disponíveis.
 */
export function getUnseenChangelog(
  lastSeenVersion: string | null
): ChangelogEntry[] {
  if (!lastSeenVersion) {
    return CHANGELOG;
  }
  return CHANGELOG.filter((entry) => compareSemver(entry.version, lastSeenVersion) > 0);
}
