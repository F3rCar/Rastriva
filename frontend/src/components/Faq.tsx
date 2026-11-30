const items = [
  ["Quais dados preciso ter?", "Para começar, três arquivos CSV: clientes, vendas e, se existirem, feedbacks. O essencial é poder ligar cada venda ao mesmo cliente (código, CPF/CNPJ, telefone ou e-mail), com data e valor."],
  ["Preciso trocar de sistema?", "Não. Você exporta o histórico do sistema ou da planilha que já usa e envia em CSV. Integrações diretas não fazem parte desta fase."],
  ["E se eu não tiver feedbacks?", "A análise de comportamento funciona sem eles, usando frequência, recência e valor. Quando não há feedback, o motivo aparece como “não registrado”, em vez de ser inventado."],
  ["A Rastriva diz por que o cliente saiu?", "Não de forma definitiva. Ela mostra fatores associados à queda, como um tema recorrente nas reclamações, para você decidir o que investigar. Associação não é prova de causa."],
  ["Como funciona o piloto?", "É uma fase de testes e aprendizado. Você compartilha uma amostra anonimizada, nós geramos o diagnóstico e você avalia se as informações são novas e úteis. Finalidade, anonimização e formato dos dados são combinados antes."],
];

export function Faq() {
  return (
    <div className="faq">
      {items.map(([q, a]) => (
        <details key={q}><summary>{q}</summary><p>{a}</p></details>
      ))}
    </div>
  );
}
