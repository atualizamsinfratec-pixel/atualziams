import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Database, ExternalLink, LayoutDashboard, LogOut, Megaphone, Menu, Newspaper, PanelsTopLeft, Settings, Users, X } from "lucide-react";
import { autenticacao } from "./auth";
import { useSessao } from "./sessao";
import { PAPEIS } from "./registro";
import { banco } from "./shared/dados";
import type { Notificacao } from "./shared/types";
import { useModal } from "./shared/ui/Modal";
import { cx, tempoRelativo } from "./shared/util";

const URL_SITE = (import.meta.env.VITE_URL_SITE_PUBLICO as string | undefined) || "";

export function Casca({ children }: { children: ReactNode }) {
  const { usuario, ehAdmin, ehDev } = useSessao();
  const modal = useModal();
  const local = useLocation();
  const [menu, setMenu] = useState(false);
  const [avisos, setAvisos] = useState<Notificacao[]>([]);

  useEffect(() => setMenu(false), [local.pathname]);
  useEffect(() => {
    if (!usuario) return;
    return banco.observar<Notificacao>("notificacoes", { onde: [["paraUid", "==", usuario.id]], ordem: ["criadoEm", "desc"], limite: 20 }, setAvisos);
  }, [usuario?.id]);

  const itens = [
    { para: "/", rotulo: "Início", icone: LayoutDashboard, fim: true },
    { para: "/site", rotulo: ehAdmin ? "Ver e editar o site" : "Ver o site", icone: PanelsTopLeft },
    ehAdmin && { para: "/noticias", rotulo: "Notícias", icone: Newspaper },
    { para: "/anuncios", rotulo: ehAdmin ? "Publicidade" : "Meus pedidos", icone: Megaphone },
    ehAdmin && { para: "/usuarios", rotulo: "Usuários", icone: Users },
    { para: "/configuracoes", rotulo: "Configurações", icone: Settings },
    ehDev && { para: "/sistema", rotulo: "Sistema", icone: Database },
  ].filter(Boolean) as { para: string; rotulo: string; icone: typeof Bell; fim?: boolean }[];

  const naoLidas = avisos.filter((a) => !a.lida).length;
  const abrirAvisos = () => {
    modal.abrir({
      titulo: "Notificações",
      largura: "pequena",
      conteudo:
        avisos.length === 0 ? (
          <p className="py-6 text-center text-sm text-suave">Nenhuma notificação por enquanto.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linha">
            {avisos.map((a) => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                <p className="flex items-center gap-2 text-sm font-bold">
                  {!a.lida && <span className="size-2 shrink-0 rounded-full bg-alerta" />} {a.titulo}
                </p>
                <p className="mt-0.5 text-sm text-suave">{a.mensagem}</p>
                <p className="mt-1 text-xs text-suave/70">{tempoRelativo(a.criadoEm)}</p>
              </li>
            ))}
          </ul>
        ),
    });
    avisos.filter((a) => !a.lida).forEach((a) => void banco.salvar("notificacoes", a.id, { lida: true }).catch(() => {}));
  };

  const navegacao = (
    <nav aria-label="Menu do painel" className="flex flex-1 flex-col gap-1">
      {itens.map((i) => (
        <NavLink key={i.para} to={i.para} end={i.fim} className={({ isActive }) => cx("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition", isActive ? "bg-marca text-white shadow-cartao" : "text-tinta/75 hover:bg-marca-clara hover:text-marca-forte")}>
          <i.icone className="size-[18px] shrink-0" /> {i.rotulo}
        </NavLink>
      ))}
    </nav>
  );
  const rodapeMenu = (
    <div className="flex flex-col gap-2 border-t border-linha pt-3">
      <div className="min-w-0 px-3">
        <p className="truncate text-sm font-bold">{usuario?.nome}</p>
        <p className="truncate text-xs text-suave">{PAPEIS[usuario?.papel ?? ""]}</p>
      </div>
      <button onClick={() => void autenticacao.sair()} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-suave transition hover:bg-alerta-clara hover:text-alerta">
        <LogOut className="size-[18px]" /> Sair
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-fundo lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col gap-6 border-r border-linha bg-cartao p-4 lg:flex">
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <img src="/logo-icone.png" alt="" className="size-9" />
          <div className="leading-tight">
            <p className="font-titulo text-[15px] font-extrabold">Atualiza MS</p>
            <p className="text-xs text-suave">Painel interno</p>
          </div>
        </div>
        {navegacao}
        {rodapeMenu}
      </aside>

      <div className="flex h-14 items-center gap-2 border-b border-linha bg-cartao px-4">
        <button className="flex size-9 items-center justify-center rounded-full border border-linha lg:hidden" onClick={() => setMenu(true)} aria-label="Abrir menu do painel">
          <Menu className="size-[18px]" />
        </button>
        <img src="/logo-icone.png" alt="" className="size-8 lg:hidden" />
        <div className="ml-auto flex items-center gap-2">
          {URL_SITE && (
            <a href={URL_SITE} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-full border border-linha px-3 py-1.5 text-sm font-semibold transition hover:border-marca hover:text-marca-forte sm:flex">
              <ExternalLink className="size-4" /> Abrir site público
            </a>
          )}
          <button onClick={abrirAvisos} className="relative flex size-9 items-center justify-center rounded-full border border-linha transition hover:border-marca hover:text-marca-forte" aria-label={naoLidas ? `Notificações: ${naoLidas} novas` : "Notificações"}>
            <Bell className="size-[18px]" />
            {naoLidas > 0 && <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-alerta text-[10px] font-bold text-white">{naoLidas}</span>}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-[60] bg-tinta/30 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)}>
            <motion.aside className="flex h-full w-72 max-w-[85vw] flex-col gap-6 bg-cartao p-4" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", stiffness: 360, damping: 34 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <p className="font-titulo font-extrabold">Painel interno</p>
                <button onClick={() => setMenu(false)} aria-label="Fechar menu do painel" className="flex size-9 items-center justify-center rounded-full border border-linha">
                  <X className="size-[18px]" />
                </button>
              </div>
              {navegacao}
              {rodapeMenu}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </div>
  );
}

export function Pagina({ titulo, texto, acoes, children }: { titulo: string; texto?: string; acoes?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{titulo}</h1>
          {texto && <p className="mt-1 text-sm text-suave">{texto}</p>}
        </div>
        {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
      </div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex flex-col gap-5">
        {children}
      </motion.div>
    </main>
  );
}
