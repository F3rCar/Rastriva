const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"];
const freq = [3.8, 3.6, 3.1, 2.4, 1.7, 1.1];

/** Prévia da aplicação (dados fictícios). Totais coerentes com `groups` abaixo. */
export function Dashboard() {
  return (
    <div className="dash" role="group" aria-label="Exemplo ilustrativo de diagnóstico da Rastriva">
      <div className="dtop">
        <span className="dots" aria-hidden="true" />
        <b>Diagnóstico de retenção</b>
        <span className="pill">Jan a Jun · 6 meses</span>
      </div>
      <p className="tag tag-l">Exemplo ilustrativo</p>
      <dl className="kpis">
        <div><dt>Clientes analisados</dt><dd>520</dd></div>
        <div><dt>Com redução de atividade</dt><dd>61 <small>11,7% da base</small></dd></div>
        <div><dt>Receita histórica associada</dt><dd>R$ 18.400 <small>já comprada por esse grupo</small></dd></div>
      </dl>
      <figure className="chart">
        <figcaption>Compras por mês, em média, por cliente do grupo</figcaption>
        <ol className="bars6">
          {freq.map((v, i) => (
            <li key={months[i]}><span>{v.toFixed(1).replace(".", ",")}</span><i style={{ height: `${(v / 4) * 100}%`, animationDelay: `${i * 90}ms` }} /><em>{months[i]}</em></li>
          ))}
        </ol>
      </figure>
      <div className="rec">
        <b>Recomendação</b>
        <p>A queda se acelera a partir de março. Revise o atendimento nesse período e contate primeiro os clientes de maior valor histórico.</p>
      </div>
    </div>
  );
}

const groups: [string, number, number][] = [
  ["Atendimento", 24, 7900], ["Preço", 18, 5300], ["Disponibilidade", 11, 3400], ["Sem feedback registrado", 8, 1800],
];
const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR")}`;

/** Grupos priorizados; soma: 61 clientes e R$ 18.400. */
export function Priorities() {
  return (
    <table className="prio">
      <caption>Clientes com redução de atividade, por tema de feedback (dados fictícios)</caption>
      <thead><tr><th scope="col">Tema associado</th><th scope="col">Clientes</th><th scope="col">Receita histórica associada</th></tr></thead>
      <tbody>
        {groups.map(([n, c, r]) => (
          <tr key={n}>
            <th scope="row">{n}</th><td>{c}</td>
            <td>{brl(r)}<i style={{ width: `${(r / 7900) * 100}%` }} /></td>
          </tr>
        ))}
      </tbody>
      <tfoot><tr><th scope="row">Total</th><td>61</td><td>R$ 18.400</td></tr></tfoot>
    </table>
  );
}
