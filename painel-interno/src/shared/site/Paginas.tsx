import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { ArrowLeft, Check, Link2, LoaderCircle, Newspaper, Share2 } from "lucide-react";
import type { Materia, Pagina } from "../types";
import { buscarMateria, buscarMaterias } from "../conteudo";
import { formatarData } from "../util";
import { CartaoMateria, RenderBlocos, type OpcoesRender } from "./Blocos";
import { Cabecalho } from "./Cabecalho";
import { Rodape } from "./Rodape";
import { Foto, LinkSite, nomeCategoria, useSite } from "./Contexto";
import { useModal } from "../ui/Modal";

export function EstruturaSite({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-fundo">
      <Cabecalho />
      <div className="flex-1">{children}</div>
      <Rodape />
    </div>
  );
}

function useTitulo(titulo: string) {
  const { config, base } = useSite();
  useEffect(() => {
    if (!base) document.title = titulo ? `${titulo} | ${config.nome}` : `${config.nome} | ${config.slogan}`;
  }, [titulo, config.nome, config.slogan, base]);
}

export function PaginaInicial({ pagina, opcoes }: { pagina: Pagina; opcoes?: OpcoesRender }) {
  useTitulo("");
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <RenderBlocos blocos={pagina.blocos} opcoes={opcoes} />
    </main>
  );
}

function Estado({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-marca-clara text-marca">
        <Newspaper className="size-7" />
      </span>
      <h1 className="text-2xl font-extrabold">{titulo}</h1>
      <p className="text-suave">{texto}</p>
      <LinkSite para="/" className="botao botao-marca">
        <ArrowLeft className="size-4" /> Ir para o início
      </LinkSite>
    </main>
  );
}

export const PaginaNaoEncontrada = () => <Estado titulo="Página não encontrada" texto="O endereço pode ter mudado ou a página não existe mais." />;

const Carregando = () => (
  <div className="flex justify-center py-32 text-marca" role="status" aria-label="Carregando">
    <LoaderCircle className="size-8 animate-spin" />
  </div>
);

export function PaginaCategoria() {
  const { slug = "" } = useParams();
  const { config } = useSite();
  const nome = nomeCategoria(config, slug);
  const [itens, setItens] = useState<Materia[] | null>(null);
  const [temMais, setTemMais] = useState(true);
  const [buscando, setBuscando] = useState(false);
  useTitulo(nome);
  const LOTE = 12;

  useEffect(() => {
    let vivo = true;
    setItens(null);
    setTemMais(true);
    buscarMaterias({ categoria: slug, limite: LOTE })
      .then((r) => vivo && (setItens(r), setTemMais(r.length === LOTE)))
      .catch(() => vivo && setItens([]));
    return () => {
      vivo = false;
    };
  }, [slug]);

  const maisAntigas = async () => {
    if (!itens?.length) return;
    setBuscando(true);
    try {
      const r = await buscarMaterias({ categoria: slug, limite: LOTE, antesDe: itens[itens.length - 1]!.data });
      setItens([...itens, ...r]);
      setTemMais(r.length === LOTE);
    } catch {
      setTemMais(false);
    }
    setBuscando(false);
  };

  if (!itens) return <Carregando />;
  if (itens.length === 0) return <Estado titulo={nome} texto="Ainda não há matérias publicadas nesta editoria." />;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm font-bold uppercase tracking-wider text-marca-forte">Editoria</p>
      <h1 className="mb-8 mt-1 text-3xl font-extrabold capitalize sm:text-4xl">{nome}</h1>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((m) => (
          <CartaoMateria key={m.id} m={m} />
        ))}
      </div>
      {temMais && (
        <div className="mt-10 flex justify-center">
          <button onClick={maisAntigas} disabled={buscando} className="botao botao-claro">
            {buscando && <LoaderCircle className="size-4 animate-spin" />} Carregar mais notícias
          </button>
        </div>
      )}
    </main>
  );
}

