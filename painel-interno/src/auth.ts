import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, signOut, sendPasswordResetEmail,
} from "firebase/auth";
import { MODO_DEMO, obterApp } from "./shared/firebase";

export interface Conta {
  uid: string;
  email: string;
  nome: string;
}

interface Autenticacao {
  observar(aoMudar: (c: Conta | null) => void): () => void;
  entrarEmail(email: string, senha: string): Promise<void>;
  cadastrarEmail(email: string, senha: string): Promise<void>;
  entrarGoogle(): Promise<void>;
  redefinirSenha(email: string): Promise<void>;
  sair(): Promise<void>;
  /** Comprovante de quem está logado, usado ao enviar imagens. */
  token(): Promise<string>;
}

const firebase: Autenticacao = {
  observar: (aoMudar) => onAuthStateChanged(getAuth(obterApp()), (u) => aoMudar(u ? { uid: u.uid, email: u.email ?? "", nome: u.displayName ?? "" } : null)),
  entrarEmail: async (email, senha) => void (await signInWithEmailAndPassword(getAuth(obterApp()), email, senha)),
  cadastrarEmail: async (email, senha) => void (await createUserWithEmailAndPassword(getAuth(obterApp()), email, senha)),
  entrarGoogle: async () => void (await signInWithPopup(getAuth(obterApp()), new GoogleAuthProvider())),
  redefinirSenha: (email) => sendPasswordResetEmail(getAuth(obterApp()), email),
  sair: () => signOut(getAuth(obterApp())),
  token: async () => (await getAuth(obterApp()).currentUser?.getIdToken()) ?? "",
};

/* ---------------- Demonstração: contas guardadas só neste navegador ---------------- */
const CONTAS = "atualizams-demo-contas";
const SESSAO = "atualizams-demo-sessao";
const ouvintes = new Set<(c: Conta | null) => void>();
const erro = (code: string) => Object.assign(new Error(code), { code });
const lerContas = (): Record<string, Conta & { senha: string }> => JSON.parse(localStorage.getItem(CONTAS) ?? "{}");
const atual = (): Conta | null => JSON.parse(localStorage.getItem(SESSAO) ?? "null");
function definir(c: Conta | null) {
  localStorage.setItem(SESSAO, JSON.stringify(c));
  ouvintes.forEach((f) => f(c));
}

const demo: Autenticacao = {
  observar(aoMudar) {
    ouvintes.add(aoMudar);
    queueMicrotask(() => aoMudar(atual()));
    return () => void ouvintes.delete(aoMudar);
  },
  async entrarEmail(email, senha) {
    const c = lerContas()[email.toLowerCase()];
    if (!c || c.senha !== senha) throw erro("auth/invalid-credential");
    definir({ uid: c.uid, email: c.email, nome: c.nome });
  },
  async cadastrarEmail(email, senha) {
    const contas = lerContas();
    const chave = email.toLowerCase();
    if (contas[chave]) throw erro("auth/email-already-in-use");
    if (senha.length < 6) throw erro("auth/weak-password");
    const c = { uid: "demo-" + Math.random().toString(36).slice(2, 10), email: chave, nome: "", senha };
    localStorage.setItem(CONTAS, JSON.stringify({ ...contas, [chave]: c }));
    definir({ uid: c.uid, email: c.email, nome: "" });
  },
  async entrarGoogle() {
    definir({ uid: "demo-google", email: "conta.google@exemplo.com", nome: "Conta Google (demonstração)" });
  },
  async redefinirSenha() {},
  async sair() {
    definir(null);
  },
  async token() {
    return "";
  },
};

export const autenticacao: Autenticacao = MODO_DEMO ? demo : firebase;
