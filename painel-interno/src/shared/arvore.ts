import type { Bloco, TipoBloco } from "./types";

export const novoId = () => "b" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function hojeISO(agora = new Date()): string {
  const d = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

/** Um bloco aparece no site público quando está ativo e dentro das datas definidas. */
export function blocoVisivel(b: Bloco, hoje = hojeISO()): boolean {
  if (!b.ativo) return false;
  if (b.inicio && hoje < b.inicio) return false;
  if (b.fim && hoje > b.fim) return false;
  return true;
}

export function acharBloco(blocos: Bloco[], id: string): Bloco | null {
  for (const b of blocos) {
    if (b.id === id) return b;
    if (b.filhos) {
      const f = acharBloco(b.filhos, id);
      if (f) return f;
    }
  }
  return null;
}

export function contem(bloco: Bloco, id: string): boolean {
  return bloco.id === id || !!bloco.filhos?.some((f) => contem(f, id));
}

export function mapear(blocos: Bloco[], id: string, fn: (b: Bloco) => Bloco): Bloco[] {
  return blocos.map((b) => {
    if (b.id === id) return fn(b);
    if (b.filhos) return { ...b, filhos: mapear(b.filhos, id, fn) };
    return b;
  });
}

export function remover(blocos: Bloco[], id: string): Bloco[] {
  return blocos
    .filter((b) => b.id !== id)
    .map((b) => (b.filhos ? { ...b, filhos: remover(b.filhos, id) } : b));
}

export type Posicao = "antes" | "depois" | "dentro";

/** Insere `novo` em relação ao bloco `alvoId`. `alvoId` nulo + "dentro" = fim da página. */
export function inserir(blocos: Bloco[], novo: Bloco, alvoId: string | null, pos: Posicao): Bloco[] {
  if (alvoId === null) return [...blocos, novo];
  const saida: Bloco[] = [];
  for (const b of blocos) {
    if (b.id === alvoId) {
      if (pos === "antes") saida.push(novo, b);
      else if (pos === "depois") saida.push(b, novo);
      else saida.push({ ...b, filhos: [...(b.filhos ?? []), novo] });
    } else if (b.filhos) {
      saida.push({ ...b, filhos: inserir(b.filhos, novo, alvoId, pos) });
    } else saida.push(b);
  }
  return saida;
}

/** Move um bloco. Nunca permite soltar um bloco dentro dele mesmo. */
export function mover(blocos: Bloco[], id: string, alvoId: string, pos: Posicao): Bloco[] {
  const bloco = acharBloco(blocos, id);
  if (!bloco || id === alvoId || contem(bloco, alvoId)) return blocos;
  const alvo = acharBloco(blocos, alvoId);
  if (!alvo) return blocos;
  if (pos === "dentro" && alvo.tipo !== "secao") return blocos;
  return inserir(remover(blocos, id), bloco, alvoId, pos);
}

/** Troca dois blocos de lugar (o que acontece ao soltar um bloco em cima de outro). */
export function trocar(blocos: Bloco[], aId: string, bId: string): Bloco[] {
  const a = acharBloco(blocos, aId);
  const b = acharBloco(blocos, bId);
  if (!a || !b || aId === bId || contem(a, bId) || contem(b, aId)) return blocos;
  const marca: Bloco = { ...a, id: "__troca__" };
  let r = mapear(blocos, aId, () => marca);
  r = mapear(r, bId, () => ({ ...a, largura: b.largura }));
  r = mapear(r, "__troca__", () => ({ ...b, largura: a.largura }));
  return r;
}

/** Sobe (-1) ou desce (+1) um bloco entre os vizinhos do mesmo nível. */
export function deslocar(blocos: Bloco[], id: string, passo: -1 | 1): Bloco[] {
  const i = blocos.findIndex((b) => b.id === id);
  if (i >= 0) {
    const j = i + passo;
    if (j < 0 || j >= blocos.length) return blocos;
    const copia = [...blocos];
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
    return copia;
  }
  return blocos.map((b) => (b.filhos ? { ...b, filhos: deslocar(b.filhos, id, passo) } : b));
}

export function duplicar(blocos: Bloco[], id: string): Bloco[] {
  const b = acharBloco(blocos, id);
  if (!b) return blocos;
  const clonar = (x: Bloco): Bloco => ({ ...x, id: novoId(), props: { ...x.props }, filhos: x.filhos?.map(clonar) });
  return inserir(blocos, clonar(b), id, "depois");
}

export function percorrer(blocos: Bloco[], fn: (b: Bloco) => void) {
  for (const b of blocos) {
    fn(b);
    if (b.filhos) percorrer(b.filhos, fn);
  }
}

export const PADROES: Record<TipoBloco, { rotulo: string; descricao: string; props: Record<string, any>; largura?: number }> = {
  secao: { rotulo: "Bloco geral", descricao: "Uma área para agrupar título, imagem, texto e outros campos", props: { titulo: "", fundo: "nenhum" } },
  titulo: { rotulo: "Título", descricao: "Um título ou subtítulo", props: { texto: "Novo título", tamanho: "medio", alinhamento: "esquerda" } },
  texto: { rotulo: "Texto", descricao: "Um parágrafo de texto livre", props: { texto: "Escreva seu texto aqui.", tamanho: "normal", alinhamento: "esquerda" } },
  imagem: { rotulo: "Imagem", descricao: "Uma foto com legenda opcional", props: { url: "", alt: "", legenda: "", link: "", proporcao: "16/9" } },
  referencia: { rotulo: "Referência", descricao: "Fonte, crédito ou link de apoio", props: { texto: "Fonte: ", link: "" } },
  botao: { rotulo: "Botão", descricao: "Um botão que leva para um link", props: { texto: "Saiba mais", link: "", estilo: "cheio", alinhamento: "esquerda" } },
  banner: { rotulo: "Banner de publicidade", descricao: "Espaço de anúncio com imagem e link", props: { url: "", link: "", alt: "", formato: "largo" } },
  destaque: { rotulo: "Manchete principal", descricao: "Título grande em destaque com chamadas logo abaixo", props: { categoria: "destaques", laterais: 4, estilo: "texto" } },
  noticias: { rotulo: "Quadro de notícias", descricao: "Lista de notícias de uma editoria", props: { titulo: "Notícias", categoria: "", quantidade: 6, colunas: 3, estilo: "cartao" } },
  parceiros: { rotulo: "Parceiros e colunistas", descricao: "Faixa com fotos, nomes e links", props: { titulo: "Colunistas", itens: [] } },
  clima: { rotulo: "Previsão do tempo", descricao: "Tempo agora e próximos dias", props: { cidade: "" }, largura: 4 },
  video: { rotulo: "Vídeo", descricao: "Vídeo do YouTube", props: { titulo: "", url: "" }, largura: 6 },
  divisor: { rotulo: "Espaço / linha", descricao: "Separa um trecho do outro", props: { linha: true, altura: "medio" } },
};

export function criarBloco(tipo: TipoBloco, extra: Partial<Bloco> = {}): Bloco {
  const p = PADROES[tipo];
  const b: Bloco = { id: novoId(), tipo, largura: p.largura ?? 12, ativo: true, props: structuredClone(p.props) };
  if (tipo === "secao") b.filhos = [];
  if (tipo === "banner") b.anuncio = { vendavel: true, nome: "Banner", preco: "", status: "livre" };
  return { ...b, ...extra, props: { ...b.props, ...(extra.props ?? {}) } };
}
