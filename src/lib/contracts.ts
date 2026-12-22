export interface ContractDocument {
  title: string;
  subtitle: string;
  dateLabel: string;
  clauses: Array<{ heading: string; body: string }>;
}

export function buildTermsOfUseClauses(dateLabel: string): ContractDocument {
  return {
    title: "TERMOS DE USO E POLÍTICA DA PLATAFORMA — NAVALHETE",
    subtitle: "Regras gerais de utilização do sistema SaaS Navalhete para barbearias e estabelecimentos parceiros",
    dateLabel,
    clauses: [
      {
        heading: "1. ACEITAÇÃO DOS TERMOS",
        body: "Ao acessar, cadastrar uma barbearia, utilizar o período gratuito de teste ou contratar qualquer plano da plataforma NAVALHETE, o usuário declara ter lido, compreendido e concordado integralmente com estes Termos de Uso. Caso não concorde com qualquer disposição, não deverá utilizar o sistema.",
      },
      {
        heading: "2. DESCRIÇÃO DO SERVIÇO",
        body: "O NAVALHETE é uma plataforma online (SaaS) voltada à gestão de barbearias, incluindo página pública personalizada, agendamento online, gestão de clientes, estoque e vendas de produtos, controle financeiro, relatórios gerenciais, backups em nuvem e suporte via tickets.",
      },
      {
        heading: "3. PERÍODO GRATUITO DE TESTE (30 DIAS)",
        body: "Toda nova barbearia cadastrada recebe uma licença de teste gratuita de 30 (trinta) dias corridos, sem cobrança inicial. Durante esse período, o estabelecimento pode avaliar todas as funcionalidades disponíveis. Ao término dos 30 dias, o uso contínuo depende da ativação de um plano pago.",
      },
      {
        heading: "4. ASSINATURA, PAGAMENTO E EMISSÃO DO CONTRATO",
        body: "A assinatura pode ser ativada a qualquer momento pela área de Assinatura do painel administrativo, via Pix ou Cartão de Crédito recorrente (processados pelo Mercado Pago). O contrato nominal de prestação de serviço é preenchido e disponibilizado automaticamente no painel somente após a confirmação do pagamento. Não há fidelidade contratual: o cliente pode cancelar a recorrência quando desejar.",
      },
      {
        heading: "5. INADIMPLÊNCIA E SUSPENSÃO AUTOMÁTICA",
        body: "Caso a licença de teste encerre sem ativação de plano ou ocorra falta de pagamento na renovação mensal, o site público da barbearia e as funcionalidades administrativas serão automaticamente suspensos até a regularização. A área de Pagamento e a área de Suporte (Tickets) permanecem sempre acessíveis para regularização imediata.",
      },
      {
        heading: "6. RESPONSABILIDADE PELOS DADOS E CONTEÚDO (LGPD)",
        body: "A barbearia é a única controladora e responsável pelos dados de seus clientes, agendamentos, preços, fotos e informações inseridas no sistema. O NAVALHETE mantém os dados de cada barbearia em ambiente isolado e oferece ferramenta de exportação de backup completo (.json) a qualquer tempo.",
      },
      {
        heading: "7. SUPORTE TÉCNICO E DISPONIBILIDADE",
        body: "O suporte técnico é prestado diretamente pela área de Suporte (Tickets com texto e prints) dentro do painel administrativo e pelo canal oficial de WhatsApp. O NAVALHETE emprega boas práticas para manter alta disponibilidade, podendo realizar manutenções programadas e atualizações contínuas de segurança.",
      },
      {
        heading: "8. PROPRIEDADE INTELECTUAL E USO INDEVIDO",
        body: "O código-fonte, marcas, layout e identidade visual do NAVALHETE pertencem exclusivamente ao seu desenvolvedor. É proibida a cópia, engenharia reversa, revenda não autorizada ou uso da plataforma para fins ilícitos, sob pena de suspensão imediata da conta.",
      },
    ],
  };
}

export interface ClientContractData {
  barbershopName: string;
  responsibleName: string;
  documentId: string; // CPF ou CNPJ
  phone: string;
  planName: string;
  monthlyPriceLabel: string;
  dateLabel: string;
}

export interface PartnerContractData {
  partnerName: string;
  documentId: string; // CPF
  phone: string;
  email: string;
  pixKey: string;
  referralCode: string;
  dateLabel: string;
}