export function PaginaMateria() {
  const { slug = "" } = useParams();
  const { config, base } = useSite();
  const modal = useModal();
  const [materia, setMateria] = useState<Materia | null | undefined>(undefined);
  const [relacionadas, setRelacionadas] = useState<Materia[]>([]);
  useTitulo(materia?.titulo ?? "");

  useEffect(() => {
    let vivo = true;
    setMateria(undefined);
    window.scrollTo({ top: 0 });
    buscarMateria(slug)
      .then((m) => {
        if (!vivo) return;
        setMateria(m);
        const cat = m?.categorias.find((c) => c !== "destaques") ?? m?.categorias[0];
        if (m && cat) void buscarMaterias({ categoria: cat, limite: 4 }).then((r) => vivo && setRelacionadas(r.filter((x) => x.id !== m.id).slice(0, 3))).catch(() => {});
      })
      .catch(() => vivo && setMateria(null));
    return () => {
      vivo = false;
    };
  }, [slug]);

  const html = useMemo(() => (materia ? DOMPurify.sanitize(materia.conteudoHtml, { ADD_TAGS: ["iframe"], ADD_ATTR: ["allowfullscreen", "frameborder", "allow"] }) : ""), [materia]);

  if (materia === undefined) return <Carregando />;
  if (!materia) return <Estado titulo="Matéria não encontrada" texto="Esta notícia pode ter sido retirada do ar." />;

  const endereco = base ? "" : window.location.href;
  const compartilhar = () =>
    modal.abrir({
      titulo: "Compartilhar notícia",
      largura: "pequena",
      conteudo: (
        <div className="flex flex-col gap-3">
          <p className="line-clamp-2 text-sm text-suave">{materia.titulo}</p>
          <a className="botao botao-marca" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${materia.titulo} ${endereco}`)}`}>
            Enviar pelo WhatsApp
          </a>
          <button
            className="botao botao-claro"
            onClick={() => {
              void navigator.clipboard?.writeText(endereco || window.location.href);
              modal.abrir({
                titulo: "Link copiado",
                largura: "pequena",
                conteudo: (
                  <p className="flex items-center gap-2 text-[15px] text-suave">
                    <Check className="size-5 text-marca" /> Agora é só colar onde quiser compartilhar.
                  </p>
                ),
              });
            }}
          >
            <Link2 className="size-4" /> Copiar link
          </button>
        </div>
      ),
    });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <article>
        <div className="mb-4 flex flex-wrap gap-2">
          {materia.categorias.slice(0, 3).map((c) => (
            <LinkSite key={c} para={`/categoria/${c}`} className="rounded-full bg-marca-clara px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-marca-forte transition hover:bg-marca hover:text-white">
              {nomeCategoria(config, c)}
            </LinkSite>
          ))}
        </div>
        <h1 className="text-3xl font-extrabold leading-tight text-balance sm:text-[2.6rem]">{materia.titulo}</h1>
        {materia.resumo && materia.origem !== "wordpress" && <p className="mt-4 text-lg leading-relaxed text-suave">{materia.resumo}</p>}
        <div className="mt-5 flex items-center justify-between gap-4 border-y border-linha py-3 text-sm text-suave">
          <time dateTime={materia.data}>{formatarData(materia.data)}</time>
          <button onClick={compartilhar} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-tinta transition hover:bg-marca-clara hover:text-marca-forte">
            <Share2 className="size-4" /> Compartilhar
          </button>
        </div>
        {materia.imagem && <Foto src={materia.imagem} alt={materia.imagemAlt || materia.titulo} prioridade className="mt-6 aspect-video w-full rounded-3xl" />}
        <div className="materia-corpo mt-8" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
      {relacionadas.length > 0 && (
        <aside className="mt-14 border-t border-linha pt-8">
          <h2 className="mb-5 text-xl font-extrabold">Leia também</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {relacionadas.map((m) => (
              <CartaoMateria key={m.id} m={m} />
            ))}
          </div>
        </aside>
      )}
    </main>
  );
}
