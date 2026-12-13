import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, CircleDollarSign, Copy, ExternalLink, LoaderCircle, MessageCircle, QrCode, Send, X } from "lucide-react";
import { banco } from "../shared/dados";
import type { Bloco, ConfigPagamento, Interesse, Pagina as PaginaSite, StatusVaga } from "../shared/types";
import { mapear, percorrer } from "../shared/arvore";
import { PAGAMENTO_PADRAO, carregarPagina } from "../shared/conteudo";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { linkWhatsApp, tempoRelativo } from "../shared/util";
import { useSessao } from "../sessao";
import { notificar, registrarEvento } from "../registro";
import { Campo, Cartao, Opcoes, Selo } from "../componentes/Campos";
import { Pagina } from "../Casca";

const SITUACAO: Record<Interesse["status"], { cor: "amarelo" | "verde" | "vermelho" | "cinza"; texto: string }> = {
  pendente: { cor: "amarelo", texto: "Aguardando resposta" },
  respondido: { cor: "cinza", texto: "Valor informado" },
  aprovado: { cor: "verde", texto: "Aprovado" },
  recusado: { cor: "vermelho", texto: "Não aprovado" },
};

function usePagamento() {
  const [p, setP] = useState<ConfigPagamento>(PAGAMENTO_PADRAO);
  useEffect(() => {
    void banco.obter<ConfigPagamento>("config", "pagamento").then((c) => c && setP({ ...PAGAMENTO_PADRAO, ...c })).catch(() => {});
  }, []);
  return p;
}

export function TelaAnuncios() {
  const { usuario, ehAdmin } = useSessao();
  const [pedidos, setPedidos] = useState<Interesse[] | null>(null);
  useEffect(() => {
    if (!usuario) return;
    const opcoes = ehAdmin ? { ordem: ["criadoEm", "desc"] as ["criadoEm", "desc"], limite: 100 } : { onde: [["parceiroUid", "==", usuario.id] as ["parceiroUid", "==", string]], ordem: ["criadoEm", "desc"] as ["criadoEm", "desc"] };
    return banco.observar<Interesse>("interesses", opcoes, setPedidos, () => setPedidos([]));
  }, [usuario?.id, ehAdmin]);

  return (
    <Pagina titulo={ehAdmin ? "Publicidade" : "Meus pedidos"} texto={ehAdmin ? "Veja quem quer anunciar, informe valores e controle as vagas do site." : "Acompanhe as respostas dos espaços que você pediu."}>
      {ehAdmin && <Vagas />}
      <Cartao>
        <h2 className="mb-4 text-lg font-bold">{ehAdmin ? "Pedidos dos parceiros" : "Pedidos enviados"}</h2>
        {!pedidos ? (
          <div className="flex justify-center py-10 text-marca"><LoaderCircle className="size-6 animate-spin" /></div>
        ) : pedidos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-suave">
            {ehAdmin ? "Nenhum parceiro pediu espaço ainda." : "Você ainda não pediu nenhum espaço."}
            {!ehAdmin && <Link to="/site" className="botao botao-marca">Escolher um espaço no site</Link>}
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-linha">
            {pedidos.map((p) => <li key={p.id} className="py-4 first:pt-0 last:pb-0">{ehAdmin ? <PedidoAdmin p={p} /> : <PedidoParceiro p={p} />}</li>)}
          </ul>
        )}
      </Cartao>
    </Pagina>
  );
}

function Cabeca({ p, quem }: { p: Interesse; quem?: string }) {
  const s = SITUACAO[p.status];
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="font-bold">{p.vagaNome}</p>
        <p className="text-xs text-suave">{quem ? `${quem} · ` : ""}{tempoRelativo(p.criadoEm)}</p>
      </div>
      <Selo cor={s.cor}>{s.texto}</Selo>
    </div>
  );
}

async function mudarVaga(blocoId: string, status: StatusVaga) {
  const pagina = await carregarPagina();
  const blocos = mapear(pagina.blocos, blocoId, (b) => (b.anuncio ? { ...b, anuncio: { ...b.anuncio, status } } : b));
  await banco.salvar("paginas", "inicio", { ...pagina, blocos, atualizadoEm: new Date().toISOString() }, false);
}

