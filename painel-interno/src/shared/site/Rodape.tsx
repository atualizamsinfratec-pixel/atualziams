import { ArrowUpToLine, Mail, Pencil, Phone } from "lucide-react";
import { LinkSite, useSite } from "./Contexto";
import { linkWhatsApp } from "../util";

/* A biblioteca de ícones não traz logotipos de marcas; estes são desenhos simples próprios. */
const Marca = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const DESENHOS = {
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.3 6.7h.01",
  facebook: "M14 8V6.5A1.5 1.5 0 0 1 15.5 5H17V2h-2.5A4.5 4.5 0 0 0 10 6.5V8H7.5v3H10v11h4V11h2.5l.5-3H14z",
  youtube: "M3 8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5v-7zM10 9l5 3-5 3V9z",
  whatsapp: "M3.5 20.5l1.3-4.6A8.5 8.5 0 1 1 8 19.2l-4.5 1.3zM9 8.5c0 3.5 3 6.5 6.5 6.5",
};

export function Rodape() {
  const { config, aoEditarParte } = useSite();
  const { redes, rodape } = config;
  const sociais = [
    redes.instagram && { nome: "Instagram", url: redes.instagram, d: DESENHOS.instagram },
    redes.facebook && { nome: "Facebook", url: redes.facebook, d: DESENHOS.facebook },
    redes.youtube && { nome: "YouTube", url: redes.youtube, d: DESENHOS.youtube },
    redes.whatsapp && { nome: "WhatsApp", url: linkWhatsApp(redes.whatsapp, `Olá! Vim pelo site ${config.nome}.`), d: DESENHOS.whatsapp },
  ].filter(Boolean) as { nome: string; url: string; d: string }[];

  return (
    <footer className="relative mt-16 border-t border-linha bg-cartao">
      {aoEditarParte && (
        <button onClick={() => aoEditarParte("rodape")} className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-tinta text-white shadow-cartao transition hover:scale-105" aria-label="Editar rodapé">
          <Pencil className="size-4" />
        </button>
      )}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <img src={config.logoCompleta} alt={config.nome} className="h-10 w-auto self-start" loading="lazy" />
          <p className="max-w-xs text-sm leading-relaxed text-suave">{rodape.texto}</p>
          {sociais.length > 0 && (
            <ul className="flex gap-2">
              {sociais.map((s) => (
                <li key={s.nome}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.nome} className="flex size-10 items-center justify-center rounded-full border border-linha text-tinta/70 transition hover:border-marca hover:bg-marca-clara hover:text-marca-forte">
                    <Marca d={s.d} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Editorias no rodapé">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-suave">Editorias</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {config.menu.map((m) => (
              <li key={m.rotulo + m.link}>
                <LinkSite para={m.link} className="transition hover:text-marca-forte">
                  {m.rotulo}
                </LinkSite>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-suave">Contato</h3>
          <ul className="flex flex-col gap-2 text-sm">
            {rodape.telefone && (
              <li className="flex items-center gap-2">
                <Phone className="size-4 text-marca" /> {rodape.telefone}
              </li>
            )}
            {rodape.email && (
              <li className="flex items-center gap-2">
                <Mail className="size-4 text-marca" />
                <a href={`mailto:${rodape.email}`} className="break-all hover:text-marca-forte">
                  {rodape.email}
                </a>
              </li>
            )}
            {!rodape.telefone && !rodape.email && <li className="text-suave">Fale com a redação pelas redes sociais.</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-linha">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-suave">
          <span>
            © {new Date().getFullYear()} {rodape.creditos}
          </span>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-1.5 rounded-full border border-linha px-3 py-1.5 font-semibold text-tinta transition hover:border-marca hover:text-marca-forte">
            <ArrowUpToLine className="size-3.5" /> Voltar ao início
          </button>
        </div>
      </div>
    </footer>
  );
}
