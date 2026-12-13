import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, PanelBottom, PanelTop, Plus, Tag, Trash2 } from "lucide-react";
import { banco } from "../shared/dados";
import type { ConfigPagamento, ConfigSite } from "../shared/types";
import { PAGAMENTO_PADRAO, carregarConfig } from "../shared/conteudo";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { soDigitos } from "../shared/util";
import { useSessao } from "../sessao";
import { registrarEvento } from "../registro";
import { FormSite } from "../editor/FormSite";
import { Campo, Cartao } from "../componentes/Campos";
import { Pagina } from "../Casca";

export function TelaConfiguracoes() {
  const { usuario, ehAdmin, ehDev } = useSessao();
  const modal = useModal();
  const [nome, setNome] = useState(usuario?.nome ?? "");
  const [telefone, setTelefone] = useState(usuario?.telefone ?? "");
  const [config, setConfig] = useState<ConfigSite | null>(null);
  const [pag, setPag] = useState<ConfigPagamento | null>(null);
  const [ocupado, setOcupado] = useState("");

  useEffect(() => {
    if (!ehAdmin) return;
    void carregarConfig().then(setConfig);
    banco.obter<ConfigPagamento>("config", "pagamento").then((p) => setPag({ ...PAGAMENTO_PADRAO, contatoNome: usuario?.nome ?? "", contatoTelefone: usuario?.telefone ?? "", ...(p ?? {}) })).catch(() => setPag(PAGAMENTO_PADRAO));
  }, [ehAdmin]);

  const salvar = async (qual: string, acao: () => Promise<void>, ok: string) => {
    setOcupado(qual);
    try {
      await acao();
      modal.aviso("sucesso", "Alterações salvas", ok);
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
    }
    setOcupado("");
  };
  const salvarPerfil = (e: FormEvent) => {
    e.preventDefault();
    if (soDigitos(telefone).length < 10) return modal.aviso("info", "Confira o telefone", "Informe o número com DDD, por exemplo (67) 99999-0000.");
    void salvar("perfil", async () => {
      await banco.salvar("usuarios", usuario!.id, { nome: nome.trim(), telefone: telefone.trim() });
      if (ehDev) await banco.salvar("contatos", "dev", { nome: nome.trim(), telefone: telefone.trim() });
    }, "Seu nome e telefone foram atualizados.");
  };
  const salvarPagamento = (e: FormEvent) => {
    e.preventDefault();
    if (!pag) return;
    void salvar("pagamento", async () => {
      const limpo = { ...pag, links: pag.links.filter((l) => l.url.trim()) };
      await banco.salvar("config", "pagamento", limpo, false);
      await banco.salvar("contatos", "admin", { nome: pag.contatoNome.trim(), telefone: pag.contatoTelefone.trim() });
      registrarEvento(usuario, "Atualizou contato e pagamento");
    }, "Os parceiros já veem os novos dados de contato e pagamento.");
  };
  const abrir = (parte: "identidade" | "cabecalho" | "rodape", titulo: string) => config && modal.abrir({ titulo, conteudo: <FormSite parte={parte} config={config} aoSalvar={setConfig} noModal /> });

  return (
    <Pagina titulo="Configurações" texto="Seus dados, o contato comercial e as informações gerais do site.">
      <Cartao>
        <h2 className="mb-4 text-lg font-bold">Meu perfil</h2>
        <form onSubmit={salvarPerfil} className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome completo"><input className="campo" required minLength={3} maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
          <Campo rotulo="Telefone (WhatsApp)" dica="Usado nas mensagens prontas do WhatsApp."><input className="campo" type="tel" required maxLength={20} value={telefone} onChange={(e) => setTelefone(e.target.value)} /></Campo>
          <Campo rotulo="E-mail"><input className="campo" disabled value={usuario?.email ?? ""} /></Campo>
          <button className="botao botao-marca self-end justify-self-start" disabled={ocupado === "perfil"}>{ocupado === "perfil" && <LoaderCircle className="size-4 animate-spin" />} Salvar perfil</button>
        </form>
      </Cartao>

      {ehAdmin && pag && (
        <Cartao>
          <h2 className="text-lg font-bold">Contato comercial e pagamento</h2>
          <p className="mb-4 mt-1 text-sm text-suave">Os parceiros usam estes dados para falar com você e pagar pelos espaços.</p>
          <form onSubmit={salvarPagamento} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Nome de quem atende"><input className="campo" required maxLength={80} value={pag.contatoNome} onChange={(e) => setPag({ ...pag, contatoNome: e.target.value })} /></Campo>
              <Campo rotulo="WhatsApp comercial"><input className="campo" type="tel" required maxLength={20} value={pag.contatoTelefone} onChange={(e) => setPag({ ...pag, contatoTelefone: e.target.value })} placeholder="(67) 99999-0000" /></Campo>
              <Campo rotulo="Chave Pix"><input className="campo" maxLength={120} value={pag.chavePix} onChange={(e) => setPag({ ...pag, chavePix: e.target.value })} /></Campo>
              <Campo rotulo="Nome do favorecido"><input className="campo" maxLength={80} value={pag.favorecidoPix} onChange={(e) => setPag({ ...pag, favorecidoPix: e.target.value })} /></Campo>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Links de pagamento (cartão, InfinitePay e outros)</span>
              {pag.links.map((l, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] items-center gap-2">
                  <input className="campo py-2 text-sm" aria-label={`Nome do link ${i + 1}`} placeholder="Nome (ex.: Cartão)" maxLength={40} value={l.rotulo} onChange={(e) => setPag({ ...pag, links: pag.links.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x)) })} />
                  <input className="campo py-2 text-sm" aria-label={`Endereço do link ${i + 1}`} type="url" placeholder="https://" value={l.url} onChange={(e) => setPag({ ...pag, links: pag.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
                  <button type="button" aria-label={`Remover link ${i + 1}`} onClick={() => setPag({ ...pag, links: pag.links.filter((_, j) => j !== i) })} className="flex size-9 items-center justify-center rounded-full text-alerta hover:bg-alerta-clara"><Trash2 className="size-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setPag({ ...pag, links: [...pag.links, { rotulo: "", url: "" }] })} className="botao botao-claro self-start px-3 py-1.5 text-sm"><Plus className="size-4" /> Adicionar link</button>
            </div>
            <Campo rotulo="Observações para o parceiro (opcional)"><textarea className="campo min-h-20" maxLength={400} value={pag.observacoes} onChange={(e) => setPag({ ...pag, observacoes: e.target.value })} placeholder="Ex.: envie o comprovante pelo WhatsApp." /></Campo>
            <button className="botao botao-marca self-start" disabled={ocupado === "pagamento"}>{ocupado === "pagamento" && <LoaderCircle className="size-4 animate-spin" />} Salvar contato e pagamento</button>
          </form>
        </Cartao>
      )}

      {ehAdmin && config && (
        <Cartao>
          <h2 className="text-lg font-bold">Informações do site</h2>
          <p className="mb-4 mt-1 text-sm text-suave">O topo e o rodapé também podem ser editados direto na tela “Ver e editar o site”.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {([["identidade", "Nome e apresentação", Tag], ["cabecalho", "Topo, menu e tempo", PanelTop], ["rodape", "Rodapé e redes sociais", PanelBottom]] as const).map(([parte, titulo, Icone]) => (
              <button key={parte} onClick={() => abrir(parte, titulo)} className="flex items-center gap-3 rounded-2xl border border-linha p-4 text-left text-sm font-bold transition hover:border-marca hover:bg-marca-clara/60">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-clara text-marca-forte"><Icone className="size-5" /></span>
                {titulo}
              </button>
            ))}
          </div>
        </Cartao>
      )}
    </Pagina>
  );
}
