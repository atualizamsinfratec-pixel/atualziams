import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle, Megaphone, MessageCircle, Pencil, Plus, Save, Undo2, Upload, X } from "lucide-react";
import type { Bloco, ConfigPagamento, ConfigSite, Pagina } from "../shared/types";
import { PAGAMENTO_PADRAO, carregarConfig, carregarPagina, esquecerMaterias } from "../shared/conteudo";
import { banco } from "../shared/dados";
import { mensagemAmigavel } from "../shared/mensagens";
import { ProvedorSite } from "../shared/site/Contexto";
import type { OpcoesRender } from "../shared/site/Blocos";
import { EstruturaSite, PaginaCategoria, PaginaInicial, PaginaMateria, PaginaNaoEncontrada } from "../shared/site/Paginas";
import { useModal } from "../shared/ui/Modal";
import { cx, linkWhatsApp } from "../shared/util";
import { useSessao } from "../sessao";
import { registrarEvento } from "../registro";
import { useEditor } from "../editor/Editor";
import { FormSite } from "../editor/FormSite";
import { incluirNoticiasImportadas } from "../shared/publicacao";

export const COR_VAGA = {
  livre: { borda: "outline-marca", fundo: "bg-marca", texto: "Vaga livre" },
  negociando: { borda: "outline-aviso", fundo: "bg-aviso", texto: "Em negociação" },
  ocupado: { borda: "outline-alerta", fundo: "bg-alerta", texto: "Vaga ocupada" },
} as const;

