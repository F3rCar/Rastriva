import { useState, type ReactNode } from "react";
import { Faq } from "./components/Faq";
import { WaveBottom, WaveEdge, WaveLines } from "./components/Waves";
import { Header, navLinks } from "./components/Header";
import { Opening } from "./components/Opening";
import { DashboardSection, DiagnosisSection } from "./components/AnalysisSections";
import type { AnalysisResponse } from "./lib/charts";

const LIGHT = "#F7F6FC", TINT = "#EEEBFB";

const steps: [string, ReactNode][] = [
  ["1. Seus dados", "Envie os dados dos seus clientes, como compras, cancelamentos e avaliações."],
  ["2. Análise inteligente", "O Rastriva cruza os dados e identifica padrões no comportamento dos seus clientes."],
  ["3. Diagnóstico completo", "Descubra quais clientes estão se afastando, os principais problemas e a receita em risco."],
  ["4. Ação prioritária", "Saiba o que precisa ser feito primeiro para recuperar clientes e reduzir perdas."],
];

function How() {
  return (
    <section className="sec howit dk how-section" id="como-funciona">
      <div className="wrap">
        <h2>Como funciona?</h2>
        <ol className="steps">
          {steps.map(([title, description]) => (
            <li key={title}><h3>{title}</h3><p>{description}</p></li>
          ))}
        </ol>
      </div>
      <WaveBottom color={LIGHT} />
    </section>
  );
}

export default function App() {
  // Resultado da última análise: alimenta Dashboard (métricas/gráficos) e Diagnóstico (texto da IA).
  const [result, setResult] = useState<AnalysisResponse | null>(null);

  return (
    <>
      <Header />
      <main>
        <Opening />
        <How />
        <DashboardSection onResult={setResult} />
        <DiagnosisSection result={result} />
        <section className="sec dk purple" id="faq">
          <WaveEdge color={TINT} v={2} />
          <WaveLines />
          <div className="wrap split">
            <div>
              <h2>Perguntas frequentes</h2>
              <p className="lead">Tire suas dúvidas sobre os dados necessários e como a Rastriva ajuda a entender o comportamento dos seus clientes.</p>
            </div>
            <div className="card faq-card"><Faq /></div>
          </div>
        </section>
      </main>
      <footer className="foot dk">
        <div className="wrap">
          <b>Rastriva</b> — transformando sinais de abandono em diagnóstico financeiro.
          <p>Produto em validação. Os números dos exemplos são fictícios e ilustrativos.</p>
          <nav aria-label="Rodapé">{navLinks.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</nav>
        </div>
      </footer>
    </>
  );
}
