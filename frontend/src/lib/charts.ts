import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { ANALYSES_URL } from "../config";

// Registro explícito (tree-shaking) em vez do auto-registro do pacote.
Chart.register(
  BarController, BarElement, CategoryScale, Legend, LineController,
  LineElement, LinearScale, PointElement, Tooltip,
);

/** Contrato de resposta de POST /api/v1/analyses/ (backend/app/schemas/analysis.py). */
export type AnalysisResponse = {
  /** UUID serializado como string pelo FastAPI. */
  id: string;
  name: string;
  file_name: string;
  status: string;
  metricas: { clientes_analisados: number; clientes_risco: number; receita_risco: number };
  graficos: {
    /** [ativos, em queda, possível risco, histórico insuficiente] */
    consumidores: number[];
    /** Dict parcial no backend: as chaves podem faltar ou vir em outra ordem. */
    feedbacks_pct: Partial<Record<"preco" | "atendimento" | "geral", number>> & Record<string, number | undefined>;
    padroes_labels: string[];
    disponibilidade: number[];
    quantidade_compras: number[];
    receita: number[];
  };
  diagnostico: {
    problema_identificado: string;
    causas_provaveis: string;
    clientes_impactados: string;
    resposta_agente: string;
    plano_alta: string;
    plano_media: string;
    plano_baixa: string;
  };
  created_at: string;
  updated_at: string;
};

const palette = {
  text: "#555555",
  grid: "#cccccc",
  consumers: ["#a020f0", "#3b9fe0", "#e0d63b", "#3b4fe0"],
  availability: "red",
  purchases: "blue",
  revenue: "green",
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1,
});

Chart.defaults.color = palette.text;
Chart.defaults.font.family = "Arial, Helvetica, sans-serif";
Chart.defaults.font.size = 11;

const CONSUMERS_LABELS = [
  "Clientes ativos",
  "Clientes em queda",
  "Clientes com possível risco",
  "Histórico insuficiente",
];

/** Alinha o array da API com os 4 rótulos fixos (a API pode devolver menos itens). */
export function consumersData(data: number[] = []) {
  return CONSUMERS_LABELS.map((_, i) => Number(data[i] ?? 0));
}

export function createConsumersChart(canvas: HTMLCanvasElement, data: number[] = []) {
  return new Chart(canvas, {
    type: "bar",
    data: {
      labels: CONSUMERS_LABELS,
      datasets: [
        {
          label: "Clientes",
          data: consumersData(data),
          backgroundColor: palette.consumers,
          borderRadius: 4,
          borderSkipped: false,
          maxBarThickness: 56,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => ` ${Number(ctx.parsed.y).toLocaleString("pt-BR")} clientes` } },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: palette.grid }, border: { display: false } },
      },
    },
  });
}

export function createPatternsChart(canvas: HTMLCanvasElement, dados?: AnalysisResponse["graficos"]) {
  const line = (label: string, color: string, yAxisID: string) => ({
    label, data: [] as number[], yAxisID, borderColor: color, backgroundColor: color,
    borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 5, tension: 0.28,
  });
  const chart = new Chart(canvas, {
    type: "line",
    data: {
      labels: [] as string[],
      datasets: [
        line("Disponibilidade", palette.availability, "y"),
        line("Quantidade de compras", palette.purchases, "y"),
        line("Receita", palette.revenue, "yRevenue"),
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 12 } },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const value = Number(ctx.parsed.y);
              if (ctx.dataset.yAxisID === "yRevenue") return ` ${ctx.dataset.label}: ${currency.format(value)}`;
              if (ctx.dataset.label === "Disponibilidade") return ` ${ctx.dataset.label}: ${value}%`;
              return ` ${ctx.dataset.label}: ${value.toLocaleString("pt-BR")}`;
            },
          },
        },
      },
      scales: {
        x: { grid: { color: palette.grid }, border: { display: false } },
        y: { beginAtZero: true, grid: { color: palette.grid }, border: { display: false } },
        yRevenue: {
          beginAtZero: true,
          position: "right",
          grid: { drawOnChartArea: false },
          border: { display: false },
          ticks: {
            maxTicksLimit: 5,
            callback: (v) => compactCurrency.format(Number(v)).replace(/\s/g, ""),
          },
        },
      },
    },
  });
  if (dados) applyPatterns(chart, dados);
  return chart;
}

export function applyPatterns(chart: Chart, g: AnalysisResponse["graficos"]) {
  const labels = g.padroes_labels ?? [];
  const series = [g.disponibilidade ?? [], g.quantidade_compras ?? [], g.receita ?? []];
  chart.data.labels = labels;
  // Todas as séries precisam do mesmo tamanho de labels, senão o Chart.js ignora pontos.
  series.forEach((values, i) => {
    chart.data.datasets[i].data = labels.map((_, idx) => Number(values[idx] ?? 0));
  });
  chart.update();
}

/** Envia a planilha no campo `file` e devolve o contrato tipado. */
export async function sendAnalysis(file: File): Promise<AnalysisResponse> {
  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch(ANALYSES_URL, { method: "POST", body });
  } catch {
    throw new Error(
      "Não foi possível falar com a API. Verifique se o backend está rodando (uvicorn app.main:app --port 8000).",
    );
  }

  if (!response.ok) {
    let detail = `status ${response.status}`;
    try {
      const json = await response.json();
      if (json?.detail) detail = typeof json.detail === "string" ? json.detail : JSON.stringify(json.detail);
    } catch { /* corpo sem JSON */ }
    throw new Error(`Erro na API: ${detail}`);
  }

  const data = (await response.json()) as Partial<AnalysisResponse>;
  if (!data?.metricas || !data?.graficos || !data?.diagnostico) {
    throw new Error("Resposta da API incompleta: faltam métricas, gráficos ou diagnóstico.");
  }
  return data as AnalysisResponse;
}

export async function sendExampleSet(files: { clientes: File; vendas: File; feedbacks?: File }): Promise<AnalysisResponse> {
  const body = new FormData();
  body.append("clientes", files.clientes);
  body.append("vendas", files.vendas);
  if (files.feedbacks) body.append("feedbacks", files.feedbacks);
  let response: Response;
  try { response = await fetch(`${ANALYSES_URL}examples/`, { method: "POST", body }); }
  catch { throw new Error("Não foi possível falar com a API. Verifique a configuração de produção."); }
  if (!response.ok) {
    let detail = `status ${response.status}`;
    try { const json = await response.json(); if (json?.detail) detail = json.detail; } catch { /* empty */ }
    throw new Error(`Erro na API: ${detail}`);
  }
  return await response.json() as AnalysisResponse;
}
