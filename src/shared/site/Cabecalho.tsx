import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, Pencil, X } from "lucide-react";
import { LinkSite, useSite } from "./Contexto";
import { SeloClima } from "./Clima";

export function Cabecalho() {
  const { config, aoEditarParte } = useSite();
  const [aberto, setAberto] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-linha bg-fundo/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <LinkSite para="/" rotulo={`${config.nome}: página inicial`} className="shrink-0 transition hover:opacity-80">
          <img src={config.logoIcone} alt={config.nome} className="size-10" />
        </LinkSite>
        <nav aria-label="Editorias" className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex">
          {config.menu.map((m) => (
            <LinkSite key={m.rotulo + m.link} para={m.link} className="rounded-full px-3 py-1.5 text-sm font-semibold text-tinta/80 transition hover:bg-marca-clara hover:text-marca-forte">
              {m.rotulo}
            </LinkSite>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {config.clima.mostrarNoTopo && <SeloClima cidade={config.clima.cidade} />}
          {aoEditarParte && (
            <button onClick={() => aoEditarParte("cabecalho")} className="flex size-9 items-center justify-center rounded-full bg-tinta text-white shadow-cartao transition hover:scale-105" aria-label="Editar cabeçalho e menu">
              <Pencil className="size-4" />
            </button>
          )}
          <button className="flex size-10 items-center justify-center rounded-full border border-linha bg-cartao lg:hidden" onClick={() => setAberto((v) => !v)} aria-label={aberto ? "Fechar menu" : "Abrir menu"} aria-expanded={aberto}>
            {aberto ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {aberto && (
          <motion.nav
            aria-label="Editorias"
            className="overflow-hidden border-t border-linha bg-fundo lg:hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-1 px-4 py-3">
              {config.menu.map((m) => (
                <LinkSite key={m.rotulo + m.link} para={m.link} aoClicar={() => setAberto(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold transition hover:bg-marca-clara">
                  {m.rotulo}
                </LinkSite>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
