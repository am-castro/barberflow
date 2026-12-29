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

export const APP_VERSION = "1.10.0";

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.10.0",
    date: "29/12/2026",
    title: "Venda de Produtos Direto no Pagamento do Atendimento",
    items: [
      {
        type: "feature",
        text: "Ao confirmar ou editar o pagamento de um serviço, agora é possível incluir produtos do estoque com quantidade e total somado na hora, dando baixa automática no estoque.",
      },
      {
        type: "feature",
        text: "Os produtos vendidos ficam vinculados e visíveis no card do atendimento na Agenda e também no histórico de Estoque → Vendas (com selo 'Via atendimento').",
      },
    ],
  },
  {
    version: "1.9.0",
    date: "22/12/2026",
    title: "Agenda em Calendário por Padrão e Preferências Salvas na Nuvem",
    items: [
      {
        type: "improvement",
        text: "Atendimentos já pagos e com horário encerrado agora ocultam os botões de ação (WhatsApp, Remarcar e Cancelar) automaticamente; basta tocar no card para exibir as opções (atendimentos futuros já pagos continuam com os botões visíveis).",
      },
      {
        type: "feature",
        text: "A Agenda agora abre por padrão no formato de Calendário e no filtro de pendentes ('A pagar'), com botão 'Restaurar padrão'.",
      },
      {
        type: "feature",
        text: "Todas as preferências do usuário (aba ativa, modo Calendário/Lista, filtros da Agenda e versão lida do changelog) agora são salvas no banco de dados por conta e sincronizam entre celular e computador.",
      },
    ],
  },
  {
    version: "1.8.2",
    date: "22/12/2026",
    title: "Manter Aba Atual ao Recarregar a Tela",
    items: [
      {
        type: "improvement",
        text: "A aba selecionada no painel agora é preservada ao recarregar a página (arrastar para baixo no celular ou F5 no computador), sem voltar automaticamente para o Painel.",
      },
    ],
  },
  {
    version: "1.8.1",
    date: "22/12/2026",
    title: "Privacidade no Painel Demo e Contato WhatsApp no Rodapé",
    items: [
      {
        type: "fix",
        text: "Substituídos e-mails administrativos na barbearia demonstração (Barbearia Prime) por dados fictícios e ocultada a lista de superadministradores para contas comuns.",
      },
      {
        type: "improvement",
        text: "Adicionado botão de contato direto via WhatsApp no rodapé com mensagem identificando a origem do site.",
      },
    ],
  },
  {
    version: "1.8.0",
    date: "22/12/2026",
    title: "Novo Design Minimalista, Dashboard Enxuto e Layout Widescreen",
    items: [
      {
        type: "improvement",
        text: "Paleta visual refinada em todo o painel do Navalhete: superfícies neutras em tons escuros com um único destaque principal, eliminando excesso de cores competindo na tela.",
      },
      {
        type: "improvement",
        text: "Dashboard focado apenas nos indicadores executivos essenciais (Líquido, Previsto, Atendimentos, Resultado no Bolso, Movimento e Serviços). O destaque de Clientes Mais Frequentes foi movido para a aba Clientes.",
      },
      {
        type: "feature",
        text: "Novo layout otimizado para telas maiores (desktop/widescreen): barra lateral fixa de navegação, área de conteúdo ampliada e grades multi-coluna em Painel, Agenda, Clientes, Estoque e Financeiro.",
      },
    ],
  },
  {
    version: "1.7.0",
    date: "22/12/2026",
    title: "Desconto no Pagamento, Aniversários e Calendário Mensal",
    items: [
      {
        type: "feature",
        text: "Opção de aplicar desconto (em reais ou atalhos -R$5, -R$10, -10%) ao marcar um atendimento como pago, com cálculo automático do líquido e resumo de descontos no Dashboard.",
      },
      {
        type: "feature",
        text: "Campo opcional de data de aniversário no cadastro/edição de clientes e alerta automático de Aniversariantes do Dia no Painel e na aba Clientes.",
      },
      {
        type: "feature",
        text: "Calendário Mensal de Aniversários na aba Clientes com navegação por mês e envio de parabéns em 1 clique no WhatsApp usando modelo editável em Config → Ajustes.",
      },
    ],
  },
  {
    version: "1.6.2",
    date: "22/12/2026",
    title: "Atualização de Preço do Plano Essencial",
    items: [
      {
        type: "improvement",
        text: "Atualizado o valor do plano Essencial para R$ 39/mês na página inicial, checkout Mercado Pago e painel Master.",
      },
    ],
  },
  {
    version: "1.6.1",
    date: "22/12/2026",
    title: "Ícones Temáticos na Loja de Templates",
    items: [
      {
        type: "improvement",
        text: "Substituído o ícone genérico da Loja de Templates por ícones próprios para cada estilo (Coroa no Royal Gold, Tesoura no Classic Dark, Chama no Urban Street e Layout no Minimal Studio).",
      },
    ],
  },
  {
    version: "1.6.0",
    date: "22/12/2026",
    title: "Total de Gorjetas no Período no Dashboard",
    items: [
      {
        type: "feature",
        text: "O card Líquido (Pago) do Painel agora exibe separadamente o total de Gorjetas recebidas no período selecionado (e a quantidade de atendimentos com gorjeta).",
      },
    ],
  },
  {
    version: "1.5.1",
    date: "22/12/2026",
    title: "Layout Lado a Lado para Horários Sobrepostos no Calendário",
    items: [
      {
        type: "fix",
        text: "Corrigida a sobreposição de cards na visão de Calendário: agendamentos com horários conflitantes agora são divididos automaticamente em colunas lado a lado (estilo Google Calendar) sem cobrir um ao outro.",
      },
    ],
  },
  {
    version: "1.5.0",
    date: "22/12/2026",
    title: "Visão de Calendário (Grade Diária Interativa) na Agenda",
    items: [
      {
        type: "feature",
        text: "Novo botão 'Ver Calendário' na Agenda com grade vertical de horários do dia, linha vermelha em tempo real do horário atual, filtro rápido por barbeiro e blocos proporcionais à duração de cada atendimento.",
      },
      {
        type: "feature",
        text: "Toque em qualquer horário vago (+ Agendar às HH:MM) para abrir o cadastro já preenchido com data, horário e barbeiro; toque no valor ($ R$) para confirmar pagamento/gorjeta ou no bloco para editar.",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "22/12/2026",
    title: "Gorjeta Opcional ao Confirmar Pagamento",
    items: [
      {
        type: "feature",
        text: "Novo campo opcional de Gorjeta (com atalhos +R$5, +R$10, +R$20) ao marcar um atendimento como pago na Agenda, somando automaticamente ao faturamento bruto e ao lucro líquido no Painel e nos relatórios por barbeiro.",
      },
    ],
  },
  {
    version: "1.3.0",
    date: "22/12/2026",
    title: "Botão Unificado 'Novo' na Agenda e Encaixes em Dias Sem Horário Fixo",
    items: [
      {
        type: "improvement",
        text: "Unificados os botões de cadastro da Agenda em um único botão 'Novo', com abas no topo do modal para alternar entre 'Com Agendamento' e 'Sem Agendamento'.",
      },
      {
        type: "feature",
        text: "Agora é possível cadastrar agendamentos e serviços extras com horário manual mesmo em dias fechados ou sem horário fixo na barbearia.",
      },
    ],
  },
  {
    version: "1.2.0",
    date: "21/12/2026",
    title: "Portal Autenticado do Parceiro e Código de Indicação no Cadastro e Ajustes",
    items: [
      {
        type: "feature",
        text: "Novo Portal do Parceiro (/parceiros) com login Google, geração de link (?partner=CODIGO), saldo em tempo real (incluindo regra de saldo negativo em caso de cancelamento) e status ao vivo de cada barbearia indicada (Em Teste, Expirado/Inválido, Pago ou Cancelado).",
      },
      {
        type: "feature",
        text: "Campo opcional 'Alguém indicou o sistema Navalhete para você? Coloque o código aqui' no cadastro de novas barbearias.",
      },
      {
        type: "feature",
        text: "Novo campo 'Código de Parceiro / Indicação' em Config → Ajustes para barbearias que ainda não realizaram o primeiro pagamento.",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "21/12/2026",
    title: "Notificação de Tickets Respondidos pelo Suporte",
    items: [
      {
        type: "feature",
        text: "Quando o suporte responde um chamado, o painel exibe automaticamente um contador no botão 'Suporte' e uma faixa de aviso no topo para ver a resposta imediatamente.",
      },
    ],
  },
  {
    version: "1.0.1",
    date: "21/12/2026",
    title: "Melhoria na Contagem de Telas Mais Usadas",
    items: [
      {
        type: "improvement",
        text: "A contagem de uso da aba 'Painel (Início)' agora só é contabilizada quando o usuário clica nela, e não automaticamente ao abrir o aplicativo.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "21/12/2026",
    title: "Bem-vindo ao Navalhete!",
    items: [
      {
        type: "feature",
        text: "Seja muito bem-vindo(a) ao Navalhete! Sua barbearia agora conta com site exclusivo de agendamento 24h, gestão completa de agenda, clientes, estoque, financeiro, relatórios por barbeiro e backups automáticos.",
      },
      {
        type: "improvement",
        text: "Acompanhe sempre esta tela: todas as novidades, melhorias e correções das próximas versões aparecerão aqui automaticamente.",
      },
      {
        type: "improvement",
        text: "Precisando de ajuda ou querendo sugerir uma melhoria? Use o botão Suporte no topo do painel para falar diretamente com a nossa equipe.",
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

export function getUnseenChangelog(lastSeenVersion: string | null): ChangelogEntry[] {
  if (!lastSeenVersion) {
    return CHANGELOG.slice(0, 1);
  }
  const unseen = CHANGELOG.filter(
    (entry) => compareSemver(entry.version, lastSeenVersion) > 0
  );
  return unseen;
}
