import crypto from "crypto";

const MP_API_BASE = "https://api.mercadopago.com";

export function getMercadoPagoAccessToken(): string {
  return (process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").trim();
}

export function isMercadoPagoConfigured(): boolean {
  return getMercadoPagoAccessToken().length > 10;
}

export function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    "https://navalhete.vercel.app";
  const normalized = raw.startsWith("http") ? raw : `https://${raw}`;
  return normalized.replace(/\/+$/, "");
}

async function mpFetch<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<T> {
  const token = getMercadoPagoAccessToken();
  if (!token) {
    throw new Error(
      "Mercado Pago ainda não configurado no servidor (variável MERCADOPAGO_ACCESS_TOKEN ausente)."
    );
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    ...(options.idempotencyKey
      ? { "X-Idempotency-Key": options.idempotencyKey }
      : {}),
  };

  const res = await fetch(`${MP_API_BASE}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const detail =
      (typeof data.message === "string" && data.message) ||
      (Array.isArray(data.cause) &&
        typeof (data.cause[0] as { description?: string })?.description === "string" &&
        (data.cause[0] as { description: string }).description) ||
      `Erro Mercado Pago (${res.status})`;
    throw new Error(detail);
  }

  return data as T;
}

export function buildExternalReference(input: {
  slug: string;
  planId?: string;
  monthRef?: string;
  templateId?: string;
}): string {
  const parts = [`tenant:${input.slug}`];
  if (input.planId) parts.push(`plan:${input.planId}`);
  if (input.monthRef) parts.push(`month:${input.monthRef}`);
  if (input.templateId) parts.push(`template:${input.templateId}`);
  return parts.join("|");
}

export function parseExternalReference(ref: string | undefined | null): {
  slug: string;
  planId: string;
  monthRef?: string;
  templateId?: string;
} | null {
  if (!ref || typeof ref !== "string") return null;
  const map: Record<string, string> = {};
  for (const part of ref.split("|")) {
    const idx = part.indexOf(":");
    if (idx > 0) {
      map[part.slice(0, idx)] = part.slice(idx + 1);
    }
  }
  if (!map.tenant) return null;
  return {
    slug: map.tenant,
    planId: map.plan || "profissional",
    ...(map.month ? { monthRef: map.month } : {}),
    ...(map.template ? { templateId: map.template } : {}),
  };
}

export interface PixPaymentResult {
  paymentId: string;
  status: string;
  amountBRL: number;
  qrCode: string;
  qrCodeBase64: string;
  ticketUrl: string;
  expiresAt: string | null;
}

export async function createMercadoPagoPixPayment(input: {
  slug: string;
  tenantName: string;
  planId: string;
  planName: string;
  amountCents: number;
  payerEmail: string;
  payerName?: string;
  monthRef: string;
}): Promise<PixPaymentResult> {
  const amountBRL = Number((input.amountCents / 100).toFixed(2));
  const externalRef = buildExternalReference({
    slug: input.slug,
    planId: input.planId,
    monthRef: input.monthRef,
  });

  const payload = {
    transaction_amount: amountBRL,
    description: `Navalhete — Plano ${input.planName} (${input.tenantName})`,
    payment_method_id: "pix",
    external_reference: externalRef,
    notification_url: `${getAppBaseUrl()}/api/webhooks/mercadopago`,
    payer: {
      email: input.payerEmail,
      first_name: (input.payerName || input.tenantName).slice(0, 60),
    },
  };

  interface MpPaymentResponse {
    id: number | string;
    status: string;
    date_of_expiration?: string;
    point_of_interaction?: {
      transaction_data?: {
        qr_code?: string;
        qr_code_base64?: string;
        ticket_url?: string;
      };
    };
  }

  const data = await mpFetch<MpPaymentResponse>("/v1/payments", {
    method: "POST",
    body: JSON.stringify(payload),
    idempotencyKey: `pix-${input.slug}-${input.monthRef}-${crypto.randomUUID()}`,
  });

  const tx = data.point_of_interaction?.transaction_data;
  return {
    paymentId: String(data.id),
    status: String(data.status ?? "pending"),
    amountBRL,
    qrCode: tx?.qr_code ?? "",
    qrCodeBase64: tx?.qr_code_base64 ?? "",
    ticketUrl: tx?.ticket_url ?? "",
    expiresAt: data.date_of_expiration ?? null,
  };
}

export async function createMercadoPagoTemplatePixPayment(input: {
  slug: string;
  tenantName: string;
  templateId: string;
  templateName: string;
  amountCents: number;
  payerEmail: string;
  payerName?: string;
}): Promise<PixPaymentResult> {
  const amountBRL = Number((input.amountCents / 100).toFixed(2));
  const externalRef = buildExternalReference({
    slug: input.slug,
    templateId: input.templateId,
  });

  const payload = {
    transaction_amount: amountBRL,
    description: `Navalhete — Template ${input.templateName} (${input.tenantName})`,
    payment_method_id: "pix",
    external_reference: externalRef,
    notification_url: `${getAppBaseUrl()}/api/webhooks/mercadopago`,
    payer: {
      email: input.payerEmail,
      first_name: (input.payerName || input.tenantName).slice(0, 60),
    },
  };

  interface MpPaymentResponse {
    id: number | string;
    status: string;
    date_of_expiration?: string;
    point_of_interaction?: {
      transaction_data?: {
        qr_code?: string;
        qr_code_base64?: string;
        ticket_url?: string;
      };
    };
  }

  const data = await mpFetch<MpPaymentResponse>("/v1/payments", {
    method: "POST",
    body: JSON.stringify(payload),
    idempotencyKey: `tpl-${input.slug}-${input.templateId}-${crypto.randomUUID()}`,
  });

  const tx = data.point_of_interaction?.transaction_data;
  return {
    paymentId: String(data.id),
    status: String(data.status ?? "pending"),
    amountBRL,
    qrCode: tx?.qr_code ?? "",
    qrCodeBase64: tx?.qr_code_base64 ?? "",
    ticketUrl: tx?.ticket_url ?? "",
    expiresAt: data.date_of_expiration ?? null,
  };
}

export interface MpPaymentDetails {
  id: string;
  status: string;
  statusDetail: string;
  amountCents: number;
  paymentMethodId: string;
  externalReference: string | null;
  dateApproved: string | null;
}

export async function getMercadoPagoPayment(
  paymentId: string
): Promise<MpPaymentDetails> {
  interface RawPayment {
    id: number | string;
    status?: string;
    status_detail?: string;
    transaction_amount?: number;
    payment_method_id?: string;
    external_reference?: string;
    date_approved?: string;
  }
  const data = await mpFetch<RawPayment>(
    `/v1/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET" }
  );
  return {
    id: String(data.id),
    status: String(data.status ?? "pending"),
    statusDetail: String(data.status_detail ?? ""),
    amountCents: Math.round(Number(data.transaction_amount ?? 0) * 100),
    paymentMethodId: String(data.payment_method_id ?? "pix"),
    externalReference: data.external_reference ?? null,
    dateApproved: data.date_approved ?? null,
  };
}

