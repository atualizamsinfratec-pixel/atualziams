import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { doc, writeBatch } from "firebase/firestore";
import { autenticacao, type Conta } from "./auth";
import { banco } from "./shared/dados";
import { MODO_DEMO, obterFirestore } from "./shared/firebase";
import type { Papel, Usuario } from "./shared/types";

interface Sessao {
  carregando: boolean;
  conta: Conta | null;
  /** undefined = ainda buscando; null = logado mas sem cadastro completo. */
  usuario: Usuario | null | undefined;
  ehAdmin: boolean;
  ehDev: boolean;
}

const Ctx = createContext<Sessao>({ carregando: true, conta: null, usuario: undefined, ehAdmin: false, ehDev: false });
export const useSessao = () => useContext(Ctx);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [conta, setConta] = useState<Conta | null | undefined>(undefined);
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined);

  useEffect(() => autenticacao.observar(setConta), []);
  useEffect(() => {
    setUsuario(undefined);
    if (!conta) return;
    return banco.observarDoc<Usuario>("usuarios", conta.uid, setUsuario);
  }, [conta]);

  const aprovado = usuario?.status === "aprovado";
  const valor: Sessao = {
    carregando: conta === undefined || (!!conta && usuario === undefined),
    conta: conta ?? null,
    usuario,
    ehDev: aprovado && usuario?.papel === "dev",
    ehAdmin: aprovado && (usuario?.papel === "dev" || usuario?.papel === "admin"),
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

/** O sistema ainda não tem ninguém? Então quem se cadastrar agora vira o administrador geral. */
export async function sistemaSemDono(): Promise<boolean> {
  return !(await banco.obter("config", "inicial"));
}

export async function criarPerfil(conta: Conta, dados: { nome: string; telefone: string; papel: Exclude<Papel, "dev"> }): Promise<void> {
  const agora = new Date().toISOString();
  const basico = { nome: dados.nome.trim(), email: conta.email, telefone: dados.telefone.trim(), criadoEm: agora };
  if (await sistemaSemDono()) {
    const perfil = { ...basico, papel: "dev", status: "aprovado" };
    const contato = { nome: basico.nome, telefone: basico.telefone };
    if (MODO_DEMO) {
      await banco.salvar("config", "inicial", { devUid: conta.uid, criadoEm: agora });
      await banco.salvar("usuarios", conta.uid, perfil);
      await banco.salvar("contatos", "dev", contato);
    } else {
      // As três gravações acontecem juntas: as regras do banco só aceitam o "dev" nesse primeiro acesso.
      const fs = obterFirestore();
      const lote = writeBatch(fs);
      lote.set(doc(fs, "config", "inicial"), { devUid: conta.uid, criadoEm: agora });
      lote.set(doc(fs, "usuarios", conta.uid), perfil);
      lote.set(doc(fs, "contatos", "dev"), contato);
      await lote.commit();
    }
    return;
  }
  await banco.salvar("usuarios", conta.uid, { ...basico, papel: dados.papel, status: "pendente" });
}
