import { useState, type FormEvent, type ReactNode } from "react";
import { PILOT_URL } from "../config";

export function CtaLink({ children, href, kind = "p" }: { children: ReactNode; href?: string; kind?: "p" | "g" | "w" | "o" }) {
  const external = !href && PILOT_URL;
  return (
    <a className={`btn btn-${kind}`} href={href ?? (PILOT_URL || "#piloto")}
       {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

/** Formulário DEMONSTRATIVO: não envia nada. Troque o corpo de onSubmit por uma chamada real quando existir destino. */
export function PilotForm() {
  const [shown, setShown] = useState(false);
  const onSubmit = (e: FormEvent) => { e.preventDefault(); setShown(true); };
  return (
    <form className="card form" onSubmit={onSubmit}>
      <p className="tag tag-l">Interface demonstrativa</p>
      <label htmlFor="empresa">Empresa</label>
      <input id="empresa" name="empresa" autoComplete="organization" required />
      <label htmlFor="email">E-mail de contato</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <button className="btn btn-p" type="submit">Quero conhecer o piloto</button>
      <p className="note" role="status">
        {shown
          ? "Nenhum dado foi enviado: este formulário ainda não está conectado a um destino real."
          : "Este formulário é apenas uma demonstração e ainda não envia informações."}
      </p>
    </form>
  );
}