export function TelaSite() {
  const { usuario, ehAdmin } = useSessao();
  const modal = useModal();
  const local = useLocation();
  const naInicial = /^\/site\/?$/.test(local.pathname);
  const [config, setConfig] = useState<ConfigSite | null>(null);
  const [salvo, setSalvo] = useState<Bloco[] | null>(null);
  const [rascunho, setRascunho] = useState<Bloco[]>([]);
  const [historico, setHistorico] = useState<Bloco[][]>([]);
  const [editando, setEditando] = useState(false);
  const [publicando, setPublicando] = useState(false);

  useEffect(() => {
    esquecerMaterias();
    void Promise.all([carregarConfig(), carregarPagina()]).then(([c, p]: [ConfigSite, Pagina]) => {
      setConfig(c);
      setSalvo(p.blocos);
      setRascunho(p.blocos);
    });
  }, []);

  const alterar = useCallback((fn: (b: Bloco[]) => Bloco[]) => {
    setRascunho((atual) => {
      const novo = fn(atual);
      if (novo !== atual) setHistorico((h) => [...h.slice(-40), atual]);
      return novo;
    });
  }, []);
  const mudou = salvo !== rascunho;

  const publicar = async () => {
    setPublicando(true);
    try {
      await banco.salvar("paginas", "inicio", { blocos: rascunho, atualizadoEm: new Date().toISOString(), atualizadoPor: usuario?.nome ?? "" }, false);
      setSalvo(rascunho);
      setHistorico([]);
      registrarEvento(usuario, "Publicou a página inicial", `${rascunho.length} blocos`);
      modal.aviso("sucesso", "Página publicada", "As mudanças já estão no ar no site público.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível publicar", mensagemAmigavel(e));
    }
    setPublicando(false);
  };

  const publicarNoticiasImportadas = async () => {
    setPublicando(true);
    try {
      const quantidade = await banco.contar("materias");
      if (!quantidade) {
        modal.aviso("info", "Nenhuma matéria importada", "Importe o backup de matérias antes de publicar o quadro no site.");
        return;
      }
      const paginaSalva = await carregarPagina();
      const atualizada = incluirNoticiasImportadas(paginaSalva);
      if (atualizada.blocos === paginaSalva.blocos) {
        modal.aviso("info", "As notícias já estão no site", "O quadro já está adicionado. Você pode movê-lo ou ajustar a editoria no editor.");
        return;
      }
      await banco.salvar("paginas", "inicio", { ...atualizada, atualizadoEm: new Date().toISOString(), atualizadoPor: usuario?.nome ?? "" }, false);
      setSalvo(atualizada.blocos);
      setRascunho(atualizada.blocos);
      setHistorico([]);
      esquecerMaterias();
      registrarEvento(usuario, "Publicou matérias importadas", `${quantidade} matérias disponíveis no site`);
      modal.aviso("sucesso", "Matérias publicadas", "O quadro de últimas notícias está na página inicial. Os blocos existentes foram preservados.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível publicar", mensagemAmigavel(e));
    } finally {
      setPublicando(false);
    }
  };
  const desfazer = () => {
    const anterior = historico[historico.length - 1];
    if (!anterior) return;
    setRascunho(anterior);
    setHistorico((h) => h.slice(0, -1));
  };
  const descartar = async () => {
    if (mudou && !(await modal.confirmar("Descartar alterações?", "Tudo o que você mudou desde a última publicação será perdido.", "Descartar", true))) return;
    setRascunho(salvo ?? []);
    setHistorico([]);
    setEditando(false);
  };

  const cfg = config;
  const { opcoes: opcoesEdicao, ed } = useEditor(rascunho, alterar, cfg ?? ({ categorias: [] } as unknown as ConfigSite));
  const opcoesParceiro = useOpcoesParceiro();

  if (!cfg || !salvo) {
    return (
      <div className="flex justify-center py-32 text-marca" role="status" aria-label="Carregando">
        <LoaderCircle className="size-8 animate-spin" />
      </div>
    );
  }

  const modoEdicao = editando && ehAdmin && naInicial;
  const opcoes: OpcoesRender | undefined = modoEdicao ? opcoesEdicao : ehAdmin ? undefined : opcoesParceiro;
  const editarParte = (parte: "cabecalho" | "rodape") =>
    modal.abrir({ titulo: parte === "cabecalho" ? "Editar topo e menu" : "Editar rodapé", conteudo: <FormSite parte={parte} config={cfg} aoSalvar={setConfig} noModal /> });

  return (
    <ProvedorSite value={{ config: cfg, base: "/site", aoEditarParte: modoEdicao ? editarParte : undefined }}>
      <div className={cx("border-b px-4 py-2 text-center text-sm font-semibold", modoEdicao ? "border-marca/30 bg-marca-clara text-marca-forte" : "border-linha bg-cartao text-suave")}>
        {modoEdicao
          ? "Modo de edição: passe o mouse em um bloco para editar, arrastar pelo ícone de pontinhos ou adicionar um campo com o +"
          : ehAdmin
            ? "Você está vendo o site como os leitores veem. Toque no lápis para editar."
            : "Você está vendo o site como os leitores veem. Os espaços com borda colorida podem receber a sua marca."}
      </div>
      <div onMouseLeave={() => ed.setSobre(null)}>
        <EstruturaSite>
          <Routes>
            <Route index element={<PaginaInicial pagina={{ blocos: rascunho }} opcoes={opcoes} />} />
            <Route path="noticia/:slug" element={<PaginaMateria />} />
            <Route path="categoria/:slug" element={<PaginaCategoria />} />
            <Route path="*" element={<PaginaNaoEncontrada />} />
          </Routes>
        </EstruturaSite>
      </div>

      {ehAdmin && naInicial && (
        <>
          <div className="fixed bottom-6 left-4 z-[45] lg:left-[17rem]">
            <Bolinha grande rotulo={modoEdicao ? "Concluir edição" : "Editar o site"} aoClicar={() => (modoEdicao ? (mudou ? void descartarOuManter() : setEditando(false)) : setEditando(true))}>
              {modoEdicao ? <Check className="size-6" /> : <Pencil className="size-6" />}
            </Bolinha>
          </div>
          <AnimatePresence>
            {modoEdicao && (
              <div className="fixed bottom-6 right-6 z-[45] flex flex-col items-end gap-3">
                <Bolinha key="add" ordem={0} rotulo="Adicionar campo no fim" aoClicar={() => ed.adicionar(null, "dentro")}><Plus className="size-5" /></Bolinha>
                <Bolinha key="auto" ordem={1} rotulo="Anexar matérias automaticamente" desligado={publicando} aoClicar={() => void publicarNoticiasImportadas()}>
                  {publicando ? <LoaderCircle className="size-5 animate-spin" /> : <Upload className="size-5" />}
                </Bolinha>
                <Bolinha key="undo" ordem={2} rotulo="Desfazer" desligado={historico.length === 0} aoClicar={desfazer}><Undo2 className="size-5" /></Bolinha>
                <Bolinha key="save" ordem={3} rotulo="Publicar alterações" destaque={mudou} desligado={!mudou || publicando} aoClicar={() => void publicar()}>
                  {publicando ? <LoaderCircle className="size-5 animate-spin" /> : <Save className="size-5" />}
                </Bolinha>
                <Bolinha key="x" ordem={4} rotulo="Descartar alterações" desligado={!mudou} aoClicar={() => void descartar()}><X className="size-5" /></Bolinha>
              </div>
            )}
          </AnimatePresence>
        </>
      )}
    </ProvedorSite>
  );

  async function descartarOuManter() {
    const publicarAgora = await modal.confirmar("Publicar antes de sair?", "Você tem alterações que ainda não foram publicadas no site.", "Publicar agora");
    if (publicarAgora) await publicar();
    setEditando(false);
  }
}

function Bolinha(p: { rotulo: string; aoClicar: () => void; children: ReactNode; grande?: boolean; destaque?: boolean; desligado?: boolean; ordem?: number }) {
  return (
    <motion.div className="flex items-center gap-2" initial={{ opacity: 0, y: 12, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.8 }} transition={{ delay: (p.ordem ?? 0) * 0.04, type: "spring", stiffness: 420, damping: 28 }}>
      <span className="pointer-events-none rounded-full bg-tinta px-3 py-1 text-xs font-bold text-white shadow-cartao">{p.rotulo}</span>
      <button
        type="button"
        aria-label={p.rotulo}
        disabled={p.desligado}
        onClick={p.aoClicar}
        className={cx(
          "flex items-center justify-center rounded-full shadow-flutuante transition hover:scale-105 disabled:opacity-40 disabled:hover:scale-100",
          p.grande ? "size-14 bg-marca text-white" : p.destaque ? "size-11 bg-marca text-white" : "size-11 bg-cartao text-tinta",
        )}
      >
        {p.children}
      </button>
    </motion.div>
  );
}

