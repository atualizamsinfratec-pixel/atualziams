import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowRight, ChevronsRight, CirclePlay, Link2, Megaphone, SquareDashed } from "lucide-react";
import type { Bloco, Materia } from "../types";
import { blocoVisivel } from "../arvore";
import { buscarManchetes, buscarMaterias } from "../conteudo";
import { cx, idYoutube, linkWhatsApp, tempoRelativo } from "../util";
import { Foto, LinkSite, nomeCategoria, useSite } from "./Contexto";
import { IconeClima, PainelClima, useClima } from "./Clima";
import { useModal } from "../ui/Modal";

export interface OpcoesRender {
  /** Modo de edição/pré-visualização do painel: mostra blocos ocultos e avisos de bloco vazio. */
  painel?: boolean;
  envolver?: (bloco: Bloco, conteudo: ReactNode, pai: Bloco | null) => ReactNode;
  secaoVazia?: (secao: Bloco) => ReactNode;
}
const CtxRender = createContext<OpcoesRender>({});

const LARGURAS: Record<number, string> = {
  12: "col-span-12",
  8: "col-span-12 lg:col-span-8",
  6: "col-span-12 md:col-span-6",
  4: "col-span-12 md:col-span-6 lg:col-span-4",
  3: "col-span-6 lg:col-span-3",
};

export function RenderBlocos({ blocos, opcoes = {} }: { blocos: Bloco[]; opcoes?: OpcoesRender }) {
  return (
    <CtxRender.Provider value={opcoes}>
      <Lista blocos={blocos} pai={null} />
    </CtxRender.Provider>
  );
}

