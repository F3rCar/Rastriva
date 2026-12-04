import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { Chart } from "chart.js";
import {
  applyPatterns,
  consumersData,
  createConsumersChart,
  createPatternsChart,
  sendAnalysis,
  sendExampleSet,
  type AnalysisResponse,
} from "../lib/charts";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Percentual seguro para a largura da barra (a API pode devolver null/NaN/fora de faixa). */
const pct = (value: number | undefined | null) => {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};

export function DashboardSection({ onResult }: { onResult?: Dispatch<SetStateAction<AnalysisResponse | null>> }) {
  const uploadRef = useRef<HTMLInputElement>(null);
  const examplesRef = useRef<HTMLInputElement>(null);
  const consumersCanvas = useRef<HTMLCanvasElement>(null);
  const patternsCanvas = useRef<HTMLCanvasElement>(null);
  const consumers = useRef<Chart<"bar"> | null>(null);
  const patterns = useRef<Chart<"line"> | null>(null);

  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chart.js controla o canvas: instanciar uma vez e destruir no unmount
  // (o StrictMode do React monta duas vezes em dev).
  useEffect(() => {
    if (!consumersCanvas.current || !patternsCanvas.current) return;
    consumers.current = createConsumersChart(consumersCanvas.current);
    patterns.current = createPatternsChart(patternsCanvas.current);
    return () => {
      consumers.current?.destroy();
      patterns.current?.destroy();
      consumers.current = null;
      patterns.current = null;
    };
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size === 0) {
      setError("O arquivo está vazio. Envie um .csv ou .xlsx com os dados dos clientes.");
      if (uploadRef.current) uploadRef.current.value = "";
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await sendAnalysis(file);
      setResult(data);
      onResult?.(data);
      if (consumers.current) {
        consumers.current.data.datasets[0].data = consumersData(data.graficos.consumidores);
        consumers.current.update();
      }
      if (patterns.current) applyPatterns(patterns.current, data.graficos);
    } catch (e) {
      setResult(null);
      onResult?.(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
      if (uploadRef.current) uploadRef.current.value = "";
    }
  }

  async function onExamples(files: FileList | null) {
    if (!files || files.length === 0) return;
    const selected = Array.from(files);
    const pick = (part: string) => selected.find((file) => file.name.toLowerCase().includes(part));
    const clientes = pick("cliente");
    const vendas = pick("venda");
    const feedbacks = pick("feedback");
    if (!clientes || !vendas || (selected.length > 2 && !feedbacks) || new Set([clientes, vendas, feedbacks].filter(Boolean)).size !== selected.length) {
      setError("Selecione clientes.csv e vendas.csv. Se incluir um terceiro arquivo, ele deve ser feedbacks.csv."); return;
    }
    setLoading(true); setError(null);
    try {
      const data = await sendExampleSet({ clientes, vendas, feedbacks });
      setResult(data); onResult?.(data);
      if (consumers.current) { consumers.current.data.datasets[0].data = consumersData(data.graficos.consumidores); consumers.current.update(); }
      if (patterns.current) applyPatterns(patterns.current, data.graficos);
    } catch (e) { setResult(null); onResult?.(null); setError(e instanceof Error ? e.message : String(e)); }
    finally { setLoading(false); if (examplesRef.current) examplesRef.current.value = ""; }
  }

  const m = result?.metricas;
  const g = result?.graficos;

  return (
    <section id="dashboard" className="dashboard analysis-section">
      <div className="wrap">
        <h1>Dashboard</h1>

        {error && <p className="analysis-error" role="alert">{error}</p>}

        <div className="metrics">
          <div className="metric-card placeholder">
            <small>Clientes analisados</small>{m ? m.clientes_analisados.toLocaleString("pt-BR") : "—"}
          </div>
          <div className="metric-card placeholder">
            <small>Clientes em risco</small>{m ? m.clientes_risco.toLocaleString("pt-BR") : "—"}
          </div>
          <div className="metric-card placeholder">
            <small>Gasto histórico do grupo em risco</small>{m ? brl(m.receita_historica_risco) : "—"}
          </div>
        </div>

        <div className="dashboard-row">
          <div className="chart-panel">
            <h2>Análise dos consumidores</h2>
            <div className="chart-box">
              <canvas ref={consumersCanvas} aria-label="Gráfico de análise dos consumidores" />
            </div>
          </div>

          <div className="feedback-panel">
            <h3>Feedbacks de clientes em risco</h3>
            <p className="feedback-caption">Temas como percentual dos feedbacks vinculados; cobertura como percentual do grupo de risco.</p>
            <div className="feedback-item">
              <span>Feedback menciona preço {g?.feedbacks_pct?.preco == null ? "(sem dados)" : `(${g.feedbacks_pct.preco}%)`}</span>
              <div className={`feedback-bar-track${g?.feedbacks_pct?.preco == null ? " is-empty" : ""}`} aria-label={g?.feedbacks_pct?.preco == null ? "Sem dados" : `${g.feedbacks_pct.preco}% dos feedbacks`}>
                <div className="feedback-bar-fill" style={{ width: `${pct(g?.feedbacks_pct?.preco)}%` }} />
              </div>
            </div>
            <div className="feedback-item">
              <span>Feedback menciona atendimento {g?.feedbacks_pct?.atendimento == null ? "(sem dados)" : `(${g.feedbacks_pct.atendimento}%)`}</span>
              <div className={`feedback-bar-track${g?.feedbacks_pct?.atendimento == null ? " is-empty" : ""}`} aria-label={g?.feedbacks_pct?.atendimento == null ? "Sem dados" : `${g.feedbacks_pct.atendimento}% dos feedbacks`}>
                <div className="feedback-bar-fill" style={{ width: `${pct(g?.feedbacks_pct?.atendimento)}%` }} />
              </div>
            </div>
            <div className="feedback-item">
              <span>Clientes em risco com feedback {g?.feedbacks_pct?.cobertura_clientes == null ? "(sem dados)" : `(${g.feedbacks_pct.cobertura_clientes}%)`}</span>
              <div className={`feedback-bar-track${g?.feedbacks_pct?.cobertura_clientes == null ? " is-empty" : ""}`} aria-label={g?.feedbacks_pct?.cobertura_clientes == null ? "Sem dados" : `${g.feedbacks_pct.cobertura_clientes}% dos clientes em risco`}>
                <div className="feedback-bar-fill" style={{ width: `${pct(g?.feedbacks_pct?.cobertura_clientes)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {m && <p className="analysis-method">Critério: {m.criterio_risco} Analisados: {m.clientes_com_historico ?? "—"} com histórico e {m.clientes_sem_historico ?? "—"} sem vendas concluídas correspondentes. Feedbacks vinculados analisados: {m.feedbacks_analisados ?? 0}.</p>}

        <div className="patterns-section">
          <h2>Principais padrões</h2>
          <div className="patterns-legend">
            <div><span className="legend-dot dot-quantidade" />Compras concluídas (eixo esquerdo)</div>
            <div><span className="legend-dot dot-receita" />Receita em R$ (eixo direito)</div>
          </div>
          <div className="patterns-chart-box">
            <canvas ref={patternsCanvas} aria-label="Gráfico dos principais padrões" />
          </div>
        </div>

        {loading && <div className="analysis-loading" role="status" aria-live="polite"><span className="loading-orbit" aria-hidden="true" /><strong>Analisando seus dados</strong><span>Cruzando compras e feedbacks para montar seu diagnóstico…</span><div className="loading-progress"><i /></div></div>}
        <div className="container">
          <label className={`upload-btn${loading ? " is-loading" : ""}`} aria-busy={loading}>
            {loading ? "Analisando…" : "Enviar dados para análise"}
            <input
              ref={uploadRef}
              type="file"
              hidden
              multiple
              accept=".csv,.xlsx,.xls"
              disabled={loading}
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 1) onExamples(files);
                else onFile(files?.[0]);
              }}
            />
          </label>
        </div>
        <p className="analysis-status" role="status">
          {loading
            ? "Enviando a planilha para a API…"
            : result
              ? `Análise concluída: ${result.file_name}`
              : "Envie uma planilha de vendas ou selecione vários CSVs de clientes, vendas e feedbacks. Os nomes devem indicar o conteúdo de cada arquivo."}
        </p>
      </div>
    </section>
  );
}

export function DiagnosisSection({ result }: { result?: AnalysisResponse | null }) {
  const d = result?.diagnostico;
  return (
    <section id="diagnostico" className="diagnostico analysis-section">
      <div className="wrap">
        <h1>Diagnóstico</h1>
        <p className="diagnostico-subtitle">
          {d ? "Este diagnóstico usa os dados enviados. Os motivos são sinais para investigar, não prova definitiva da causa." : "Envie seus arquivos no dashboard acima para gerar métricas, gráficos e um diagnóstico baseado nos seus dados."}
        </p>

        <div className="diagnostico-row">
          <div className="diagnostico-resumo">
            <div className="resumo-card placeholder">
              <div>
                <strong>Problema identificado</strong>
                <p>{d?.problema_identificado ?? "Texto gerado pela IA descrevendo o principal problema encontrado nos dados."}</p>
              </div>
            </div>
            <div className="resumo-card placeholder">
              <div>
                <strong>Causas prováveis</strong>
                <p>{d?.causas_provaveis ?? "Lista de causas apontadas pela IA (ex: preço, atendimento, tempo de resposta)."}</p>
              </div>
            </div>
            <div className="resumo-card placeholder">
              <div>
                <strong>Clientes mais impactados</strong>
                <p>{d?.clientes_impactados ?? "Segmento ou grupo de clientes com maior risco, segundo a análise."}</p>
              </div>
            </div>
          </div>

          <div className="ai-response">
            <div className="ai-response-header">Resposta do agente de IA</div>
            <div className="ai-response-body placeholder">
              {d?.resposta_agente ?? "Texto gerado pela IA com a explicação e a solução sugerida para o problema identificado nos dados."}
            </div>
          </div>
        </div>

        <div className="plano-acao">
          <h2>Plano de ação recomendado</h2>
          <div className="plano-lista">
            <div className="plano-item placeholder">
              <span className="plano-prioridade">Alta prioridade</span>
              <p>{d?.plano_alta ?? "Ação sugerida pela IA para reduzir o risco identificado."}</p>
            </div>
            <div className="plano-item placeholder">
              <span className="plano-prioridade">Média prioridade</span>
              <p>{d?.plano_media ?? "Ação sugerida pela IA para melhorar o indicador secundário."}</p>
            </div>
            <div className="plano-item placeholder">
              <span className="plano-prioridade">Baixa prioridade</span>
              <p>{d?.plano_baixa ?? "Ação sugerida pela IA como melhoria de longo prazo."}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
