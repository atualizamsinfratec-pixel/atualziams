import { useEffect, useState } from "react";
import { Check, Copy, LoaderCircle, MessageCircle, UserPlus, X } from "lucide-react";
import { banco } from "../shared/dados";
import type { Papel, StatusUsuario, Usuario } from "../shared/types";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { linkWhatsApp } from "../shared/util";
import { useSessao } from "../sessao";
import { PAPEIS, STATUS, notificar, registrarEvento } from "../registro";
import { Cartao, Opcoes, Selo } from "../componentes/Campos";
import { Pagina } from "../Casca";

const COR: Record<StatusUsuario, "amarelo" | "verde" | "vermelho"> = { pendente: "amarelo", aprovado: "verde", recusado: "vermelho" };

export function TelaUsuarios() {
  const { usuario, ehDev } = useSessao();
  const modal = useModal();
  const [lista, setLista] = useState<Usuario[] | null>(null);

  useEffect(() => banco.observar<Usuario>("usuarios", {}, setLista, () => setLista([])), []);

  // O administrador do site cuida dos parceiros; o administrador geral cuida de todos.
  const visiveis = (lista ?? [])
    .filter((u) => u.id !== usuario?.id && (ehDev || u.papel === "parceiro"))
    .sort((a, b) => (a.status === "pendente" ? -1 : 0) - (b.status === "pendente" ? -1 : 0) || b.criadoEm.localeCompare(a.criadoEm));

  const mudar = async (u: Usuario, mudanca: { status?: StatusUsuario; papel?: Papel }) => {
    try {
      await banco.salvar("usuarios", u.id, { ...mudanca, aprovadoPor: usuario?.id ?? "" });
      if (mudanca.status === "aprovado") await notificar(u.id, "Acesso liberado", "Seu cadastro foi aprovado. Bem-vindo ao painel do Atualiza MS.").catch(() => {});
      registrarEvento(usuario, mudanca.status === "aprovado" ? "Liberou um usuário" : mudanca.status === "recusado" ? "Recusou um usuário" : "Mudou o tipo de um usuário", u.nome);
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
    }
  };

  const convidar = () => {
    const endereco = window.location.origin;
    const texto = `Olá! Para anunciar no Atualiza MS, crie sua conta no painel: ${endereco}`;
    modal.abrir({
      titulo: "Convidar parceiro",
      largura: "pequena",
      conteudo: (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-suave">Envie o endereço do painel. A pessoa cria a conta, e o pedido aparece aqui para você liberar.</p>
          <p className="break-all rounded-2xl bg-fundo px-4 py-3 text-sm font-semibold">{endereco}</p>
          <a className="botao botao-marca" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texto)}`}><MessageCircle className="size-4" /> Enviar pelo WhatsApp</a>
          <button
            className="botao botao-claro"
            onClick={() => {
              void navigator.clipboard?.writeText(endereco);
              modal.aviso("sucesso", "Endereço copiado", "Cole na conversa com o parceiro.");
            }}
          >
            <Copy className="size-4" /> Copiar endereço
          </button>
        </div>
      ),
    });
  };

  return (
    <Pagina titulo="Usuários" texto={ehDev ? "Libere administradores e parceiros e defina o que cada um pode fazer." : "Libere os parceiros que podem ver o site por dentro e pedir espaços."} acoes={<button className="botao botao-marca" onClick={convidar}><UserPlus className="size-4" /> Convidar</button>}>
      <Cartao>
        {!lista ? (
          <div className="flex justify-center py-10 text-marca"><LoaderCircle className="size-6 animate-spin" /></div>
        ) : visiveis.length === 0 ? (
          <p className="py-8 text-center text-sm text-suave">Ninguém se cadastrou ainda. Use “Convidar” para enviar o endereço do painel.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linha">
            {visiveis.map((u) => (
              <li key={u.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{u.nome}</p>
                    <p className="truncate text-xs text-suave">{u.email} · {u.telefone}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Selo cor="cinza">{PAPEIS[u.papel]}</Selo>
                    <Selo cor={COR[u.status]}>{STATUS[u.status]}</Selo>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {u.status !== "aprovado" && <button className="botao botao-marca px-3 py-1.5 text-sm" onClick={() => void mudar(u, { status: "aprovado" })}><Check className="size-4" /> Liberar acesso</button>}
                  {u.status !== "recusado" && <button className="botao botao-claro px-3 py-1.5 text-sm text-alerta" onClick={() => void mudar(u, { status: "recusado" })}><X className="size-4" /> {u.status === "aprovado" ? "Bloquear" : "Recusar"}</button>}
                  {u.telefone && <a className="botao botao-claro px-3 py-1.5 text-sm" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(u.telefone, `Olá, ${u.nome}! Aqui é ${usuario?.nome}, do painel do Atualiza MS.`)}><MessageCircle className="size-4" /> WhatsApp</a>}
                  {ehDev && u.papel !== "dev" && <Opcoes rotulo={`Tipo de conta de ${u.nome}`} valor={u.papel} opcoes={[["parceiro", "Parceiro"], ["admin", "Administrador do site"]]} aoMudar={(papel) => void mudar(u, { papel })} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </Pagina>
  );
}
