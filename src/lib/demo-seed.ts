import { doc, setDoc } from "firebase/firestore";
import {
  BARBERS,
  DEFAULT_PAYMENT_METHODS,
  SAAS_INFO,
  SERVICES,
} from "@/config/barbershop";
import type { AppointmentRecord } from "@/lib/appointments-store";
import { saveCatalog } from "@/lib/catalog-store";
import { upsertCustomer } from "@/lib/customers-store";
import { getFirestoreDb } from "@/lib/firebase";
import {
  createExpense,
  listProducts,
  recordProductSale,
  upsertProduct,
} from "@/lib/inventory-store";
import { getFortalezaNow, minutesToTime, timeToMinutes } from "@/lib/schedule";
import {
  getDefaultScheduleSettings,
  saveScheduleSettings,
} from "@/lib/settings-store";
import {
  buildDemoTenantRecord,
  getTenant,
  upsertTenant,
} from "@/lib/tenants-store";

function addDaysIso(isoDate: string, deltaDays: number): string {
  const dt = new Date(`${isoDate}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DEMO_CUSTOMERS = [
  { phone: "00900000001", name: "Matheus Oliveira", notes: "Fade médio na zero, barba baixa" },
  { phone: "00900000002", name: "Gabriel Ferreira", notes: "Social na tesoura" },
  { phone: "00900000003", name: "Thiago Nogueira", notes: "Combo completo com toalha quente" },
  { phone: "00900000004", name: "Pedro Henrique Lima", notes: "Low fade navalhado" },
  { phone: "00900000005", name: "Rafael Martins", notes: "Barba desenhada" },
  { phone: "00900000006", name: "Lucas Cavalcante", notes: "Degradê + sobrancelha" },
  { phone: "00900000007", name: "André Luiz Rocha", notes: "Prefere horário da manhã" },
  { phone: "00900000008", name: "Felipe Alencar", notes: "Corte + pigmentação" },
  { phone: "00900000009", name: "Daniel Monteiro", notes: "Corte clássico" },
  { phone: "00900000010", name: "Vinícius Barbosa", notes: "Mid fade" },
  { phone: "00900000011", name: "Gustavo Pinheiro", notes: "Combo mensal" },
  { phone: "00900000012", name: "Eduardo Sampaio", notes: "Barba + pezinho" },
  // Clientes inativos (para demonstrar alerta de 2+ meses sem ir!)
  { phone: "00900000013", name: "Rodrigo Bezerra", notes: "Costumava cortar aos sábados" },
  { phone: "00900000014", name: "Caio Teixeira", notes: "Fade alto" },
  { phone: "00900000015", name: "Leonardo Vasconcelos", notes: "Social clássico" },
  { phone: "00900000016", name: "Bruno Queiroz", notes: "Combo completo" },
];

let seededInMemory = false;

/**
 * Cria automaticamente a barbearia demonstração `barbearia-prime` com bastante dados
 * realistas (serviços, barbeiros, clientes, histórico pago com taxas, próximos horários e inativos).
 */
export async function ensureDemoTenantSeeded(): Promise<void> {
  if (seededInMemory) return;
  const slug = SAAS_INFO.demoSlug;
  const existing = await getTenant(slug);
  if (existing) {
    seededInMemory = true;
    return;
  }

  const demoTenant = buildDemoTenantRecord();
  await upsertTenant(demoTenant);
  await saveCatalog(slug, { services: SERVICES, barbers: BARBERS });
  await saveScheduleSettings(slug, getDefaultScheduleSettings());

  for (const c of DEMO_CUSTOMERS) {
    await upsertCustomer(slug, c);
  }

  const { dateStr: todayIso } = getFortalezaNow();
  const db = getFirestoreDb();

  // Planilha de agendamentos realistas:
  // - 28 cortes pagos nos últimos 45 dias (com métodos de pagamento variados)
  // - 4 cortes antigos (72 a 98 dias atrás) para os 4 clientes inativos
  // - 8 agendamentos futuros (hoje e próximos 4 dias) ainda "A pagar" (bloqueando horários no site!)
  const plan: Array<{
    custIdx: number;
    svcIdx: number;
    barberIdx: number;
    daysOffset: number;
    startTime: string;
    paid: boolean;
    pmIdx?: number;
  }> = [
    // Campeão #1 (Matheus — 6 cortes pagos!)
    { custIdx: 0, svcIdx: 1, barberIdx: 0, daysOffset: -2, startTime: "10:00", paid: true, pmIdx: 1 },
    { custIdx: 0, svcIdx: 1, barberIdx: 0, daysOffset: -9, startTime: "14:00", paid: true, pmIdx: 1 },
    { custIdx: 0, svcIdx: 0, barberIdx: 0, daysOffset: -16, startTime: "16:00", paid: true, pmIdx: 3 },
    { custIdx: 0, svcIdx: 1, barberIdx: 0, daysOffset: -24, startTime: "11:00", paid: true, pmIdx: 1 },
    { custIdx: 0, svcIdx: 0, barberIdx: 1, daysOffset: -33, startTime: "15:00", paid: true, pmIdx: 2 },
    { custIdx: 0, svcIdx: 1, barberIdx: 0, daysOffset: -42, startTime: "10:30", paid: true, pmIdx: 1 },

    // #2 (Thiago — 4 cortes pagos)
    { custIdx: 2, svcIdx: 1, barberIdx: 1, daysOffset: -1, startTime: "11:00", paid: true, pmIdx: 3 },
    { custIdx: 2, svcIdx: 1, barberIdx: 1, daysOffset: -12, startTime: "15:30", paid: true, pmIdx: 1 },
    { custIdx: 2, svcIdx: 2, barberIdx: 1, daysOffset: -22, startTime: "17:00", paid: true, pmIdx: 2 },
    { custIdx: 2, svcIdx: 1, barberIdx: 0, daysOffset: -35, startTime: "14:00", paid: true, pmIdx: 3 },

    // #3 (Pedro Henrique — 3 cortes pagos)
    { custIdx: 3, svcIdx: 0, barberIdx: 0, daysOffset: -3, startTime: "16:00", paid: true, pmIdx: 1 },
    { custIdx: 3, svcIdx: 0, barberIdx: 2, daysOffset: -14, startTime: "13:30", paid: true, pmIdx: 0 },
    { custIdx: 3, svcIdx: 3, barberIdx: 0, daysOffset: -28, startTime: "18:00", paid: true, pmIdx: 1 },

    // Outros clientes ativos (cortes pagos variados)
    { custIdx: 1, svcIdx: 0, barberIdx: 2, daysOffset: -1, startTime: "14:00", paid: true, pmIdx: 2 },
    { custIdx: 1, svcIdx: 0, barberIdx: 2, daysOffset: -18, startTime: "10:00", paid: true, pmIdx: 1 },
    { custIdx: 4, svcIdx: 2, barberIdx: 1, daysOffset: -2, startTime: "15:00", paid: true, pmIdx: 0 },
    { custIdx: 4, svcIdx: 1, barberIdx: 1, daysOffset: -19, startTime: "16:30", paid: true, pmIdx: 3 },
    { custIdx: 5, svcIdx: 0, barberIdx: 0, daysOffset: -4, startTime: "10:00", paid: true, pmIdx: 1 },
    { custIdx: 5, svcIdx: 3, barberIdx: 0, daysOffset: -20, startTime: "11:30", paid: true, pmIdx: 1 },
    { custIdx: 6, svcIdx: 0, barberIdx: 2, daysOffset: -5, startTime: "09:30", paid: true, pmIdx: 2 },
    { custIdx: 7, svcIdx: 4, barberIdx: 2, daysOffset: -6, startTime: "17:00", paid: true, pmIdx: 3 },
    { custIdx: 8, svcIdx: 0, barberIdx: 0, daysOffset: -7, startTime: "14:30", paid: true, pmIdx: 0 },
    { custIdx: 9, svcIdx: 1, barberIdx: 1, daysOffset: -8, startTime: "16:00", paid: true, pmIdx: 1 },
    { custIdx: 10, svcIdx: 1, barberIdx: 0, daysOffset: -10, startTime: "13:00", paid: true, pmIdx: 3 },
    { custIdx: 11, svcIdx: 2, barberIdx: 1, daysOffset: -11, startTime: "18:00", paid: true, pmIdx: 2 },
    { custIdx: 6, svcIdx: 5, barberIdx: 2, daysOffset: -15, startTime: "10:00", paid: true, pmIdx: 0 },
    { custIdx: 7, svcIdx: 0, barberIdx: 0, daysOffset: -25, startTime: "15:00", paid: true, pmIdx: 1 },
    { custIdx: 9, svcIdx: 0, barberIdx: 2, daysOffset: -30, startTime: "11:00", paid: true, pmIdx: 2 },

    // 4 clientes inativos há mais de 2 meses (aparecem no alerta de inativos!)
    { custIdx: 12, svcIdx: 1, barberIdx: 0, daysOffset: -72, startTime: "10:00", paid: true, pmIdx: 1 },
    { custIdx: 13, svcIdx: 0, barberIdx: 2, daysOffset: -81, startTime: "15:00", paid: true, pmIdx: 3 },
    { custIdx: 14, svcIdx: 0, barberIdx: 1, daysOffset: -89, startTime: "11:30", paid: true, pmIdx: 0 },
    { custIdx: 15, svcIdx: 1, barberIdx: 0, daysOffset: -96, startTime: "14:00", paid: true, pmIdx: 2 },

    // Próximos agendamentos (hoje e próximos dias — A pagar -> Previsão no Dashboard!)
    { custIdx: 0, svcIdx: 1, barberIdx: 0, daysOffset: 1, startTime: "10:00", paid: false },
    { custIdx: 1, svcIdx: 0, barberIdx: 1, daysOffset: 1, startTime: "11:00", paid: false },
    { custIdx: 3, svcIdx: 0, barberIdx: 0, daysOffset: 1, startTime: "14:30", paid: false },
    { custIdx: 4, svcIdx: 2, barberIdx: 2, daysOffset: 2, startTime: "10:30", paid: false },
    { custIdx: 5, svcIdx: 1, barberIdx: 0, daysOffset: 2, startTime: "15:00", paid: false },
    { custIdx: 8, svcIdx: 0, barberIdx: 1, daysOffset: 3, startTime: "11:00", paid: false },
    { custIdx: 10, svcIdx: 1, barberIdx: 2, daysOffset: 3, startTime: "16:00", paid: false },
    { custIdx: 11, svcIdx: 4, barberIdx: 0, daysOffset: 4, startTime: "14:00", paid: false },
  ];

  const records: AppointmentRecord[] = plan.map((item, idx) => {
    const cust = DEMO_CUSTOMERS[item.custIdx];
    const svc = SERVICES[item.svcIdx];
    const barber = BARBERS[item.barberIdx];
    const date = addDaysIso(todayIso, item.daysOffset);
    const endTime = minutesToTime(
      timeToMinutes(item.startTime) + svc.durationMinutes
    );
    const pm =
      item.paid && item.pmIdx !== undefined
        ? DEFAULT_PAYMENT_METHODS[item.pmIdx]
        : undefined;
    const feePercent = pm?.feePercent ?? 0;
    const feeCents = item.paid
      ? Math.round(svc.priceCents * (feePercent / 100))
      : 0;
    const netCents = item.paid ? Math.max(0, svc.priceCents - feeCents) : 0;

    return {
      id: `demo-appt-${String(idx + 1).padStart(3, "0")}`,
      phone: cust.phone,
      customerName: cust.name,
      serviceId: svc.id,
      serviceName: svc.name,
      durationMinutes: svc.durationMinutes,
      priceCents: svc.priceCents,
      barberId: barber.id,
      barberName: barber.name,
      date,
      startTime: item.startTime,
      endTime,
      notes: cust.notes,
      status: "confirmed",
      paid: item.paid,
      ...(item.paid
        ? {
            paidAt: `${date}T${endTime}:00-03:00`,
            paymentMethodId: pm?.id ?? "",
            paymentMethodName: pm?.name ?? "",
            feePercent,
            feeCents,
            netCents,
          }
        : {}),
      createdAt: `${date}T09:00:00-03:00`,
    };
  });

  if (db) {
    await Promise.all(
      records.map((r) =>
        setDoc(doc(db, "tenants", slug, "appointments", r.id), r)
      )
    );
  } else {
    const fs = await import("fs/promises");
    const path = await import("path");
    await fs.writeFile(
      path.join(process.cwd(), `.local-tenant-${slug}-appointments.json`),
      JSON.stringify(records, null, 2),
      "utf-8"
    );
  }

  // Produtos, vendas e gastos de demonstração
  const existingProducts = await listProducts(slug);
  if (existingProducts.length === 0) {
    const p1 = await upsertProduct(slug, {
      id: "demo-pomada-matte",
      name: "Pomada Modeladora Matte 150g",
      category: "Pomada",
      costCents: 1800,
      saleCents: 4200,
      stockQty: 14,
      minStock: 4,
    });
    const p2 = await upsertProduct(slug, {
      id: "demo-oleo-barba",
      name: "Óleo para Barba Amadeirado 30ml",
      category: "Óleo",
      costCents: 1500,
      saleCents: 3800,
      stockQty: 9,
      minStock: 3,
    });
    const p3 = await upsertProduct(slug, {
      id: "demo-balm-barba",
      name: "Balm Hidratante de Barba 120ml",
      category: "Balm",
      costCents: 1900,
      saleCents: 4500,
      stockQty: 3,
      minStock: 3,
    });
    const p4 = await upsertProduct(slug, {
      id: "demo-shampoo-mentol",
      name: "Shampoo Mentolado 3 em 1",
      category: "Shampoo",
      costCents: 1600,
      saleCents: 3500,
      stockQty: 2,
      minStock: 3,
    });

    await recordProductSale(slug, {
      productId: p1.id,
      quantity: 2,
      feePercent: 0.37,
      paymentMethodName: "Pix",
      barberName: BARBERS[0]?.name,
      customerName: "Matheus Oliveira",
      date: addDaysIso(todayIso, -1),
    });
    await recordProductSale(slug, {
      productId: p2.id,
      quantity: 1,
      feePercent: 1.99,
      paymentMethodName: "Débito",
      barberName: BARBERS[1]?.name,
      customerName: "Thiago Nogueira",
      date: addDaysIso(todayIso, -3),
    });
    await recordProductSale(slug, {
      productId: p3.id,
      quantity: 1,
      feePercent: 0,
      paymentMethodName: "Dinheiro",
      barberName: BARBERS[0]?.name,
      customerName: "Pedro Henrique Lima",
      date: addDaysIso(todayIso, -5),
    });
    await recordProductSale(slug, {
      productId: p1.id,
      quantity: 1,
      feePercent: 3.99,
      paymentMethodName: "Crédito",
      barberName: BARBERS[2]?.name,
      customerName: "Gabriel Ferreira",
      date: addDaysIso(todayIso, -8),
    });
    void p4;

    await createExpense(slug, {
      title: "Secador Profissional 2200W",
      category: "Equipamento",
      amountCents: 28900,
      date: addDaysIso(todayIso, -6),
      notes: "Reposição bancada 2",
    });
    await createExpense(slug, {
      title: "Caixa Lâminas + Gola Higiênica",
      category: "Mantimento",
      amountCents: 6800,
      date: addDaysIso(todayIso, -3),
      notes: "Uso diário da equipe",
    });
    await createExpense(slug, {
      title: "Kit Pentes de Carbono (6 un.)",
      category: "Mantimento",
      amountCents: 5400,
      date: addDaysIso(todayIso, -2),
    });
  }

  seededInMemory = true;
}
