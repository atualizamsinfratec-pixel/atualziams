import type { Bloco, Pagina } from "./types";

const ID_BLOCO_IMPORTADO = "noticias-importadas";

/** Inclui as matérias importadas na página inicial sem alterar os blocos existentes. */
export function incluirNoticiasImportadas(pagina: Pagina): Pagina {
  const existente = pagina.blocos.find((bloco) => bloco.id === ID_BLOCO_IMPORTADO);
  const quadro: Bloco = existente ? {
    ...existente,
    ativo: true,
    largura: 12,
    props: { ...existente.props, titulo: "Últimas notícias", categoria: "", quantidade: 12, colunas: 3, estilo: "cartao" },
  } : {
    id: ID_BLOCO_IMPORTADO,
    tipo: "noticias",
    largura: 12,
    ativo: true,
    props: { titulo: "Últimas notícias", categoria: "", quantidade: 12, colunas: 3, estilo: "cartao" },
  };
  const origem = existente ? pagina.blocos.findIndex((bloco) => bloco.id === ID_BLOCO_IMPORTADO) : -1;
  const blocos = pagina.blocos.filter((bloco) => bloco.id !== ID_BLOCO_IMPORTADO);
  const indiceDestaque = blocos.findIndex((bloco) => bloco.tipo === "destaque");
  const posicaoAlvo = indiceDestaque < 0 ? 0 : indiceDestaque + 1;
  if (existente && existente.ativo && origem === posicaoAlvo && existente.props.quantidade === 12) return pagina;
  blocos.splice(Math.min(posicaoAlvo, blocos.length), 0, quadro);
  return { ...pagina, blocos };
}
