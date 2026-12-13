import type { Bloco, Pagina } from "./types";

const ID_BLOCO_IMPORTADO = "noticias-importadas";

/** Inclui as matérias importadas na página inicial sem alterar os blocos existentes. */
export function incluirNoticiasImportadas(pagina: Pagina): Pagina {
  const existente = pagina.blocos.find((bloco) => bloco.id === ID_BLOCO_IMPORTADO);
  if (existente) {
    return {
      ...pagina,
      blocos: pagina.blocos.map((bloco) =>
        bloco.id === ID_BLOCO_IMPORTADO ? { ...bloco, ativo: true } : bloco,
      ),
    };
  }

  const novo: Bloco = {
    id: ID_BLOCO_IMPORTADO,
    tipo: "noticias",
    largura: 12,
    ativo: true,
    props: { titulo: "Últimas notícias", categoria: "", quantidade: 6, colunas: 3, estilo: "cartao" },
  };
  return { ...pagina, blocos: [...pagina.blocos, novo] };
}