function PedidoAdmin({ p }: { p: Interesse }) {
  const { usuario } = useSessao();
  const modal = useModal();
  const executar = async (acao: () => Promise<unknown>, falha: string) => {
    try {
      await acao();
    } catch (e) {
      modal.aviso("erro", falha, mensagemAmigavel(e));
    }
  };
  const responder = () =>
    modal.abrir({
      titulo: "Informar valor ao parceiro",
      largura: "pequena",
      conteudo: (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const valor = String(f.get("valor") ?? "").trim();
            const resposta = String(f.get("resposta") ?? "").trim();
            modal.fechar();
            void executar(async () => {
              await banco.salvar("interesses", p.id, { status: "respondido", valor, resposta });
              await mudarVaga(p.blocoId, "negociando");
              await notificar(p.parceiroUid, `Valor do espaço “${p.vagaNome}”`, `O valor é ${valor}.${resposta ? " " + resposta : ""} Veja as formas de pagamento em Meus pedidos.`);
              registrarEvento(usuario, "Informou valor de uma vaga", `${p.vagaNome}: ${valor}`);
              modal.aviso("sucesso", "Valor enviado", `${p.parceiroNome} recebeu uma notificação com o valor.`);
            }, "Valor não enviado");
          }}
        >
          <Campo rotulo="Valor"><input name="valor" className="campo" required maxLength={40} defaultValue={p.valor} placeholder="R$ 500 por mês" /></Campo>
          <Campo rotulo="Recado (opcional)"><textarea name="resposta" className="campo min-h-24" maxLength={400} defaultValue={p.resposta} placeholder="Ex.: o banner entra no ar no dia do pagamento." /></Campo>
          <button className="botao botao-marca self-end"><Send className="size-4" /> Enviar ao parceiro</button>
        </form>
      ),
    });
  const decidir = (aprovar: boolean) =>
    void modal.confirmar(aprovar ? "Aprovar este pedido?" : "Recusar este pedido?", aprovar ? `A vaga “${p.vagaNome}” ficará marcada como ocupada e ${p.parceiroNome} será avisado.` : `${p.parceiroNome} será avisado de que o pedido não foi aprovado.`, aprovar ? "Aprovar" : "Recusar", !aprovar).then(
      (sim) =>
        void (sim &&
        executar(async () => {
          await banco.salvar("interesses", p.id, { status: aprovar ? "aprovado" : "recusado" });
          await mudarVaga(p.blocoId, aprovar ? "ocupado" : "livre");
          await notificar(p.parceiroUid, aprovar ? "Pedido aprovado" : "Pedido não aprovado", aprovar ? `Seu espaço “${p.vagaNome}” foi confirmado.` : `Seu pedido pelo espaço “${p.vagaNome}” não foi aprovado desta vez.`);
          registrarEvento(usuario, aprovar ? "Aprovou um pedido de vaga" : "Recusou um pedido de vaga", `${p.vagaNome} · ${p.parceiroNome}`);
        }, "Não foi possível concluir")),
    );

  return (
    <div className="flex flex-col gap-3">
      <Cabeca p={p} quem={p.parceiroNome} />
      {p.mensagem && <p className="rounded-2xl bg-fundo px-4 py-3 text-sm">“{p.mensagem}”</p>}
      {p.valor && <p className="text-sm text-suave">Valor informado: <strong className="text-tinta">{p.valor}</strong></p>}
      <div className="flex flex-wrap gap-2">
        {p.parceiroTelefone && (
          <a className="botao botao-claro px-3 py-1.5 text-sm" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(p.parceiroTelefone, `Olá, ${p.parceiroNome}! Aqui é ${usuario?.nome}, do Atualiza MS. Vi seu interesse no espaço “${p.vagaNome}”.`)}>
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        )}
        {p.status !== "aprovado" && <button className="botao botao-claro px-3 py-1.5 text-sm" onClick={responder}><CircleDollarSign className="size-4" /> {p.valor ? "Alterar valor" : "Informar valor"}</button>}
        {p.status !== "aprovado" && <button className="botao botao-marca px-3 py-1.5 text-sm" onClick={() => decidir(true)}><Check className="size-4" /> Aprovar</button>}
        {p.status !== "recusado" && <button className="botao botao-claro px-3 py-1.5 text-sm text-alerta" onClick={() => decidir(false)}><X className="size-4" /> Recusar</button>}
      </div>
    </div>
  );
}

