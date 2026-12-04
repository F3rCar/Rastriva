import type { ReactNode } from "react";

export function CtaLink({ children, href, kind = "p" }: { children: ReactNode; href: string; kind?: "p" | "g" | "w" | "o" }) {
  return (
    <a className={`btn btn-${kind}`} href={href}>
      {children}
    </a>
  );
}
