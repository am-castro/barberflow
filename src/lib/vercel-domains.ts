export interface DnsInstruction {
  type: "A" | "CNAME";
  name: string;
  value: string;
}

export interface VercelDomainStatus {
  automated: boolean;
  configured: boolean;
  verified: boolean;
  message: string;
  dnsInstructions: DnsInstruction[];
}

export function getDnsInstructionsForDomain(domain: string): DnsInstruction[] {
  const parts = domain.split(".");
  // Apex domain (ex: barbearia.com ou barbearia.com.br) vs subdomain (ex: www.barbearia.com.br ou agendar.barbearia.com)
  const isBrApex =
    parts.length === 3 &&
    parts[2] === "br" &&
    ["com", "net", "org", "ind", "edu", "gov", "art", "emp"].includes(parts[1]);
  const isApex = parts.length === 2 || isBrApex;

  if (isApex) {
    return [
      { type: "A", name: "@", value: "76.76.21.21" },
      { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
    ];
  }

  return [
    { type: "CNAME", name: parts[0], value: "cname.vercel-dns.com" },
  ];
}

function getVercelCreds() {
  const token = (process.env.VERCEL_API_TOKEN ?? "").trim();
  const projectId = (
    process.env.VERCEL_PROJECT_ID ?? "navalhete"
  ).trim();
  const teamId = (process.env.VERCEL_TEAM_ID ?? "").trim();
  return { token, projectId, teamId };
}

function teamQuery(teamId: string): string {
  return teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
}

export async function addDomainToVercel(
  domain: string
): Promise<VercelDomainStatus> {
  const dnsInstructions = getDnsInstructionsForDomain(domain);
  const { token, projectId, teamId } = getVercelCreds();

  if (!token) {
    return {
      automated: false,
      configured: false,
      verified: false,
      message:
        "Domínio salvo! Configure o DNS abaixo onde comprou o domínio e ative a variável VERCEL_API_TOKEN para registro automático na Vercel.",
      dnsInstructions,
    };
  }

  const res = await fetch(
    `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains${teamQuery(teamId)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: domain }),
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    verified?: boolean;
    error?: { code?: string; message?: string };
  };

  if (!res.ok && data?.error?.code !== "domain_already_in_use") {
    throw new Error(
      data?.error?.message || "Não foi possível registrar o domínio na Vercel."
    );
  }

  return checkVercelDomainStatus(domain);
}

export async function checkVercelDomainStatus(
  domain: string
): Promise<VercelDomainStatus> {
  const dnsInstructions = getDnsInstructionsForDomain(domain);
  const { token, teamId } = getVercelCreds();

  if (!token) {
    return {
      automated: false,
      configured: false,
      verified: false,
      message:
        "Aponte o DNS abaixo no seu provedor de domínio (Registro.br, GoDaddy, Hostinger, Cloudflare).",
      dnsInstructions,
    };
  }

  const res = await fetch(
    `https://api.vercel.com/v6/domains/${encodeURIComponent(domain)}/config${teamQuery(teamId)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    return {
      automated: true,
      configured: false,
      verified: false,
      message: "Aguardando propagação do DNS no seu provedor de domínio.",
      dnsInstructions,
    };
  }

  const cfg = (await res.json()) as { misconfigured?: boolean };
  const configured = cfg.misconfigured === false;

  return {
    automated: true,
    configured,
    verified: configured,
    message: configured
      ? "Domínio ativo e SSL HTTPS configurado com sucesso!"
      : "Domínio registrado automaticamente na Vercel! Agora adicione os registros DNS abaixo no local onde você comprou o domínio.",
    dnsInstructions,
  };
}

export async function removeDomainFromVercel(domain: string): Promise<void> {
  const { token, projectId, teamId } = getVercelCreds();
  if (!token || !domain) return;

  await fetch(
    `https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domain)}${teamQuery(teamId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  ).catch(() => {});
}
