import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ImageOff } from "lucide-react";
import type { ConfigSite } from "../types";
import { CONFIG_PADRAO } from "../conteudo";

export interface ContextoSite {
  config: ConfigSite;
  /** Prefixo das rotas. "" no site público, "/site" na pré-visualização do painel. */
  base: string;
  /** Quando definido, cabeçalho e rodapé mostram o lápis de edição. */
  aoEditarParte?: (parte: "cabecalho" | "rodape") => void;
}

const Ctx = createContext<ContextoSite>({ config: CONFIG_PADRAO, base: "" });
export const ProvedorSite = Ctx.Provider;
export const useSite = () => useContext(Ctx);

export function LinkSite(p: { para: string; className?: string; children: ReactNode; aoClicar?: () => void; rotulo?: string }) {
  const { base } = useSite();
  const destino = p.para || "/";
  if (/^(https?:|mailto:|tel:)/.test(destino)) {
    return (
      <a href={destino} target="_blank" rel="noopener noreferrer" className={p.className} aria-label={p.rotulo} onClick={p.aoClicar}>
        {p.children}
      </a>
    );
  }
  return (
    <Link to={base + (destino.startsWith("/") ? destino : "/" + destino)} className={p.className} aria-label={p.rotulo} onClick={p.aoClicar}>
      {p.children}
    </Link>
  );
}

export function Foto(p: { src: string; alt: string; className?: string; prioridade?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  if (!p.src || falhou) {
    return (
      <div className={`flex items-center justify-center bg-linha/60 text-suave/50 ${p.className ?? ""}`} role="img" aria-label={p.alt}>
        <ImageOff className="size-6" />
      </div>
    );
  }
  return (
    <img
      src={p.src}
      alt={p.alt}
      loading={p.prioridade ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFalhou(true)}
      className={`bg-linha/60 object-cover ${p.className ?? ""}`}
    />
  );
}

export function nomeCategoria(config: ConfigSite, slug: string): string {
  return config.categorias.find((c) => c.slug === slug)?.nome ?? slug.replace(/-/g, " ");
}
