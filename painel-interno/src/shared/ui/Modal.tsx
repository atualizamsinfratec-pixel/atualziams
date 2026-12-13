import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, CircleAlert, CircleCheck, Info, X } from "lucide-react";

export interface TelaModal {
  titulo: string;
  conteudo: ReactNode;
  largura?: "pequena" | "media" | "grande";
  aoFechar?: () => void;
}

interface ApiModal {
  /** Abre uma tela. Se já houver um modal aberto, a tela entra no MESMO modal, com seta para voltar. */
  abrir: (tela: TelaModal) => void;
  voltar: () => void;
  fechar: () => void;
  aviso: (tipo: "sucesso" | "erro" | "info", titulo: string, mensagem: string) => void;
  confirmar: (titulo: string, mensagem: string, rotuloSim?: string, perigo?: boolean) => Promise<boolean>;
  aberto: boolean;
}

const Ctx = createContext<ApiModal | null>(null);

export function useModal(): ApiModal {
  const c = useContext(Ctx);
  if (!c) throw new Error("useModal precisa do ProvedorModal");
  return c;
}

const LARGURAS = { pequena: "max-w-md", media: "max-w-xl", grande: "max-w-3xl" };

export function ProvedorModal({ children }: { children: ReactNode }) {
  const [pilha, setPilha] = useState<TelaModal[]>([]);
  const [sentido, setSentido] = useState(1);
  const pilhaRef = useRef(pilha);
  pilhaRef.current = pilha;

  const abrir = useCallback((tela: TelaModal) => {
    setSentido(1);
    setPilha((p) => [...p, tela]);
  }, []);
  const voltar = useCallback(() => {
    setSentido(-1);
    setPilha((p) => {
      p[p.length - 1]?.aoFechar?.();
      return p.slice(0, -1);
    });
  }, []);
  const fechar = useCallback(() => {
    pilhaRef.current.forEach((t) => t.aoFechar?.());
    setPilha([]);
  }, []);

  const aviso = useCallback<ApiModal["aviso"]>(
    (tipo, titulo, mensagem) => {
      const Icone = tipo === "sucesso" ? CircleCheck : tipo === "erro" ? CircleAlert : Info;
      const cor = tipo === "sucesso" ? "text-marca bg-marca-clara" : tipo === "erro" ? "text-alerta bg-alerta-clara" : "text-aviso bg-aviso-clara";
      abrir({
        titulo,
        largura: "pequena",
        conteudo: (
          <div className="flex flex-col items-center gap-4 pb-2 text-center">
            <span className={`flex size-14 items-center justify-center rounded-full ${cor}`}>
              <Icone className="size-7" />
            </span>
            <p className="text-[15px] leading-relaxed text-suave">{mensagem}</p>
            <BotaoOk />
          </div>
        ),
      });
    },
    [abrir],
  );

  const confirmar = useCallback<ApiModal["confirmar"]>(
    (titulo, mensagem, rotuloSim = "Confirmar", perigo = false) =>
      new Promise<boolean>((resolver) => {
        let respondido = false;
        const responder = (v: boolean) => {
          if (respondido) return;
          respondido = true;
          resolver(v);
        };
        abrir({
          titulo,
          largura: "pequena",
          aoFechar: () => responder(false),
          conteudo: <Confirmacao mensagem={mensagem} rotuloSim={rotuloSim} perigo={perigo} aoResponder={responder} />,
        });
      }),
    [abrir],
  );

  useEffect(() => {
    if (!pilha.length) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", tecla);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = anterior;
    };
  }, [pilha.length, fechar]);

  const api = useMemo(() => ({ abrir, voltar, fechar, aviso, confirmar, aberto: pilha.length > 0 }), [abrir, voltar, fechar, aviso, confirmar, pilha.length]);
  const atual = pilha[pilha.length - 1];

  return (
    <Ctx.Provider value={api}>
      {children}
      <AnimatePresence>
        {atual && (
          <motion.div
            key="fundo"
            className="fixed inset-0 z-[100] flex items-end justify-center bg-tinta/30 p-0 backdrop-blur-md sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onMouseDown={(e) => e.target === e.currentTarget && fechar()}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={atual.titulo}
              layout
              className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-cartao shadow-flutuante sm:rounded-3xl ${LARGURAS[atual.largura ?? "media"]}`}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            >
              <header className="flex items-center gap-2 border-b border-linha px-5 py-4">
                {pilha.length > 1 && (
                  <button aria-label="Voltar" onClick={voltar} className="-ml-2 flex size-9 items-center justify-center rounded-full text-suave transition hover:bg-fundo hover:text-tinta">
                    <ChevronLeft className="size-5" />
                  </button>
                )}
                <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{atual.titulo}</h2>
                <button aria-label="Fechar" onClick={fechar} className="-mr-2 flex size-9 items-center justify-center rounded-full text-suave transition hover:bg-fundo hover:text-tinta">
                  <X className="size-5" />
                </button>
              </header>
              <div className="overflow-y-auto overflow-x-hidden">
                {/* Todas as telas ficam montadas (as de trás, escondidas) para não perder o que foi digitado. */}
                {pilha.map((tela, i) => (
                  <div key={i} hidden={i !== pilha.length - 1} className={`px-5 py-5 ${sentido > 0 ? "tela-entra" : "tela-volta"}`}>
                    {tela.conteudo}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

function BotaoOk() {
  const { voltar } = useModal();
  return (
    <button onClick={voltar} className="botao botao-marca min-w-32">
      Entendi
    </button>
  );
}

function Confirmacao(p: { mensagem: string; rotuloSim: string; perigo: boolean; aoResponder: (v: boolean) => void }) {
  const { voltar } = useModal();
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-relaxed text-suave">{p.mensagem}</p>
      <div className="flex justify-end gap-2">
        <button className="botao botao-claro" onClick={voltar}>
          Cancelar
        </button>
        <button
          className={`botao ${p.perigo ? "botao-alerta" : "botao-marca"}`}
          onClick={() => {
            p.aoResponder(true);
            voltar();
          }}
        >
          {p.rotuloSim}
        </button>
      </div>
    </div>
  );
}
