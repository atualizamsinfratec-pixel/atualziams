import { createContext, useContext, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUp, CalendarClock, Copy, Eye, EyeOff, GripVertical, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import type { Bloco, ConfigSite, TipoBloco } from "../shared/types";
import { PADROES, acharBloco, blocoVisivel, contem, criarBloco, deslocar, duplicar, inserir, mapear, mover, remover, trocar, type Posicao } from "../shared/arvore";
import type { OpcoesRender } from "../shared/site/Blocos";
import { useModal } from "../shared/ui/Modal";
import { cx } from "../shared/util";
import { FormBloco, SeletorBloco } from "./FormBloco";

type Zona = "antes" | "depois" | "trocar" | "dentro";

interface Ed {
  sobre: string | null;
  setSobre: (id: string | null) => void;
  arrastando: string | null;
  alvo: { id: string; zona: Zona } | null;
  iniciar: (id: string) => void;
  mirar: (id: string, zona: Zona) => void;
  soltar: () => void;
  terminar: () => void;
  proibido: (alvoId: string) => boolean;
  adicionar: (alvoId: string | null, pos: Posicao) => void;
  editar: (b: Bloco) => void;
  alterar: (fn: (b: Bloco[]) => Bloco[]) => void;
  apagar: (b: Bloco) => void;
}
const Ctx = createContext<Ed | null>(null);

/** Liga o modo de edição: devolve as opções que a página usa para desenhar cada bloco com as ferramentas. */
export function useEditor(blocos: Bloco[], alterar: (fn: (b: Bloco[]) => Bloco[]) => void, config: ConfigSite) {
  const modal = useModal();
  const [sobre, setSobre] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<Ed["alvo"]>(null);
  const ref = useRef({ blocos, arrastando, alvo });
  ref.current = { blocos, arrastando, alvo };

  const ed = useMemo<Ed>(() => {
    const editar = (b: Bloco) =>
      modal.abrir({ titulo: `Editar: ${PADROES[b.tipo].rotulo}`, conteudo: <FormBloco bloco={b} config={config} aoAplicar={(novo) => alterar((bs) => mapear(bs, b.id, () => novo))} /> });
    return {
      sobre,
      setSobre,
      arrastando,
      alvo,
      iniciar: (id) => setArrastando(id),
      mirar: (id, zona) => setAlvo((a) => (a?.id === id && a.zona === zona ? a : { id, zona })),
      terminar: () => (setArrastando(null), setAlvo(null)),
      soltar: () => {
        const { arrastando: origem, alvo: destino } = ref.current;
        if (origem && destino) {
          alterar((bs) => (destino.zona === "trocar" ? trocar(bs, origem, destino.id) : mover(bs, origem, destino.id, destino.zona)));
        }
        setArrastando(null);
        setAlvo(null);
      },
      proibido: (alvoId) => {
        const origem = ref.current.arrastando ? acharBloco(ref.current.blocos, ref.current.arrastando) : null;
        return !origem || contem(origem, alvoId);
      },
      adicionar: (alvoId, pos) =>
        modal.abrir({
          titulo: "Adicionar um campo",
          conteudo: (
            <SeletorBloco
              aoEscolher={(tipo: TipoBloco) => {
                const novo = criarBloco(tipo);
                alterar((bs) => inserir(bs, novo, alvoId, pos));
                modal.fechar();
                if (tipo !== "divisor") editar(novo);
              }}
            />
          ),
        }),
      editar,
      alterar,
      apagar: (b) =>
        void modal.confirmar("Apagar este bloco?", `O bloco “${PADROES[b.tipo].rotulo}” e tudo o que estiver dentro dele sairá da página.`, "Apagar", true).then((sim) => sim && alterar((bs) => remover(bs, b.id))),
    };
  }, [sobre, arrastando, alvo, alterar, config, modal]);

  const opcoes = useMemo<OpcoesRender>(
    () => ({
      painel: true,
      envolver: (bloco, conteudo) => (
        <Ctx.Provider value={ed}>
          <Moldura bloco={bloco}>{conteudo}</Moldura>
        </Ctx.Provider>
      ),
      secaoVazia: (secao) => (
        <button onClick={() => ed.adicionar(secao.id, "dentro")} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-marca/50 px-4 py-8 text-sm font-semibold text-marca-forte transition hover:bg-marca-clara">
          <Plus className="size-4" /> Adicionar um campo dentro deste bloco
        </button>
      ),
    }),
    [ed],
  );
  return { opcoes, ed };
}

function LinhaAlvo({ embaixo }: { embaixo?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, scaleX: 0.7 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ duration: 0.18 }} className={cx("pointer-events-none absolute inset-x-0 z-20 flex items-center gap-2", embaixo ? "-bottom-[18px]" : "-top-[18px]")}>
      <span className="h-1 flex-1 rounded-full bg-alerta" />
      <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="flex size-7 items-center justify-center rounded-full bg-alerta text-white shadow-flutuante">
        <Plus className="size-4" />
      </motion.span>
      <span className="h-1 flex-1 rounded-full bg-alerta" />
    </motion.div>
  );
}

