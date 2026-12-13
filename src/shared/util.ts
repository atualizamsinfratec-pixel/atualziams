import type { Materia } from "./types";

export const soDigitos = (s: string) => (s || "").replace(/\D/g, "");

/** Link do WhatsApp com texto pronto. Números sem DDI recebem o 55 do Brasil. */
export function linkWhatsApp(telefone: string, texto: string): string {
  let n = soDigitos(telefone);
  if (n.length === 10 || n.length === 11) n = "55" + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

export function formatarData(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(/\./g, "");
}

export function tempoRelativo(iso: string, agora = Date.now()): string {
  const d = new Date(iso).getTime();
  if (isNaN(d)) return "";
  const min = Math.round((agora - d) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const dias = Math.round(h / 24);
  if (dias < 7) return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
  return formatarData(iso);
}

export function gerarSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/** Uma matéria conta como destaque enquanto estiver marcada e dentro do prazo. */
export function emDestaque(m: Materia, hoje: string): boolean {
  return m.destaque && (!m.destaqueAte || hoje <= m.destaqueAte);
}

export function idYoutube(url: string): string | null {
  const m = (url || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1]! : null;
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
