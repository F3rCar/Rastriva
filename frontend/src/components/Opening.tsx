import { CtaLink } from "./Cta";
import { Dashboard } from "./Product";
import { HeroWaves } from "./Waves";

export function Opening() {
  return (
    <section className="hero dk" id="topo">
      <HeroWaves />
      <div className="wrap hero-grid">
        <div>
          <h1>Veja quem está deixando de voltar antes que a receita desapareça.</h1>
          <p className="lead">
            A Rastriva analisa o histórico de clientes, vendas e feedbacks que sua empresa já tem e mostra quem está se afastando, quanto esse grupo já representou e por onde começar.
          </p>
          <div className="actions">
            <CtaLink kind="w" href="#piloto">Quero conhecer o piloto</CtaLink>
            <CtaLink kind="o" href="#dashboard">Ver dashboard</CtaLink>
          </div>
          <p className="hint">Comece com arquivos CSV, sem trocar de sistema.</p>
        </div>
        <Dashboard />
      </div>
    </section>
  );
}
