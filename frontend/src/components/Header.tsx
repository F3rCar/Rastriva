import { useState } from "react";

export const navLinks: [string, string][] = [
  ["#como-funciona", "Como funciona"],
  ["#dashboard", "Dashboard"],
  ["#diagnostico", "Inteligência artificial"],
  ["#faq", "Perguntas frequentes"],
];

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="head">
      <div className="wrap bar">
        <a href="#topo" aria-label="Rastriva, início">
          <img src="/logo.png" alt="Rastriva" width="108" height="36" />
        </a>
        <button
          className="menu"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
        <nav
          id="nav"
          className={open ? "open" : ""}
          aria-label="Principal"
          onClick={() => setOpen(false)}
        >
          {navLinks.map(([href, title]) => (
            <a key={href} href={href}>{title}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}
