import { banco } from "./shared/dados";
import type { Usuario } from "./shared/types";

/** Guarda um registro do que foi feito no painel (visível para o administrador geral). */
export function registrarEvento(usuario: Usuario | null | undefined, acao: string, detalhe = "") {
  if (!usuario) return;
  void banco
    .adicionar("eventos", { uid: usuario.id, nome: usuario.nome, acao, detalhe: detalhe.slice(0, 200), criadoEm: new Date().toISOString() })
    .catch(() => {});
}

export function notificar(paraUid: string, titulo: string, mensagem: string) {
  return banco.adicionar("notificacoes", { paraUid, titulo, mensagem, lida: false, criadoEm: new Date().toISOString() });
}

export const PAPEIS: Record<string, string> = { dev: "Administrador geral", admin: "Administrador do site", parceiro: "Parceiro" };
export const STATUS: Record<string, string> = { pendente: "Aguardando liberação", aprovado: "Liberado", recusado: "Recusado" };