/* ---------------- Visão do parceiro: espaços que podem receber a marca dele ---------------- */

function useOpcoesParceiro(): OpcoesRender {
  const { usuario } = useSessao();
  const modal = useModal();
  return useMemo(
    () => ({
      envolver: (bloco, conteudo) => {
        const a = bloco.anuncio;
        if (!a?.vendavel) return conteudo;
        const cor = COR_VAGA[a.status] ?? COR_VAGA.livre;
        return (
          <div className={cx("relative min-h-20 rounded-2xl outline-[3px] outline-offset-[6px]", cor.borda)}>
            <div className="pointer-events-none">{conteudo}</div>
            <button
              type="button"
              onClick={() => modal.abrir({ titulo: a.nome || "Espaço de publicidade", largura: "pequena", conteudo: <PedirVaga bloco={bloco} /> })}
              aria-label={`${cor.texto}: ${a.nome}. Ver detalhes`}
              className="absolute inset-0 flex items-start justify-end rounded-2xl p-2 transition hover:bg-tinta/5"
            >
              <span className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white shadow-cartao", cor.fundo)}>
                <Megaphone className="size-3.5" /> {cor.texto} · {a.nome}
              </span>
            </button>
          </div>
        );
      },
    }),
    [modal, usuario?.id],
  );
}

function PedirVaga({ bloco }: { bloco: Bloco }) {
  const { usuario } = useSessao();
  const modal = useModal();
  const a = bloco.anuncio!;
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [contato, setContato] = useState<ConfigPagamento>(PAGAMENTO_PADRAO);
  const cor = COR_VAGA[a.status] ?? COR_VAGA.livre;

  useEffect(() => {
    void banco.obter<ConfigPagamento>("config", "pagamento").then((c) => c && setContato({ ...PAGAMENTO_PADRAO, ...c })).catch(() => {});
  }, []);

  const whats = contato.contatoTelefone
    ? linkWhatsApp(contato.contatoTelefone, `Olá, ${contato.contatoNome || "tudo bem"}! Sou ${usuario?.nome} e tenho interesse no espaço “${a.nome}” do Atualiza MS.`)
    : "";

  const pedir = async () => {
    setOcupado(true);
    try {
      await banco.adicionar("interesses", {
        blocoId: bloco.id, vagaNome: a.nome, parceiroUid: usuario!.id, parceiroNome: usuario!.nome, parceiroTelefone: usuario!.telefone,
        mensagem: mensagem.trim().slice(0, 500), status: "pendente", valor: "", resposta: "", criadoEm: new Date().toISOString(),
      });
      registrarEvento(usuario, "Pediu uma vaga de publicidade", a.nome);
      modal.abrir({
        titulo: "Pedido enviado",
        largura: "pequena",
        conteudo: (
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-marca-clara text-marca"><Check className="size-7" /></span>
            <p className="text-[15px] leading-relaxed text-suave">O responsável pelo site já pode ver o seu interesse em “{a.nome}”. Você acompanha a resposta em “Meus pedidos”.</p>
            {whats && <a className="botao botao-marca w-full" href={whats} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /> Negociar pelo WhatsApp</a>}
            <button className="botao botao-claro w-full" onClick={modal.fechar}>Fechar</button>
          </div>
        ),
      });
    } catch (e) {
      modal.aviso("erro", "Pedido não enviado", mensagemAmigavel(e));
    }
    setOcupado(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-fundo px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs text-suave">Valor</p>
          <p className="truncate font-titulo text-lg font-extrabold">{a.preco || "A combinar"}</p>
        </div>
        <span className={cx("shrink-0 rounded-full px-3 py-1 text-xs font-bold text-white", cor.fundo)}>{cor.texto}</span>
      </div>
      {a.status === "ocupado" ? (
        <p className="text-sm text-suave">Este espaço já está com outro anunciante. Você pode demonstrar interesse para quando ele ficar livre.</p>
      ) : (
        <p className="text-sm text-suave">Gostou deste espaço? Envie o seu interesse e combine os detalhes com o responsável pelo site.</p>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Recado (opcional)</span>
        <textarea className="campo min-h-24" maxLength={500} value={mensagem} onChange={(e) => setMensagem(e.target.value)} placeholder="Ex.: quero anunciar durante o mês de janeiro." />
      </label>
      <button className="botao botao-marca" disabled={ocupado} onClick={() => void pedir()}>
        {ocupado && <LoaderCircle className="size-4 animate-spin" />} Quero este espaço
      </button>
      {whats && <a className="botao botao-claro" href={whats} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /> Falar pelo WhatsApp</a>}
    </div>
  );
}