function Lista({ blocos, pai }: { blocos: Bloco[]; pai: Bloco | null }) {
  const op = useContext(CtxRender);
  const visiveis = op.painel ? blocos : blocos.filter((b) => blocoVisivel(b));
  return (
    <div className={cx("grid grid-cols-12", pai ? "gap-x-5 gap-y-5" : "gap-x-6 gap-y-10")}>
      {visiveis.map((b) => {
        const conteudo = <Conteudo bloco={b} />;
        return (
          <div key={b.id} className={cx("min-w-0 has-[>.envelope-bloco:empty]:hidden", LARGURAS[b.largura] ?? LARGURAS[12])} data-bloco={b.id}>
            {op.envolver ? (
              op.envolver(b, conteudo, pai)
            ) : (
              <motion.div className="envelope-bloco" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.4, ease: "easeOut" }}>
                {conteudo}
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Conteudo({ bloco }: { bloco: Bloco }) {
  switch (bloco.tipo) {
    case "secao": return <Secao bloco={bloco} />;
    case "titulo": return <Titulo p={bloco.props} />;
    case "texto": return <Texto p={bloco.props} />;
    case "imagem": return <Imagem p={bloco.props} />;
    case "referencia": return <Referencia p={bloco.props} />;
    case "botao": return <Botao p={bloco.props} />;
    case "banner": return <Banner p={bloco.props} />;
    case "destaque": return <Destaque p={bloco.props} />;
    case "noticias": return <Noticias p={bloco.props} />;
    case "parceiros": return <Parceiros p={bloco.props} />;
    case "clima": return <CartaoClima p={bloco.props} />;
    case "video": return <Video p={bloco.props} />;
    case "divisor": return <Divisor p={bloco.props} />;
    default: return null;
  }
}

type P = { p: Record<string, any> };
const ALINHAR: Record<string, string> = { esquerda: "text-left", centro: "text-center", direita: "text-right" };
const JUSTIFICAR: Record<string, string> = { esquerda: "justify-start", centro: "justify-center", direita: "justify-end" };

function Aviso({ texto }: { texto: string }) {
  const { painel } = useContext(CtxRender);
  if (!painel) return null;
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-suave/40 px-4 py-8 text-sm text-suave">
      <SquareDashed className="size-4" /> {texto}
    </div>
  );
}

function CabecaQuadro({ titulo, link }: { titulo: string; link?: string }) {
  if (!titulo) return null;
  return (
    <div className="mb-5 flex items-end justify-between gap-4 border-b border-linha pb-3">
      <h2 className="relative text-xl font-extrabold after:absolute after:-bottom-[13px] after:left-0 after:h-[3px] after:w-12 after:rounded-full after:bg-marca">{titulo}</h2>
      {link && (
        <LinkSite para={link} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-marca-forte transition hover:gap-2">
          Ver tudo <ArrowRight className="size-4" />
        </LinkSite>
      )}
    </div>
  );
}

function Secao({ bloco }: { bloco: Bloco }) {
  const op = useContext(CtxRender);
  const fundo = bloco.props.fundo as string;
  const filhos = bloco.filhos ?? [];
  return (
    <section className={cx(fundo === "suave" && "rounded-3xl bg-marca-clara/60 p-5 sm:p-7", fundo === "cartao" && "rounded-3xl bg-cartao p-5 shadow-cartao sm:p-7")}>
      <CabecaQuadro titulo={bloco.props.titulo} />
      <Lista blocos={filhos} pai={bloco} />
      {filhos.length === 0 && (op.secaoVazia ? op.secaoVazia(bloco) : <Aviso texto="Bloco geral vazio" />)}
    </section>
  );
}

function Titulo({ p }: P) {
  const tamanho = p.tamanho === "grande" ? "text-3xl sm:text-4xl" : p.tamanho === "pequeno" ? "text-lg" : "text-2xl";
  return <h2 className={cx("font-extrabold leading-tight text-balance", tamanho, ALINHAR[p.alinhamento])}>{p.texto}</h2>;
}

function Texto({ p }: P) {
  const tamanho = p.tamanho === "grande" ? "text-lg" : p.tamanho === "pequeno" ? "text-sm" : "text-base";
  return <p className={cx("whitespace-pre-line leading-relaxed text-tinta/85", tamanho, ALINHAR[p.alinhamento])}>{p.texto}</p>;
}

const PROPORCOES: Record<string, string> = { "16/9": "aspect-video", "4/3": "aspect-[4/3]", "1/1": "aspect-square", "3/4": "aspect-[3/4]", livre: "" };

function Imagem({ p }: P) {
  if (!p.url) return <Aviso texto="Imagem ainda não escolhida" />;
  const img =
    p.proporcao === "livre" ? (
      <img src={p.url} alt={p.alt || ""} loading="lazy" className="h-auto w-full rounded-2xl" />
    ) : (
      <Foto src={p.url} alt={p.alt || ""} className={cx("w-full rounded-2xl", PROPORCOES[p.proporcao] ?? "aspect-video")} />
    );
  return (
    <figure>
      {p.link ? <LinkSite para={p.link}>{img}</LinkSite> : img}
      {p.legenda && <figcaption className="mt-2 text-sm text-suave">{p.legenda}</figcaption>}
    </figure>
  );
}

function Referencia({ p }: P) {
  const corpo = (
    <span className="inline-flex items-start gap-1.5 text-sm italic text-suave">
      <Link2 className="mt-0.5 size-3.5 shrink-0" /> {p.texto}
    </span>
  );
  return p.link ? (
    <LinkSite para={p.link} className="underline-offset-4 hover:underline">
      {corpo}
    </LinkSite>
  ) : (
    corpo
  );
}

function Botao({ p }: P) {
  return (
    <div className={cx("flex", JUSTIFICAR[p.alinhamento])}>
      <LinkSite para={p.link || "/"} className={cx("botao", p.estilo === "contorno" ? "botao-claro" : "botao-marca")}>
        {p.texto}
      </LinkSite>
    </div>
  );
}

const FORMATOS: Record<string, string> = { largo: "aspect-[970/250]", medio: "aspect-[16/9]", quadrado: "aspect-square", alto: "aspect-[3/4]" };

function Banner({ p }: P) {
  const { config } = useSite();
  const modal = useModal();
  if (p.url) {
    const img = <img src={p.url} alt={p.alt || "Publicidade"} loading="lazy" className="h-auto w-full rounded-2xl" />;
    return (
      <div>
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-suave/70">Publicidade</span>
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener noreferrer sponsored">
            {img}
          </a>
        ) : (
          img
        )}
      </div>
    );
  }
  const anunciar = () =>
    modal.abrir({
      titulo: "Anuncie no " + config.nome,
      largura: "pequena",
      conteudo: (
        <div className="flex flex-col gap-4">
          <p className="text-[15px] leading-relaxed text-suave">Sua marca pode aparecer neste espaço. Fale com a nossa equipe comercial e conheça os formatos disponíveis.</p>
          {config.redes.whatsapp ? (
            <a className="botao botao-marca" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(config.redes.whatsapp, `Olá! Tenho interesse em anunciar no ${config.nome}.`)}>
              Conversar no WhatsApp
            </a>
          ) : (
            <p className="rounded-2xl bg-fundo px-4 py-3 text-sm text-suave">Entre em contato pelos canais informados no rodapé do site.</p>
          )}
        </div>
      ),
    });
  return (
    <button onClick={anunciar} className={cx("group flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-suave/30 bg-cartao/60 px-4 text-suave transition hover:border-marca hover:bg-marca-clara/50 hover:text-marca-forte", FORMATOS[p.formato] ?? FORMATOS.largo, "min-h-28", (p.formato ?? "largo") === "largo" ? "max-h-40" : "max-h-72")}>
      <Megaphone className="size-5" />
      <span className="text-sm font-semibold">Espaço publicitário</span>
      <span className="text-xs">Anuncie aqui</span>
    </button>
  );
}

function useLista(carregar: () => Promise<Materia[]>, chave: string) {
  const [itens, setItens] = useState<Materia[] | null>(null);
  useEffect(() => {
    let vivo = true;
    setItens(null);
    carregar()
      .then((r) => vivo && setItens(r))
      .catch(() => vivo && setItens([]));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  return itens;
}

const Osso = ({ className }: { className: string }) => <div className={cx("animate-pulse rounded-2xl bg-linha/70", className)} />;

function Selo({ slug }: { slug?: string }) {
  const { config } = useSite();
  if (!slug) return null;
  return <span className="text-[11px] font-bold uppercase tracking-wider text-marca-forte">{nomeCategoria(config, slug)}</span>;
}

/** Editoria mais específica da matéria (evita mostrar sempre "Destaques"). */
export const editoria = (m: Materia) => m.categorias.find((c) => c !== "destaques" && c !== "mato-grosso-do-sul" && c !== "cidades") ?? m.categorias[0];

function Destaque({ p }: P) {
  const { config } = useSite();
  const laterais = Math.max(0, Math.min(6, Number(p.laterais) || 0));
  const itens = useLista(() => buscarManchetes(p.categoria, laterais + 1), `m|${p.categoria}|${laterais}`);
  if (!itens)
    return (
      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Osso className="aspect-[16/10]" />
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <Osso key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  const [principal, ...resto] = itens;
  if (!principal) return <Aviso texto="Nenhuma matéria encontrada para a manchete" />;
  if (p.estilo !== "foto") {
    // Manchete organizada pelo título: texto grande, foto ao lado e chamadas em duas colunas logo abaixo.
    return (
      <div>
        <LinkSite para={`/noticia/${principal.slug}`} className="group grid items-center gap-6 md:grid-cols-[1.25fr_1fr] md:gap-8">
          <div className="min-w-0">
            <Selo slug={editoria(principal)} />
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.12] text-balance transition group-hover:text-marca-forte sm:text-4xl lg:text-[2.75rem]">{principal.titulo}</h2>
            {principal.resumo && <p className="mt-3 line-clamp-2 text-base leading-relaxed text-suave">{principal.resumo}</p>}
            <span className="mt-3 block text-xs text-suave">{tempoRelativo(principal.data)}</span>
          </div>
          <div className="overflow-hidden rounded-2xl">
            <Foto src={principal.imagem} alt={principal.imagemAlt || principal.titulo} prioridade className="aspect-[16/10] w-full transition duration-700 group-hover:scale-[1.03]" />
          </div>
        </LinkSite>
        {resto.length > 0 && (
          <ul className="mt-6 grid gap-x-8 gap-y-3 border-t border-linha pt-5 sm:grid-cols-2">
            {resto.map((m) => (
              <li key={m.id}>
                <LinkSite para={`/noticia/${m.slug}`} className="group flex items-start gap-1.5 text-[15px] font-medium leading-snug text-tinta/85 transition hover:text-marca-forte">
                  <ChevronsRight className="mt-0.5 size-4 shrink-0 text-marca" />
                  <span className="line-clamp-2">{m.titulo}</span>
                </LinkSite>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  return (
    <div className={cx("grid gap-6", resto.length > 0 && "lg:grid-cols-[1.7fr_1fr]")}>
      <LinkSite para={`/noticia/${principal.slug}`} className="group relative block overflow-hidden rounded-3xl bg-tinta shadow-cartao">
        <Foto src={principal.imagem} alt={principal.imagemAlt || principal.titulo} prioridade className="aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.03] sm:aspect-[16/10]" />
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/55 to-transparent p-5 pt-24 sm:p-8 sm:pt-32">
          <span className="mb-3 inline-block rounded-full bg-marca px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">{nomeCategoria(config, editoria(principal) ?? "")}</span>
          <h2 className="max-w-3xl text-2xl font-extrabold leading-tight text-white text-balance sm:text-4xl">{principal.titulo}</h2>
          <p className="mt-2 hidden max-w-2xl text-sm leading-relaxed text-white/80 sm:line-clamp-2">{principal.resumo}</p>
        </div>
      </LinkSite>
      {resto.length > 0 && (
        <ul className="flex flex-col divide-y divide-linha">
          {resto.map((m) => (
            <li key={m.id} className="py-4 first:pt-0 last:pb-0">
              <LinkSite para={`/noticia/${m.slug}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <div className="min-w-0">
                  <Selo slug={editoria(m)} />
                  <h3 className="mt-1 line-clamp-3 text-[15px] font-bold leading-snug transition group-hover:text-marca-forte">{m.titulo}</h3>
                  <span className="mt-1.5 block text-xs text-suave">{tempoRelativo(m.data)}</span>
                </div>
                <Foto src={m.imagem} alt="" className="size-20 shrink-0 rounded-xl sm:size-24" />
              </LinkSite>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const COLUNAS: Record<number, string> = { 1: "grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };

export function CartaoMateria({ m }: { m: Materia }) {
  return (
    <LinkSite para={`/noticia/${m.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-cartao shadow-cartao transition duration-300 hover:-translate-y-1">
      <div className="overflow-hidden">
        <Foto src={m.imagem} alt={m.imagemAlt || ""} className="aspect-[16/10] w-full transition duration-700 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <Selo slug={editoria(m)} />
        <h3 className="line-clamp-3 text-base font-bold leading-snug transition group-hover:text-marca-forte">{m.titulo}</h3>
        <span className="mt-auto pt-2 text-xs text-suave">{tempoRelativo(m.data)}</span>
      </div>
    </LinkSite>
  );
}

function Noticias({ p }: P) {
  const quantidade = Math.max(1, Math.min(12, Number(p.quantidade) || 6));
  const itens = useLista(() => buscarMaterias({ categoria: p.categoria || undefined, limite: quantidade }), `n|${p.categoria}|${quantidade}`);
  const link = p.categoria ? `/categoria/${p.categoria}` : undefined;
  const lista = p.estilo === "lista";
  const compacto = p.estilo === "compacto";
  const { painel } = useContext(CtxRender);
  // No site público, um quadro sem nenhuma matéria some por inteiro (sem título solto na página).
  if (itens?.length === 0 && !painel) return null;
  return (
    <section>
      <CabecaQuadro titulo={p.titulo} link={link} />
      {!itens ? (
        <div className={cx("grid gap-5", lista ? "grid-cols-1" : compacto ? "sm:grid-cols-2" : COLUNAS[p.colunas] ?? COLUNAS[3])}>
          {Array.from({ length: Math.min(quantidade, 4) }, (_, i) => (
            <Osso key={i} className={lista ? "h-20" : compacto ? "h-28" : "aspect-[4/3]"} />
          ))}
        </div>
      ) : itens.length === 0 ? (
        <Aviso texto="Nenhuma matéria nesta editoria ainda" />
      ) : compacto ? (
        <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {itens.map((m) => (
            <li key={m.id}>
              <LinkSite para={`/noticia/${m.slug}`} className="group grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3.5">
                <div className="overflow-hidden rounded-xl">
                  <Foto src={m.imagem} alt="" className="aspect-[4/3] w-32 transition duration-700 group-hover:scale-105 sm:w-40" />
                </div>
                <div className="min-w-0">
                  <Selo slug={editoria(m)} />
                  <h3 className="mt-0.5 line-clamp-4 text-[15px] font-bold leading-snug transition group-hover:text-marca-forte">{m.titulo}</h3>
                  <span className="mt-1.5 block text-xs text-suave">{tempoRelativo(m.data)}</span>
                </div>
              </LinkSite>
            </li>
          ))}
        </ul>
      ) : lista ? (
        <ul className="flex flex-col divide-y divide-linha">
          {itens.map((m) => (
            <li key={m.id} className="py-3.5 first:pt-0 last:pb-0">
              <LinkSite para={`/noticia/${m.slug}`} className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
                <Foto src={m.imagem} alt="" className="size-[72px] shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-[15px] font-bold leading-snug transition group-hover:text-marca-forte">{m.titulo}</h3>
                  <span className="mt-1 block text-xs text-suave">{tempoRelativo(m.data)}</span>
                </div>
              </LinkSite>
            </li>
          ))}
        </ul>
      ) : (
        <div className={cx("grid gap-5", COLUNAS[p.colunas] ?? COLUNAS[3])}>
          {itens.map((m) => (
            <CartaoMateria key={m.id} m={m} />
          ))}
        </div>
      )}
    </section>
  );
}

function Parceiros({ p }: P) {
  const itens = (p.itens ?? []) as { nome: string; funcao?: string; imagem?: string; link?: string }[];
  if (itens.length === 0) return <Aviso texto="Adicione parceiros ou colunistas neste bloco" />;
  return (
    <section>
      <CabecaQuadro titulo={p.titulo} />
      <ul className="flex snap-x gap-4 overflow-x-auto pb-2">
        {itens.map((it, i) => {
          const corpo = (
            <div className="flex w-36 shrink-0 snap-start flex-col items-center gap-2 rounded-2xl bg-cartao px-3 py-5 text-center shadow-cartao transition hover:-translate-y-1">
              <Foto src={it.imagem ?? ""} alt={it.nome} className="size-20 rounded-full ring-2 ring-marca-clara" />
              <span className="line-clamp-2 text-sm font-bold leading-tight">{it.nome}</span>
              {it.funcao && <span className="line-clamp-1 text-xs text-suave">{it.funcao}</span>}
            </div>
          );
          return <li key={i}>{it.link ? <LinkSite para={it.link}>{corpo}</LinkSite> : corpo}</li>;
        })}
      </ul>
    </section>
  );
}

function CartaoClima({ p }: P) {
  const { config } = useSite();
  const clima = useClima(p.cidade || config.clima.cidade);
  if (clima === undefined) return <Osso className="h-56" />;
  if (!clima) return <Aviso texto="Previsão do tempo indisponível no momento" />;
  return (
    <section className="h-full rounded-3xl bg-cartao p-5 shadow-cartao sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-suave">
        <IconeClima condicao={clima.condicao} className="size-4 text-marca" /> Tempo agora
      </h2>
      <PainelClima clima={clima} />
    </section>
  );
}

function Video({ p }: P) {
  const [tocando, setTocando] = useState(false);
  const id = idYoutube(p.url);
  if (!id) return <Aviso texto="Cole o link de um vídeo do YouTube" />;
  return (
    <section>
      <CabecaQuadro titulo={p.titulo} />
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-tinta shadow-cartao">
        {tocando ? (
          <iframe className="absolute inset-0 size-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={p.titulo || "Vídeo"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button onClick={() => setTocando(true)} className="group absolute inset-0" aria-label={`Assistir: ${p.titulo || "vídeo"}`}>
            <Foto src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="size-full" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/40">
              <CirclePlay className="size-16 text-white drop-shadow-lg transition group-hover:scale-110" strokeWidth={1.5} />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

function Divisor({ p }: P) {
  const altura = p.altura === "grande" ? "py-8" : p.altura === "pequeno" ? "py-1" : "py-4";
  return <div className={altura}>{p.linha && <hr className="border-linha" />}</div>;
}
