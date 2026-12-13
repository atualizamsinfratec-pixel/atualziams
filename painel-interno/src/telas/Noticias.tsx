import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { Bold, Heading2, Italic, Link2, List, ListPlus, LoaderCircle, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { banco, type Filtro } from "../shared/dados";
import type { ConfigSite, Materia } from "../shared/types";
import { CONFIG_PADRAO, carregarConfig, carregarPagina, esquecerMaterias } from "../shared/conteudo";
import { incluirNoticiasImportadas } from "../shared/publicacao";
import { hojeISO } from "../shared/arvore";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { cx, emDestaque, formatarData, gerarSlug } from "../shared/util";
import { useSessao } from "../sessao";
import { registrarEvento } from "../registro";
import { Alternador, Campo, CampoImagem, Cartao, LinhaAlternador, Selo } from "../componentes/Campos";
import { Pagina } from "../Casca";

const LOTE = 30;

export function TelaNoticias() {
  const { usuario } = useSessao();
  const modal = useModal();
  const [config, setConfig] = useState<ConfigSite>(CONFIG_PADRAO);
  const [itens, setItens] = useState<Materia[] | null>(null);
  const [categoria, setCategoria] = useState("");
  const [busca, setBusca] = useState("");
  const [temMais, setTemMais] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [publicandoImportadas, setPublicandoImportadas] = useState(false);
  const hoje = hojeISO();

  const anexarImportadas = async () => {
    setPublicandoImportadas(true);
    try {
      const quantidade = await banco.contar("materias");
      if (!quantidade) {
        modal.aviso("info", "Nenhuma matéria disponível", "Importe um backup ou publique notícias antes de anexá-las ao site.");
        return;
      }
      const pagina = await carregarPagina();
      const atualizada = incluirNoticiasImportadas(pagina);
      if (atualizada === pagina) {
        modal.aviso("info", "As notícias já estão no site", "O quadro de últimas notícias já está na página inicial.");
        return;
      }
      await banco.salvar("paginas", "inicio", { ...atualizada, atualizadoEm: new Date().toISOString(), atualizadoPor: usuario?.nome ?? "" }, false);
      esquecerMaterias();
      registrarEvento(usuario, "Anexou notícias ao site", `${quantidade} matérias disponíveis`);
      modal.aviso("sucesso", "Notícias adicionadas", "O quadro de últimas notícias foi colocado logo abaixo da manchete, sem alterar os outros blocos.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível anexar as notícias", mensagemAmigavel(e));
    } finally {
      setPublicandoImportadas(false);
    }
  };

  const carregar = async (antesDe?: string) => {
    const onde: Filtro[] = [];
    if (categoria) onde.push(["categorias", "array-contains", categoria]);
    if (antesDe) onde.push(["data", "<", antesDe]);
    return banco.listar<Materia>("materias", { onde, ordem: ["data", "desc"], limite: LOTE });
  };
  useEffect(() => {
    void carregarConfig().then(setConfig);
  }, []);
  useEffect(() => {
    setItens(null);
    carregar()
      .then((r) => (setItens(r), setTemMais(r.length === LOTE)))
      .catch(() => setItens([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoria]);

  const mais = async () => {
    if (!itens?.length) return;
    setBuscando(true);
    const r = await carregar(itens[itens.length - 1]!.data).catch(() => []);
    setItens([...itens, ...r]);
    setTemMais(r.length === LOTE);
    setBuscando(false);
  };

  const gravar = async (m: Materia, mudanca: Partial<Materia>, evento: string) => {
    try {
      await banco.salvar("materias", m.id, mudanca);
      esquecerMaterias();
      setItens((lista) => lista?.map((x) => (x.id === m.id ? { ...x, ...mudanca } : x)) ?? null);
      registrarEvento(usuario, evento, m.titulo);
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
    }
  };
  const apagar = async (m: Materia) => {
    if (!(await modal.confirmar("Apagar esta notícia?", `“${m.titulo}” será apagada de vez. Se quiser só tirar do ar, use o botão de ativar e desativar.`, "Apagar", true))) return;
    try {
      await banco.apagar("materias", m.id);
      esquecerMaterias();
      setItens((lista) => lista?.filter((x) => x.id !== m.id) ?? null);
      registrarEvento(usuario, "Apagou uma notícia", m.titulo);
    } catch (e) {
      modal.aviso("erro", "Não foi possível apagar", mensagemAmigavel(e));
    }
  };
  const abrirForm = (m?: Materia) =>
    modal.abrir({
      titulo: m ? "Editar notícia" : "Nova notícia",
      largura: "grande",
      conteudo: (
        <FormMateria
          materia={m}
          config={config}
          aoSalvar={(salva, nova) => {
            setItens((lista) => (nova ? [salva, ...(lista ?? [])] : lista?.map((x) => (x.id === salva.id ? salva : x)) ?? null));
            registrarEvento(usuario, nova ? "Publicou uma notícia" : "Editou uma notícia", salva.titulo);
          }}
        />
      ),
    });

  const visiveis = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return t ? (itens ?? []).filter((m) => m.titulo.toLowerCase().includes(t)) : itens ?? [];
  }, [itens, busca]);

  return (
    <Pagina titulo="Notícias" texto="Publique, destaque ou tire do ar. A estrela coloca a notícia na manchete do site." acoes={<>
      <button type="button" className="botao botao-claro" title="Adiciona automaticamente as matérias disponíveis à página inicial." onClick={() => void anexarImportadas()} disabled={publicandoImportadas}>
        {publicandoImportadas ? <LoaderCircle className="size-4 animate-spin" /> : <ListPlus className="size-4" />} Anexar matérias
      </button>
      <button type="button" className="botao botao-marca" onClick={() => abrirForm()}><Plus className="size-4" /> Nova notícia</button>
    </>}>
      <Cartao className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <input className="campo" placeholder="Filtrar pelo título (nas notícias carregadas)" aria-label="Filtrar pelo título" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select className="campo" aria-label="Editoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas as editorias</option>
            {config.categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
          </select>
        </div>
        {!itens ? (
          <div className="flex justify-center py-12 text-marca"><LoaderCircle className="size-6 animate-spin" /></div>
        ) : visiveis.length === 0 ? (
          <p className="py-10 text-center text-sm text-suave">Nenhuma notícia encontrada. Crie a primeira ou importe o backup em Sistema.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linha">
            {visiveis.map((m) => {
              const estrela = emDestaque(m, hoje);
              return (
                <li key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                  {m.imagem ? <img src={m.imagem} alt="" loading="lazy" className="size-14 rounded-xl object-cover" /> : <span className="size-14 rounded-xl bg-linha" />}
                  <div className="min-w-0">
                    <p className={cx("truncate text-sm font-bold", !m.ativo && "text-suave line-through")}>{m.titulo}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-suave">
                      {formatarData(m.data)}
                      {!m.ativo && <Selo cor="cinza">Fora do ar</Selo>}
                      {estrela && <Selo cor="amarelo">Destaque{m.destaqueAte ? ` até ${formatarData(m.destaqueAte + "T12:00:00")}` : ""}</Selo>}
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                    <Alternador rotulo={`No ar: ${m.titulo}`} ligado={m.ativo} aoMudar={(ativo) => void gravar(m, { ativo }, ativo ? "Colocou uma notícia no ar" : "Tirou uma notícia do ar")} />
                    <button aria-label={`${estrela ? "Tirar destaque" : "Destacar"}: ${m.titulo}`} aria-pressed={estrela} onClick={() => void gravar(m, { destaque: !estrela, destaqueAte: "" }, estrela ? "Tirou o destaque de uma notícia" : "Destacou uma notícia")} className={cx("ml-2 flex size-9 items-center justify-center rounded-full transition hover:bg-fundo", estrela ? "text-aviso" : "text-suave")}>
                      <Star className="size-[18px]" fill={estrela ? "currentColor" : "none"} />
                    </button>
                    <button aria-label={`Editar: ${m.titulo}`} onClick={() => abrirForm(m)} className="flex size-9 items-center justify-center rounded-full transition hover:bg-fundo"><Pencil className="size-[18px]" /></button>
                    <button aria-label={`Apagar: ${m.titulo}`} onClick={() => void apagar(m)} className="flex size-9 items-center justify-center rounded-full text-alerta transition hover:bg-alerta-clara"><Trash2 className="size-[18px]" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {temMais && !busca && (
          <button className="botao botao-claro self-center" disabled={buscando} onClick={() => void mais()}>{buscando && <LoaderCircle className="size-4 animate-spin" />} Carregar mais antigas</button>
        )}
      </Cartao>
    </Pagina>
  );
}

function EditorTexto({ inicial, aoMudar }: { inicial: string; aoMudar: (html: string) => void }) {
  const area = useRef<HTMLDivElement>(null);
  const modal = useModal();
  useEffect(() => {
    if (area.current) area.current.innerHTML = DOMPurify.sanitize(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const aplicar = (comando: string, valor?: string) => {
    area.current?.focus();
    document.execCommand(comando, false, valor);
    aoMudar(area.current?.innerHTML ?? "");
  };
  const link = () => {
    const selecao = window.getSelection();
    const trecho = selecao && selecao.rangeCount ? selecao.getRangeAt(0).cloneRange() : null;
    modal.abrir({
      titulo: "Inserir link",
      largura: "pequena",
      conteudo: (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const url = String(new FormData(e.currentTarget).get("url") ?? "").trim();
            modal.voltar();
            if (!url || !trecho) return;
            selecao?.removeAllRanges();
            selecao?.addRange(trecho);
            aplicar("createLink", url);
          }}
        >
          <Campo rotulo="Endereço do link" dica="Selecione o trecho do texto antes de abrir esta janela."><input name="url" className="campo" type="url" required placeholder="https://" autoFocus /></Campo>
          <button className="botao botao-marca self-end">Inserir</button>
        </form>
      ),
    });
  };
  const Botao = ({ nome, aoClicar, children }: { nome: string; aoClicar: () => void; children: React.ReactNode }) => (
    <button type="button" aria-label={nome} title={nome} onMouseDown={(e) => e.preventDefault()} onClick={aoClicar} className="flex size-8 items-center justify-center rounded-lg transition hover:bg-cartao">{children}</button>
  );
  return (
    <div className="overflow-hidden rounded-xl border border-linha focus-within:border-marca">
      <div className="flex gap-1 border-b border-linha bg-fundo p-1.5">
        <Botao nome="Negrito" aoClicar={() => aplicar("bold")}><Bold className="size-4" /></Botao>
        <Botao nome="Itálico" aoClicar={() => aplicar("italic")}><Italic className="size-4" /></Botao>
        <Botao nome="Subtítulo" aoClicar={() => aplicar("formatBlock", "h2")}><Heading2 className="size-4" /></Botao>
        <Botao nome="Lista" aoClicar={() => aplicar("insertUnorderedList")}><List className="size-4" /></Botao>
        <Botao nome="Link" aoClicar={link}><Link2 className="size-4" /></Botao>
      </div>
      <div ref={area} contentEditable role="textbox" aria-multiline="true" aria-label="Texto da notícia" suppressContentEditableWarning onInput={() => aoMudar(area.current?.innerHTML ?? "")} className="materia-corpo max-h-[45vh] min-h-48 overflow-y-auto px-4 py-3 text-base outline-none" />
    </div>
  );
}

function paraEntradaLocal(iso: string) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function FormMateria({ materia, config, aoSalvar }: { materia?: Materia; config: ConfigSite; aoSalvar: (m: Materia, nova: boolean) => void }) {
  const modal = useModal();
  const [m, setM] = useState<Materia>(
    materia ?? { id: "", titulo: "", slug: "", resumo: "", conteudoHtml: "", categorias: [], imagem: "", data: new Date().toISOString(), ativo: true, destaque: false, destaqueAte: "", origem: "painel" },
  );
  const [ocupado, setOcupado] = useState(false);
  const alternarCategoria = (slug: string) => setM((x) => ({ ...x, categorias: x.categorias.includes(slug) ? x.categorias.filter((c) => c !== slug) : [...x.categorias, slug] }));

  const salvar = async () => {
    if (m.categorias.length === 0) return modal.aviso("info", "Escolha uma editoria", "Marque pelo menos uma editoria para a notícia aparecer nos quadros certos.");
    setOcupado(true);
    const nova = !materia;
    const id = materia?.id ?? "n-" + Date.now().toString(36);
    const pronta: Materia = { ...m, id, titulo: m.titulo.trim(), slug: materia?.slug || `${gerarSlug(m.titulo)}-${id.slice(-5)}`, conteudoHtml: DOMPurify.sanitize(m.conteudoHtml), destaqueAte: m.destaque ? m.destaqueAte ?? "" : "" };
    try {
      await banco.salvar("materias", id, pronta);
      esquecerMaterias();
      aoSalvar(pronta, nova);
      modal.fechar();
      modal.aviso("sucesso", nova ? "Notícia publicada" : "Notícia atualizada", nova ? "Ela já aparece nos quadros da editoria escolhida. Para colocá-la na manchete, marque como destaque." : "As mudanças já estão no site.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
    }
    setOcupado(false);
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), void salvar())}>
      <Campo rotulo="Título"><input className="campo" required minLength={5} maxLength={200} value={m.titulo} onChange={(e) => setM({ ...m, titulo: e.target.value })} /></Campo>
      <Campo rotulo="Resumo" dica="Uma ou duas frases que aparecem abaixo do título."><textarea className="campo min-h-20" maxLength={400} value={m.resumo} onChange={(e) => setM({ ...m, resumo: e.target.value })} /></Campo>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Editorias</span>
        <div className="flex flex-wrap gap-1.5">
          {config.categorias.map((c) => {
            const marcada = m.categorias.includes(c.slug);
            return (
              <button key={c.slug} type="button" role="checkbox" aria-checked={marcada} onClick={() => alternarCategoria(c.slug)} className={cx("rounded-full border px-3 py-1 text-sm font-semibold transition", marcada ? "border-marca bg-marca text-white" : "border-linha hover:border-marca/50")}>
                {c.nome}
              </button>
            );
          })}
        </div>
      </div>
      <CampoImagem rotulo="Imagem principal" valor={m.imagem} aoMudar={(imagem) => setM((x) => ({ ...x, imagem }))} />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Texto da notícia</span>
        <EditorTexto inicial={m.conteudoHtml} aoMudar={(conteudoHtml) => setM((x) => ({ ...x, conteudoHtml }))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Data e hora de publicação"><input className="campo" type="datetime-local" required value={paraEntradaLocal(m.data)} onChange={(e) => e.target.value && setM({ ...m, data: new Date(e.target.value).toISOString() })} /></Campo>
        {m.destaque && <Campo rotulo="Destaque até (opcional)"><input className="campo" type="date" value={m.destaqueAte ?? ""} onChange={(e) => setM({ ...m, destaqueAte: e.target.value })} /></Campo>}
      </div>
      <LinhaAlternador rotulo="No ar" dica="Desligado, a notícia fica guardada mas não aparece no site." ligado={m.ativo} aoMudar={(ativo) => setM({ ...m, ativo })} />
      <LinhaAlternador rotulo="Destaque na manchete" dica="Coloca esta notícia no topo da página inicial." ligado={m.destaque} aoMudar={(destaque) => setM({ ...m, destaque })} />
      <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 border-t border-linha bg-cartao px-5 py-4">
        <button type="button" className="botao botao-claro" onClick={modal.fechar}>Cancelar</button>
        <button className="botao botao-marca" disabled={ocupado}>{ocupado && <LoaderCircle className="size-4 animate-spin" />} {materia ? "Salvar" : "Publicar"}</button>
      </div>
    </form>
  );
}