export interface RecurringSubscriptionResult {
  preapprovalId: string;
  status: string;
  initPoint: string;
}

export async function createMercadoPagoSubscription(input: {
  slug: string;
  tenantName: string;
  planId: string;
  planName: string;
  amountCents: number;
  payerEmail: string;
}): Promise<RecurringSubscriptionResult> {
  const amountBRL = Number((input.amountCents / 100).toFixed(2));
  const externalRef = buildExternalReference({
    slug: input.slug,
    planId: input.planId,
  });

  const payload = {
    reason: `Assinatura Mensal Navalhete — Plano ${input.planName} (${input.tenantName})`,
    external_reference: externalRef,
    payer_email: input.payerEmail,
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: amountBRL,
      currency_id: "BRL",
    },
    back_url: `${getAppBaseUrl()}/${input.slug}/admin?tab=billing&mp_return=1`,
    status: "pending",
  };

  interface RawPreapproval {
    id: string;
    status?: string;
    init_point?: string;
    sandbox_init_point?: string;
  }

  const data = await mpFetch<RawPreapproval>("/preapproval", {
    method: "POST",
    body: JSON.stringify(payload),
    idempotencyKey: `sub-${input.slug}-${crypto.randomUUID()}`,
  });

  return {
    preapprovalId: String(data.id),
    status: String(data.status ?? "pending"),
    initPoint: data.init_point || data.sandbox_init_point || "",
  };
}

export interface MpSubscriptionDetails {
  id: string;
  status: string;
  externalReference: string | null;
  amountCents: number;
  payerEmail: string | null;
  nextPaymentDate: string | null;
}

export async function getMercadoPagoSubscription(
  preapprovalId: string
): Promise<MpSubscriptionDetails> {
  interface RawSub {
    id: string;
    status?: string;
    external_reference?: string;
    payer_email?: string;
    next_payment_date?: string;
    auto_recurring?: {
      transaction_amount?: number;
    };
  }
  const data = await mpFetch<RawSub>(
    `/preapproval/${encodeURIComponent(preapprovalId)}`,
    { method: "GET" }
  );
  return {
    id: String(data.id),
    status: String(data.status ?? "pending"),
    externalReference: data.external_reference ?? null,
    amountCents: Math.round(
      Number(data.auto_recurring?.transaction_amount ?? 0) * 100
    ),
    payerEmail: data.payer_email ?? null,
    nextPaymentDate: data.next_payment_date ?? null,
  };
}

export async function cancelMercadoPagoSubscription(
  preapprovalId: string
): Promise<void> {
  await mpFetch(`/preapproval/${encodeURIComponent(preapprovalId)}`, {
    method: "PUT",
    body: JSON.stringify({ status: "cancelled" }),
  });
}

export async function refundMercadoPagoPayment(
  paymentId: string
): Promise<{ id: string; status: string }> {
  interface RawRefund {
    id?: number | string;
    status?: string;
  }
  const data = await mpFetch<RawRefund>(
    `/v1/payments/${encodeURIComponent(paymentId)}/refunds`,
    {
      method: "POST",
      body: JSON.stringify({}),
      idempotencyKey: `refund-${paymentId}`,
    }
  );
  return {
    id: String(data.id ?? paymentId),
    status: String(data.status ?? "approved"),
  };
}
