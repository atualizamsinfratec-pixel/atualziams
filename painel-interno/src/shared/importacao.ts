import type { Materia, Midia } from "./types";

const TROCAS: Record<string, string> = { esportes: "esporte", colunistas: "colunas", uncategorized: "geral" };

function decodificar(texto: string): string {
  if (!texto || !texto.includes("&")) return texto ?? "";
  const el = document.createElement("textarea");
  el.innerHTML = texto;
  return el.value;
}

/** Converte uma matéria do backup do WordPress para o formato do novo site. */
export function converterMateria(wp: Record<string, any>): Materia & { id: string } {
  const categorias = [...new Set(((wp.categorias ?? []) as { slug: string }[]).map((c) => TROCAS[c.slug] ?? c.slug))];
  const imagem = wp.imagem_destacada?.[0]?.url ?? wp.imagens_no_conteudo?.[0]?.url ?? "";
  return {
    id: "wp-" + wp.id,
    titulo: decodificar(String(wp.titulo ?? "")).trim(),
    slug: String(wp.slug ?? wp.id),
    resumo: decodificar(String(wp.resumo ?? "")).replace(/\s*\[(…|\.\.\.)\]\s*$/, "…").trim().slice(0, 400),
    conteudoHtml: String(wp.conteudo_html ?? ""),
    categorias: categorias.length ? categorias : ["geral"],
    imagem,
    imagemAlt: wp.imagem_destacada?.[0]?.alt ?? "",
    data: String(wp.data_publicacao ?? new Date().toISOString()),
    ativo: true,
    destaque: false,
    origem: "wordpress",
  };
}

export function converterMidia(wp: Record<string, any>): Midia {
  return {
    id: "wp-" + wp.id,
    url: String(wp.url ?? ""),
    titulo: decodificar(String(wp.titulo ?? "")),
    largura: Number(wp.largura) || undefined,
    altura: Number(wp.altura) || undefined,
    criadoEm: String(wp.data_upload ?? new Date().toISOString()),
  };
}