export function buildClientContractClauses(data: ClientContractData) {
  const shop = data.barbershopName.trim() || "[NOME DA BARBEARIA]";
  const resp = data.responsibleName.trim() || "[NOME DO RESPONSÁVEL]";
  const docId = data.documentId.trim() || "[CPF/CNPJ]";
  const phone = data.phone.trim() || "[WHATSAPP]";
  const plan = data.planName.trim() || "Plano Profissional";
  const price = data.monthlyPriceLabel.trim() || "R$ 49,90/mês";

  return {
    title: "TERMO DE ADESÃO E CONCORDÂNCIA — LICENÇA DE USO NAVALHETE",
    subtitle: `Contratante: ${shop} • Responsável: ${resp} (${docId}) • Contato: ${phone}`,
    dateLabel: data.dateLabel,
    clauses: [
      {
        heading: "1. OBJETO DO CONTRATO",
        body: `O presente termo formaliza a contratação da plataforma SaaS NAVALHETE pela barbearia ${shop}, representada por ${resp} (${docId}), contemplando página pública de agendamento, painel administrativo, controle financeiro, estoque/produtos, base de clientes e backup em nuvem, conforme o plano escolhido (${plan} — ${price}).`,
      },
      {
        heading: "2. LICENÇA DE TESTE GRATUITA (30 DIAS)",
        body: "O CONTRATANTE recebe 30 (trinta) dias corridos gratuitos de licença de teste para utilizar todas as funcionalidades do NAVALHETE sem compromisso e sem necessidade de pagamento inicial. Ao concluir o período de teste e optar pela ativação da assinatura via Pix ou Cartão de Crédito recorrente (Mercado Pago), o CONTRATANTE declara ter avaliado e aprovado integralmente o sistema.",
      },
      {
        heading: "3. MENSALIDADE, VENCIMENTO E SUSPENSÃO",
        body: `O valor da assinatura é de ${price}, com pagamento mensal recorrente na data de vencimento combinada. Não há fidelidade contratual: o cancelamento pode ser solicitado a qualquer momento antes do próximo vencimento. Em caso de inadimplência após o vencimento, o painel exibirá aviso de regularização e o acesso público e administrativo poderá ser temporariamente suspenso até a confirmação do pagamento.`,
      },
      {
        heading: "4. SUPORTE TÉCNICO E ATUALIZAÇÕES",
        body: "Estão inclusas as atualizações contínuas de segurança, melhorias de sistema e suporte direto via área de Tickets (com envio de texto e imagens) dentro do próprio painel administrativo, além de atendimento via WhatsApp comercial.",
      },
      {
        heading: "5. DADOS E PRIVACIDADE (LGPD)",
        body: "Todos os dados cadastrados (clientes, agendamentos, serviços, fotos e financeiro) pertencem exclusivamente à barbearia contratante, sendo mantidos em ambiente isolado e com opção de exportação completa em backup (.json) a qualquer momento.",
      },
      {
        heading: "6. ACEITE E CONCORDÂNCIA",
        body: `Ao assinar ou confirmar o aceite deste termo por meio eletrônico/WhatsApp, ${resp} declara ter lido, compreendido e concordado integralmente com todas as cláusulas acima.`,
      },
    ],
  };
}

export function buildPartnerContractClauses(data: PartnerContractData) {
  const name = data.partnerName.trim() || "[NOME DO PARCEIRO]";
  const docId = data.documentId.trim() || "[CPF]";
  const phone = data.phone.trim() || "[WHATSAPP]";
  const email = data.email.trim() || "[E-MAIL]";
  const pix = data.pixKey.trim() || "[CHAVE PIX]";
  const code = data.referralCode.trim() || "[CÓDIGO]";

  return {
    title: "TERMO DE PARCERIA COMERCIAL E COMISSIONAMENTO — NAVALHETE",
    subtitle: `Parceiro(a): ${name} (${docId}) • WhatsApp: ${phone} • Pix: ${pix} • Código: ${code}`,
    dateLabel: data.dateLabel,
    clauses: [
      {
        heading: "1. OBJETO DA PARCERIA",
        body: `O presente instrumento regula a participação de ${name} (${docId}, e-mail ${email}) no Programa de Parceiros da plataforma NAVALHETE, atuando de forma independente na indicação de barbearias interessadas na contratação do sistema.`,
      },
      {
        heading: "2. REMUNERAÇÃO (100% DO 1º MÊS FECHADO)",
        body: `Para cada barbearia indicada pelo PARCEIRO (identificada pelo código ${code} ou registro prévio na plataforma) que efetivamente fechar negócio e confirmar o pagamento da primeira mensalidade, o PARCEIRO receberá a título de comissão 100% (cem por cento) do valor líquido do 1º (primeiro) mês pago por aquele cliente, creditado na chave Pix ${pix}.`,
      },
      {
        heading: "3. PERÍODO DE TESTE, VALIDADE E COMPENSAÇÃO DE SALDO NEGATIVO",
        body: "Toda nova barbearia indicada tem direito a 30 (trinta) dias gratuitos de teste. Caso o período de teste expire sem pagamento, a indicação fica inválida enquanto pendente, voltando a valer comissão caso o cliente efetue o primeiro pagamento futuramente. A comissão do PARCEIRO (100% do valor líquido da 1ª mensalidade paga) é liberada na confirmação do primeiro pagamento. Em caso de cancelamento ou estorno (chargeback) de uma venda cuja comissão já tenha sido repassada, o valor correspondente será lançado como saldo negativo (dívida) na conta do PARCEIRO e abatido automaticamente das próximas indicações fechadas.",
      },
      {
        heading: "4. INEXISTÊNCIA DE VÍNCULO EMPREGATÍCIO",
        body: "A presente parceria é estritamente comercial e autônoma, não gerando vínculo empregatício, societário, subordinação ou exclusividade entre o PARCEIRO e o NAVALHETE.",
      },
      {
        heading: "5. BOAS PRÁTICAS DE DIVULGAÇÃO",
        body: "O PARCEIRO compromete-se a apresentar informações verdadeiras sobre planos, funcionalidades e garantia do sistema, sem promessas enganosas ou uso indevido da marca.",
      },
      {
        heading: "6. ACEITE E CONCORDÂNCIA",
        body: `Ao aceitar este termo eletronicamente ou enviá-lo via WhatsApp, ${name} declara ciência e concordância total com as regras de comissionamento e com a cláusula de estorno em caso de reembolso do cliente no 1º mês.`,
      },
    ],
  };
}
