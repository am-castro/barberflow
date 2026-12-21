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
        heading: "2. LICENÇA DE TESTE (30 DIAS GRÁTIS) E GARANTIA DE REEMBOLSO",
        body: "O CONTRATANTE recebe 30 (trinta) dias corridos gratuitos de licença de teste para utilizar todas as funcionalidades do NAVALHETE sem compromisso. Após o período de teste, o acesso continua mediante ativação da assinatura via Pix ou Cartão de Crédito recorrente (Mercado Pago). Além disso, caso solicite reembolso em até 30 (trinta) dias após o primeiro pagamento efetuado, o valor pago poderá ser estornado integralmente sem multas ou burocracia.",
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
        heading: "3. CLÁUSULA EXPRESSA DE REEMBOLSO E ESTORNO NO 1º MÊS",
        body: "O NAVALHETE oferece garantia de satisfação de 30 (trinta) dias aos novos clientes. Fica expressamente acordado que, caso o cliente indicado solicite reembolso/cancelamento dentro do primeiro mês (prazo de garantia de 30 dias), a comissão referente àquela indicação será integralmente estornada. Caso a comissão já tenha sido repassada ao PARCEIRO, este compromete-se a devolver o valor integral via Pix em até 5 (cinco) dias úteis ou autorizar o desconto/compensação automática na próxima indicação fechada.",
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