function Moldura({ bloco, children }: { bloco: Bloco; children: ReactNode }) {
  const ed = useContext(Ctx)!;
  const caixa = useRef<HTMLDivElement>(null);
  const rotulo = PADROES[bloco.tipo].rotulo;
  const ehSecao = bloco.tipo === "secao";
  const sendoArrastado = ed.arrastando === bloco.id;
  const ativo = ed.sobre === bloco.id && (!ed.arrastando || sendoArrastado);
  const zona = ed.alvo?.id === bloco.id ? ed.alvo.zona : null;
  const visivel = blocoVisivel(bloco);

  const sobreArraste = (e: DragEvent) => {
    if (!ed.arrastando || sendoArrastado || ed.proibido(bloco.id)) return;
    e.preventDefault();
    e.stopPropagation();
    const r = caixa.current!.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height;
    ed.mirar(bloco.id, y < 0.28 ? "antes" : y > 0.72 ? "depois" : ehSecao ? "dentro" : "trocar");
  };

  const Ferramenta = ({ nome, aoClicar, children: icone, perigo }: { nome: string; aoClicar: () => void; children: ReactNode; perigo?: boolean }) => (
    <button type="button" aria-label={`${nome}: ${rotulo}`} title={nome} onClick={(e) => (e.stopPropagation(), aoClicar())} className={cx("flex size-8 items-center justify-center rounded-full transition", perigo ? "hover:bg-alerta" : "hover:bg-white/20")}>
      {icone}
    </button>
  );

  return (
    <div
      ref={caixa}
      data-moldura={bloco.id}
      onMouseOver={(e) => (e.stopPropagation(), ed.setSobre(bloco.id))}
      onClick={(e) => (e.stopPropagation(), ed.setSobre(bloco.id))}
      onDragOver={sobreArraste}
      onDrop={(e) => (e.preventDefault(), e.stopPropagation(), ed.soltar())}
      className={cx(
        "relative rounded-2xl transition duration-200",
        ativo && "outline-2 outline-offset-[6px] outline-marca/70",
        (zona === "trocar" || zona === "dentro") && "alvo-troca",
        sendoArrastado && "opacity-30",
        !visivel && !sendoArrastado && "opacity-45",
        ehSecao && !ativo && "outline-1 outline-offset-[6px] outline-dashed outline-suave/30",
      )}
    >
      {zona === "antes" && <LinhaAlvo />}
      <div className={ehSecao ? undefined : "pointer-events-none select-none"}>{children}</div>
      {zona === "depois" && <LinhaAlvo embaixo />}
      {(zona === "trocar" || zona === "dentro") && (
        <span className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-alerta px-4 py-2 text-sm font-bold text-white shadow-flutuante">
          {zona === "trocar" ? "Solte para trocar de lugar" : "Solte para colocar dentro"}
        </span>
      )}

      <div className="pointer-events-none absolute right-2 top-2 z-10 flex gap-1">
        {!bloco.ativo && <span className="flex items-center gap-1 rounded-full bg-tinta px-2 py-1 text-[11px] font-bold text-white"><EyeOff className="size-3" /> Oculto</span>}
        {bloco.ativo && !visivel && <span className="flex items-center gap-1 rounded-full bg-aviso px-2 py-1 text-[11px] font-bold text-white"><CalendarClock className="size-3" /> Fora da data</span>}
        {bloco.anuncio?.vendavel && <span className="flex items-center gap-1 rounded-full bg-marca-forte px-2 py-1 text-[11px] font-bold text-white"><Megaphone className="size-3" /> Vaga</span>}
      </div>

      {ativo && (
        <>
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="absolute -top-5 left-2 z-30 flex items-center gap-0.5 rounded-full bg-tinta p-1 text-white shadow-flutuante">
            <span
              draggable
              role="button"
              tabIndex={0}
              aria-label={`Arrastar: ${rotulo}`}
              title="Segure e arraste para mudar de lugar"
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", bloco.id);
                if (caixa.current) e.dataTransfer.setDragImage(caixa.current, 24, 24);
                ed.iniciar(bloco.id);
              }}
              onDragEnd={ed.terminar}
              className="flex size-8 cursor-grab items-center justify-center rounded-full hover:bg-white/20 active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </span>
            <span className="hidden px-1 text-xs font-bold sm:block">{rotulo}</span>
            <Ferramenta nome="Editar" aoClicar={() => ed.editar(bloco)}><Pencil className="size-4" /></Ferramenta>
            <Ferramenta nome="Subir" aoClicar={() => ed.alterar((bs) => deslocar(bs, bloco.id, -1))}><ArrowUp className="size-4" /></Ferramenta>
            <Ferramenta nome="Descer" aoClicar={() => ed.alterar((bs) => deslocar(bs, bloco.id, 1))}><ArrowDown className="size-4" /></Ferramenta>
            <Ferramenta nome={bloco.ativo ? "Ocultar do site" : "Mostrar no site"} aoClicar={() => ed.alterar((bs) => mapear(bs, bloco.id, (b) => ({ ...b, ativo: !b.ativo })))}>
              {bloco.ativo ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            </Ferramenta>
            <Ferramenta nome="Duplicar" aoClicar={() => ed.alterar((bs) => duplicar(bs, bloco.id))}><Copy className="size-4" /></Ferramenta>
            <Ferramenta nome="Apagar" perigo aoClicar={() => ed.apagar(bloco)}><Trash2 className="size-4" /></Ferramenta>
          </motion.div>
          {!ed.arrastando && (
            <>
              <button type="button" aria-label={`Adicionar campo acima de: ${rotulo}`} title="Adicionar campo acima" onClick={(e) => (e.stopPropagation(), ed.adicionar(bloco.id, "antes"))} className="absolute -top-4 left-1/2 z-30 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-marca text-white shadow-flutuante transition hover:scale-110">
                <Plus className="size-4" />
              </button>
              <button type="button" aria-label={`Adicionar campo abaixo de: ${rotulo}`} title="Adicionar campo abaixo" onClick={(e) => (e.stopPropagation(), ed.adicionar(bloco.id, "depois"))} className="absolute -bottom-4 left-1/2 z-30 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-marca text-white shadow-flutuante transition hover:scale-110">
                <Plus className="size-4" />
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
