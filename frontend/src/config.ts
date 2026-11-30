/** Destino real do CTA (formulário externo, WhatsApp, agenda...). Vazio = interface demonstrativa em #piloto. */
export const PILOT_URL = "";

/**
 * Caminho relativo: em dev/preview o Vite faz proxy de /api para o FastAPI
 * (ver vite.config.ts) e em produção o mesmo domínio serve a API ou um
 * proxy reverso. Para apontar para outro host, defina VITE_API_URL.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
export const ANALYSES_URL = `${API_BASE_URL}/api/v1/analyses/`;
