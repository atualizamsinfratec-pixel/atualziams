import { useEffect, useRef, useState } from "react";
import { Activity, FileUp, LoaderCircle, RefreshCw, Upload } from "lucide-react";
import { banco, limparDemo } from "../shared/dados";
import { MODO_DEMO } from "../shared/firebase";
import type { Evento } from "../shared/types";
import { converterMateria, converterMidia } from "../shared/importacao";
import { carregarPagina, esquecerMaterias } from "../shared/conteudo";
import { incluirNoticiasImportadas } from "../shared/publicacao";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { tempoRelativo } from "../shared/util";
import { useSessao } from "../sessao";
import { registrarEvento } from "../registro";
import { Cartao } from "../componentes/Campos";
import { Pagina } from "../Casca";

const COLECOES: [string, string][] = [["materias", "Matérias"], ["midias", "Imagens"], ["usuarios", "Usuários"], ["interesses", "Pedidos de vaga"], ["notificacoes", "Notificações"], ["eventos", "Registros"]];
const TAMANHO_LOTE = 100;
const LIMITE_DEMO = 300;

export function TelaSistema() {
  const { usuario } = useSessao();
  const modal = useModal();
  const [totais, setTotais] = useState<Record<string, number | null>>({});
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [progresso, setProgresso] = useState<{ feito: number; total: number } | null>(null);
  const [publicando, setPublicando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);

  const contar = () => COLECOES.forEach(([c]) => void banco.contar(c).then((n) => setTotais((t) => ({ ...t, [c]: n }))).catch(() => setTotais((t) => ({ ...t, [c]: null }))));

  const publicarMaterias = async () => {
    setPublicando(true);
    try {
      const quantidade = await banco.contar("materias");
      if (!quantidade) {
        modal.aviso("info", "Nenhuma matéria importada", "Importe o backup de matérias antes de publicar o quadro no site.");
        return;
      }
      const pagina = await carregarPagina();
      const atualizada = incluirNoticiasImportadas(pagina);
      if (atualizada.blocos === pagina.blocos) {
        modal.aviso("info", "Matérias já publicadas", "O quadro de últimas notícias já foi adicionado à página inicial.");
        return;
      }
      await banco.salvar("paginas", "inicio", { ...atualizada, atualizadoEm: new Date().toISOString(), atualizadoPor: usuario?.nome ?? "" }, false);
      esquecerMaterias();
      registrarEvento(usuario, "Publicou matérias importadas", `${quantidade} matérias disponíveis no site`);
      modal.aviso("sucesso", "Matérias publicadas", "O quadro com as 12 matérias mais recentes foi colocado logo abaixo da manchete. Os quadros existentes foram preservados.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível publicar", mensagemAmigavel(e));
    } finally {
      setPublicando(false);
    }
  };
  useEffect(() => {
    contar();
    return banco.observar<Evento>("eventos", { ordem: ["criadoEm", "desc"], limite: 40 }, setEventos);
  }, []);

  const importar = async (f?: File | null) => {
    if (!f) return;
    let dados: Record<string, any>;
    try {
      dados = JSON.parse(await f.text());
    } catch {
      return modal.aviso("erro", "Arquivo não reconhecido", "Escolha um dos arquivos .json do backup do site antigo.");
    }
    const ehMaterias = Array.isArray(dados.materias);
    const bruto: Record<string, any>[] = ehMaterias ? dados.materias : dados.midias_fora_das_materias;
    if (!Array.isArray(bruto)) return modal.aviso("erro", "Arquivo não reconhecido", "Este arquivo não parece ser o backup das matérias nem o das imagens.");
    let itens = bruto.map((x) => (ehMaterias ? converterMateria(x) : converterMidia(x))) as { id: string }[];
    if (MODO_DEMO && itens.length > LIMITE_DEMO) itens = itens.slice(0, LIMITE_DEMO);
    const colecao = ehMaterias ? "materias" : "midias";
    setProgresso({ feito: 0, total: itens.length });
    try {
      for (let i = 0; i < itens.length; i += TAMANHO_LOTE) {
        await banco.salvarLote(colecao, itens.slice(i, i + TAMANHO_LOTE));
        setProgresso({ feito: Math.min(i + TAMANHO_LOTE, itens.length), total: itens.length });
      }
      esquecerMaterias();
      registrarEvento(usuario, "Importou o backup", `${itens.length} ${ehMaterias ? "matérias" : "imagens"}`);
      modal.aviso("sucesso", "Importação concluída", `${itens.length.toLocaleString("pt-BR")} ${ehMaterias ? "matérias" : "imagens"} foram guardadas.${MODO_DEMO ? " No modo demonstração entram só as mais recentes." : ""}`);
    } catch (e) {
      modal.aviso("erro", "Importação interrompida", mensagemAmigavel(e, "A importação parou no meio. Você pode enviar o mesmo arquivo de novo: nada é duplicado."));
    }
    setProgresso(null);
    contar();
  };

  return (
    <Pagina titulo="Sistema" texto="Área do administrador geral: dados guardados, registros de uso e importação do site antigo." acoes={<button className="botao botao-claro" onClick={contar}><RefreshCw className="size-4" /> Atualizar</button>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {COLECOES.map(([c, rotulo]) => (
          <Cartao key={c} className="!p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-suave">{rotulo}</p>
            <p className="mt-1 font-titulo text-2xl font-extrabold">{totais[c] === undefined ? "…" : totais[c] === null ? "—" : totais[c]!.toLocaleString("pt-BR")}</p>
          </Cartao>
        ))}
      </div>

      <Cartao>
        <h2 className="text-lg font-bold">Importar o backup do site antigo</h2>
        <p className="mb-4 mt-1 text-sm text-suave">
          Envie um arquivo por vez: <strong>atualizams_materias_completas.json</strong> (matérias) e <strong>atualizams_imagens_site_fora_materias.json</strong> (banners e imagens avulsas). Enviar de novo não duplica nada.
        </p>
        {progresso ? (
          <div role="status" aria-label="Importando">
            <div className="h-2.5 overflow-hidden rounded-full bg-linha">
              <div className="h-full rounded-full bg-marca transition-all duration-300" style={{ width: `${(progresso.feito / Math.max(1, progresso.total)) * 100}%` }} />
            </div>
            <p className="mt-2 flex items-center gap-2 text-sm text-suave"><LoaderCircle className="size-4 animate-spin" /> {progresso.feito.toLocaleString("pt-BR")} de {progresso.total.toLocaleString("pt-BR")}. Não feche esta página.</p>
          </div>
        ) : (
          <button className="botao botao-marca" onClick={() => arquivo.current?.click()}><FileUp className="size-4" /> Escolher arquivo do backup</button>
        )}
        <input ref={arquivo} type="file" accept=".json,application/json" hidden aria-label="Arquivo do backup" onChange={(e) => (void importar(e.target.files?.[0]), (e.target.value = ""))} />
      </Cartao>

      <Cartao>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><Activity className="size-5 text-marca" /> Últimos registros</h2>
        {eventos.length === 0 ? (
          <p className="py-4 text-center text-sm text-suave">Nada registrado ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linha">
            {eventos.map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <span className="min-w-0"><strong>{e.nome}</strong> · {e.acao}{e.detalhe && <span className="block truncate text-xs text-suave">{e.detalhe}</span>}</span>
                {e.acao === "Importou o backup" && e.detalhe.toLowerCase().includes("matéria") && (
                  <button type="button" className="botao botao-claro min-h-9 text-xs" title="Publica um quadro de notícias na página inicial usando as matérias importadas." aria-label="Publicar matérias importadas no site" disabled={publicando} onClick={() => void publicarMaterias()}>
                    {publicando ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} <span>Publicar notícias</span>
                  </button>
                )}
                <span className="shrink-0 text-xs text-suave">{tempoRelativo(e.criadoEm)}</span>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      {MODO_DEMO && (
        <Cartao>
          <h2 className="text-lg font-bold">Modo demonstração</h2>
          <p className="mb-4 mt-1 text-sm text-suave">Os dados estão só neste navegador. Você pode apagar tudo e recomeçar do zero.</p>
          <button className="botao botao-alerta" onClick={() => void modal.confirmar("Apagar os dados de demonstração?", "Contas, páginas e notícias de teste deste navegador serão apagadas.", "Apagar tudo", true).then((sim) => sim && (limparDemo(), localStorage.clear(), window.location.reload()))}>Apagar dados de demonstração</button>
        </Cartao>
      )}
    </Pagina>
  );
}