function PedidoParceiro({ p }: { p: Interesse }) {
  const { usuario } = useSessao();
  const modal = useModal();
  const pagamento = usePagamento();
  const copiar = (texto: string) => {
    void navigator.clipboard?.writeText(texto);
    modal.aviso("sucesso", "Chave copiada", "Agora é só colar no aplicativo do seu banco.");
  };
  const formas = () =>
    modal.abrir({
      titulo: "Formas de pagamento",
      largura: "pequena",
      conteudo: (
        <div className="flex flex-col gap-4">
          {p.valor && <p className="rounded-2xl bg-marca-clara px-4 py-3 text-sm text-marca-forte">Valor combinado: <strong>{p.valor}</strong></p>}
          {pagamento.chavePix && (
            <div className="rounded-2xl bg-fundo px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-suave"><QrCode className="size-3.5" /> Pix</p>
              <p className="mt-1 break-all font-semibold">{pagamento.chavePix}</p>
              {pagamento.favorecidoPix && <p className="text-xs text-suave">Favorecido: {pagamento.favorecidoPix}</p>}
              <button className="botao botao-claro mt-3 px-3 py-1.5 text-sm" onClick={() => copiar(pagamento.chavePix)}><Copy className="size-4" /> Copiar chave</button>
            </div>
          )}
          {pagamento.links.filter((l) => l.url).map((l, i) => (
            <a key={i} className="botao botao-claro" href={l.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" /> {l.rotulo || "Pagar com cartão"}</a>
          ))}
          {pagamento.observacoes && <p className="text-sm text-suave">{pagamento.observacoes}</p>}
          {!pagamento.chavePix && pagamento.links.length === 0 && <p className="text-sm text-suave">As formas de pagamento ainda não foram informadas. Combine pelo WhatsApp.</p>}
        </div>
      ),
    });
  return (
    <div className="flex flex-col gap-3">
      <Cabeca p={p} />
      {p.valor && <p className="text-sm">Valor: <strong>{p.valor}</strong></p>}
      {p.resposta && <p className="rounded-2xl bg-fundo px-4 py-3 text-sm">“{p.resposta}”</p>}
      <div className="flex flex-wrap gap-2">
        {(p.status === "respondido" || p.status === "aprovado") && <button className="botao botao-marca px-3 py-1.5 text-sm" onClick={formas}><CircleDollarSign className="size-4" /> Formas de pagamento</button>}
        {pagamento.contatoTelefone && (
          <a className="botao botao-claro px-3 py-1.5 text-sm" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(pagamento.contatoTelefone, `Olá, ${pagamento.contatoNome || "tudo bem"}! Sou ${usuario?.nome} e quero falar sobre o espaço “${p.vagaNome}” do Atualiza MS.`)}>
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        )}
        {p.status === "pendente" && <button className="botao botao-claro px-3 py-1.5 text-sm text-alerta" onClick={() => void modal.confirmar("Cancelar este pedido?", "O responsável pelo site deixará de ver o seu interesse.", "Cancelar pedido", true).then((sim) => void (sim && banco.apagar("interesses", p.id).catch(() => {})))}><X className="size-4" /> Cancelar</button>}
      </div>
    </div>
  );
}

function Vagas() {
  const modal = useModal();
  const [vagas, setVagas] = useState<Bloco[] | null>(null);
  const listar = (blocos: Bloco[]) => {
    const lista: Bloco[] = [];
    percorrer(blocos, (b) => b.anuncio?.vendavel && lista.push(b));
    setVagas(lista);
  };
  const carregar = () => carregarPagina().then((p) => listar(p.blocos));
  // Acompanha a página ao vivo: quando um pedido muda a situação de uma vaga, a lista se atualiza sozinha.
  useEffect(() => banco.observarDoc<PaginaSite>("paginas", "inicio", (p) => (p?.blocos ? listar(p.blocos) : void carregar())), []);
  const mudar = async (b: Bloco, status: StatusVaga) => {
    setVagas((v) => v?.map((x) => (x.id === b.id ? { ...x, anuncio: { ...x.anuncio!, status } } : x)) ?? null);
    try {
      await mudarVaga(b.id, status);
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
      void carregar();
    }
  };
  return (
    <Cartao>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Vagas do site</h2>
        <Link to="/site" className="text-sm font-semibold text-marca-forte hover:underline">Criar ou mudar vagas no editor</Link>
      </div>
      {!vagas ? (
        <div className="flex justify-center py-8 text-marca"><LoaderCircle className="size-6 animate-spin" /></div>
      ) : vagas.length === 0 ? (
        <p className="py-6 text-center text-sm text-suave">Nenhum espaço está sendo oferecido. No editor do site, abra um bloco e ligue “Oferecer este espaço aos parceiros”.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-linha">
          {vagas.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate font-semibold">{b.anuncio!.nome}</p>
                <p className="text-xs text-suave">{b.anuncio!.preco || "Valor a combinar"}</p>
              </div>
              <Opcoes rotulo={`Situação de ${b.anuncio!.nome}`} valor={b.anuncio!.status} opcoes={[["livre", "Livre"], ["negociando", "Negociando"], ["ocupado", "Ocupada"]]} aoMudar={(s) => void mudar(b, s)} />
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}
