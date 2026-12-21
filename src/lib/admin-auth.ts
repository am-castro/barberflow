import { NextRequest } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import { evaluateTenantBilling } from "@/lib/billing";
import { ensureDemoTenantSeeded } from "@/lib/demo-seed";
import { getTenant } from "@/lib/tenants-store";

export const SUPER_ADMIN_EMAILS = [
  "antoniomarcos.mc36@gmail.com",
  "amkingplayer@gmail.com",
] as const;

export interface VerifiedUser {
  email: string;
  displayName?: string;
  photoUrl?: string;
  isSuperAdmin: boolean;
}

export class AdminAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isSuperAdminEmail(email: string): boolean {
  return (SUPER_ADMIN_EMAILS as readonly string[]).includes(
    normalizeEmail(email)
  );
}

export async function verifyFirebaseUser(
  request: NextRequest
): Promise<VerifiedUser> {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    throw new AdminAuthError("Faça login com sua conta Google para continuar.", 401);
  }

  const apiKey =
    process.env.FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new AdminAuthError("Firebase API Key não configurada no servidor.", 500);
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
      cache: "no-store",
    }
  );

  if (!lookupRes.ok) {
    throw new AdminAuthError("Sessão expirada ou inválida. Faça login novamente.", 401);
  }

  const lookupData = (await lookupRes.json()) as {
    users?: Array<{
      email?: string;
      displayName?: string;
      photoUrl?: string;
    }>;
  };

  const user = lookupData.users?.[0];
  const email = user?.email ? normalizeEmail(user.email) : "";
  if (!email) {
    throw new AdminAuthError("Não foi possível identificar o e-mail da conta.", 401);
  }

  return {
    email,
    displayName: user?.displayName,
    photoUrl: user?.photoUrl,
    isSuperAdmin: isSuperAdminEmail(email),
  };
}

export async function verifySuperAdminRequest(
  request: NextRequest
): Promise<VerifiedUser> {
  const user = await verifyFirebaseUser(request);
  if (!user.isSuperAdmin) {
    throw new AdminAuthError(
      `Acesso restrito ao administrador da plataforma (${user.email} não autorizado).`,
      403
    );
  }
  return user;
}

export async function verifyTenantAdminRequest(
  request: NextRequest,
  slug: string,
  options?: { allowWhenLocked?: boolean }
): Promise<VerifiedUser> {
  // Barbearia modelo (demo) permite acesso livre ao painel quando ativa
  if (slug === SAAS_INFO.demoSlug) {
    await ensureDemoTenantSeeded().catch(() => {});
    const demoTenant = await getTenant(slug);
    const authHeader = request.headers.get("authorization") ?? "";
    if (authHeader.startsWith("Bearer ") && authHeader.length > 10) {
      try {
        const verified = await verifyFirebaseUser(request);
        if (verified.isSuperAdmin) return verified;
      } catch {
        // fallback para visitante demo
      }
    }
    if (demoTenant && !demoTenant.active) {
      throw new AdminAuthError(
        "Este estabelecimento está temporariamente inativo. O responsável já foi notificado.",
        403
      );
    }
    const method = request.method.toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      throw new AdminAuthError(
        "Modo Demonstração (dados simulados): por segurança, alterações não são salvas na barbearia modelo.",
        403
      );
    }
    return {
      email: "demo@navalhete.app",
      displayName: "Visitante Demo",
      isSuperAdmin: false,
    };
  }

  const user = await verifyFirebaseUser(request);
  const tenant = await getTenant(slug);

  if (!tenant) {
    throw new AdminAuthError("Barbearia não encontrada.", 404);
  }

  // Super admins podem gerenciar qualquer barbearia (mesmo desativada)
  if (user.isSuperAdmin) {
    return user;
  }

  const allowed = tenant.adminEmails.map(normalizeEmail);
  if (!allowed.includes(user.email)) {
    throw new AdminAuthError(
      `O e-mail ${user.email} não tem permissão para acessar o painel de "${tenant.name}".`,
      403
    );
  }

  const billing = evaluateTenantBilling(tenant);
  if (billing.locked && !options?.allowWhenLocked) {
    throw new AdminAuthError(
      billing.lockReason === "trial_expired"
        ? "Seu período gratuito de 30 dias encerrou. Ative sua assinatura na área de Pagamento para liberar o sistema."
        : billing.lockReason === "subscription_overdue"
          ? "Sua mensalidade está vencida. Regularize o pagamento na área de Assinatura para liberar o sistema."
          : "Esta barbearia está temporariamente desativada. Regularize na área de Pagamento ou fale com o suporte.",
      403
    );
  }

  return user;
}
