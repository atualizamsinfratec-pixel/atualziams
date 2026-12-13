import type { Bloco, Pagina } from "./types";
import { PADROES } from "./arvore";

function b(id: string, tipo: Bloco["tipo"], largura: number, props: Record<string, any> = {}, extra: Partial<Bloco> = {}): Bloco {
  return { id, tipo, largura, ativo: true, props: { ...structuredClone(PADROES[tipo].props), ...props }, ...extra };
}
const vaga = (nome: string) => ({ anuncio: { vendavel: true, nome, preco: "", status: "livre" as const } });

/** Página inicial usada enquanto o administrador ainda não salvou a sua. */
export function paginaPadrao(): Pagina {
  return {
    blocos: [
      b("manchete", "destaque", 12, { categoria: "destaques", laterais: 4, estilo: "texto" }),
      b("parceiros", "parceiros", 12, { titulo: "Colunistas e parceiros", itens: [] }, vaga("Faixa de parceiros")),
      b("tres-lagoas", "noticias", 8, { titulo: "Três Lagoas", categoria: "tres-lagoas", quantidade: 4, estilo: "compacto" }),
      b("clima", "clima", 4),
      b("banner-topo", "banner", 12, { formato: "largo" }, vaga("Banner principal")),
      b("politica", "noticias", 6, { titulo: "Política", categoria: "politica", quantidade: 4, estilo: "lista" }),
      b("economia", "noticias", 6, { titulo: "Economia", categoria: "economia", quantidade: 4, estilo: "lista" }),
      b("turismo", "noticias", 12, { titulo: "Turismo", categoria: "turismo", quantidade: 3, colunas: 3 }),
      b("banner-meio", "banner", 12, { formato: "largo" }, vaga("Banner do meio")),
      b("celulose", "noticias", 8, { titulo: "Florestal e Celulose", categoria: "florestal-e-celulose", quantidade: 4, colunas: 2 }),
      b("esporte", "noticias", 4, { titulo: "Esporte", categoria: "esporte", quantidade: 5, estilo: "lista" }),
      b("ms", "noticias", 12, { titulo: "Mato Grosso do Sul", categoria: "mato-grosso-do-sul", quantidade: 4, colunas: 4 }),
    ],
  };
}
