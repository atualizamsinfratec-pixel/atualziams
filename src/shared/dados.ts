import {
  collection, doc, getDoc, getDocs, setDoc, deleteDoc, addDoc, query, where, orderBy, limit as limitar,
  onSnapshot, writeBatch, getCountFromServer, type QueryConstraint,
} from "firebase/firestore";
import { MODO_DEMO, obterFirestore } from "./firebase";

export type Filtro = [campo: string, op: "==" | "array-contains" | "<" | "<=" | ">=", valor: unknown];
export interface Opcoes {
  onde?: Filtro[];
  ordem?: [campo: string, sentido: "asc" | "desc"];
  limite?: number;
}
type Doc = Record<string, any> & { id: string };

export interface Banco {
  obter<T>(colecao: string, id: string): Promise<T | null>;
  salvar(colecao: string, id: string, dados: Record<string, any>, mesclar?: boolean): Promise<void>;
  adicionar(colecao: string, dados: Record<string, any>): Promise<string>;
  apagar(colecao: string, id: string): Promise<void>;
  listar<T>(colecao: string, opcoes?: Opcoes): Promise<T[]>;
  observar<T>(colecao: string, opcoes: Opcoes, aoMudar: (itens: T[]) => void, aoFalhar?: () => void): () => void;
  observarDoc<T>(colecao: string, id: string, aoMudar: (item: T | null) => void): () => void;
  salvarLote(colecao: string, itens: Doc[]): Promise<void>;
  contar(colecao: string): Promise<number>;
}

/* ------------------------------ Firebase ------------------------------ */

function montar(colecao: string, o: Opcoes = {}) {
  const c: QueryConstraint[] = [];
  for (const [campo, op, valor] of o.onde ?? []) c.push(where(campo, op, valor));
  if (o.ordem) c.push(orderBy(o.ordem[0], o.ordem[1]));
  if (o.limite) c.push(limitar(o.limite));
  return query(collection(obterFirestore(), colecao), ...c);
}

const bancoFirebase: Banco = {
  async obter<T>(colecao: string, id: string) {
    const s = await getDoc(doc(obterFirestore(), colecao, id));
    return s.exists() ? ({ ...s.data(), id: s.id } as T) : null;
  },
  async salvar(colecao, id, dados, mesclar = true) {
    const { id: _fora, ...resto } = dados;
    await setDoc(doc(obterFirestore(), colecao, id), resto, { merge: mesclar });
  },
  async adicionar(colecao, dados) {
    const { id: _fora, ...resto } = dados;
    return (await addDoc(collection(obterFirestore(), colecao), resto)).id;
  },
  async apagar(colecao, id) {
    await deleteDoc(doc(obterFirestore(), colecao, id));
  },
  async listar<T>(colecao: string, opcoes?: Opcoes) {
    const s = await getDocs(montar(colecao, opcoes));
    return s.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
  },
  observar<T>(colecao: string, opcoes: Opcoes, aoMudar: (itens: T[]) => void, aoFalhar?: () => void) {
    return onSnapshot(
      montar(colecao, opcoes),
      (s) => aoMudar(s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)),
      () => aoFalhar?.(),
    );
  },
  observarDoc<T>(colecao: string, id: string, aoMudar: (item: T | null) => void) {
    return onSnapshot(
      doc(obterFirestore(), colecao, id),
      (s) => aoMudar(s.exists() ? ({ ...s.data(), id: s.id } as T) : null),
      () => aoMudar(null),
    );
  },
  async salvarLote(colecao, itens) {
    const lote = writeBatch(obterFirestore());
    for (const { id, ...resto } of itens) lote.set(doc(obterFirestore(), colecao, id), resto, { merge: true });
    await lote.commit();
  },
  async contar(colecao) {
    return (await getCountFromServer(collection(obterFirestore(), colecao))).data().count;
  },
};

/* --------------------------- Demonstração local --------------------------- */

const CHAVE = "atualizams-demo-v1";
type Base = Record<string, Record<string, Record<string, any>>>;
let base: Base | null = null;
let carregando: Promise<Base> | null = null;
const ouvintes = new Set<() => void>();

async function abrir(): Promise<Base> {
  if (base) return base;
  if (!carregando) {
    carregando = (async () => {
      let b: Base | null = null;
      try {
        const salvo = localStorage.getItem(CHAVE);
        if (salvo) b = JSON.parse(salvo) as Base;
      } catch { /* armazenamento indisponível */ }
      if (!b) {
        b = {};
        try {
          const r = await fetch("/demo/dados.json");
          if (r.ok) b = (await r.json()) as Base;
        } catch { /* sem dados de exemplo */ }
      }
      base = b;
      return b;
    })();
  }
  return carregando;
}

function gravar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(base));
  } catch { /* cota do navegador cheia: segue só em memória */ }
  ouvintes.forEach((f) => f());
}

function filtrar(itens: Doc[], o: Opcoes = {}): Doc[] {
  let r = itens;
  for (const [campo, op, valor] of o.onde ?? []) {
    r = r.filter((d) => {
      const v = d[campo];
      if (op === "==") return v === valor;
      if (op === "array-contains") return Array.isArray(v) && v.includes(valor);
      if (op === "<") return v < (valor as any);
      if (op === "<=") return v <= (valor as any);
      return v >= (valor as any);
    });
  }
  if (o.ordem) {
    const [campo, s] = o.ordem;
    r = [...r].sort((a, b) => (a[campo] > b[campo] ? 1 : a[campo] < b[campo] ? -1 : 0) * (s === "asc" ? 1 : -1));
  }
  return o.limite ? r.slice(0, o.limite) : r;
}

const todos = (b: Base, colecao: string): Doc[] => Object.entries(b[colecao] ?? {}).map(([id, d]) => ({ ...d, id }));

const bancoDemo: Banco = {
  async obter<T>(colecao: string, id: string) {
    const d = (await abrir())[colecao]?.[id];
    return d ? ({ ...d, id } as T) : null;
  },
  async salvar(colecao, id, dados, mesclar = true) {
    const b = await abrir();
    const { id: _fora, ...resto } = dados;
    b[colecao] ??= {};
    b[colecao]![id] = mesclar ? { ...(b[colecao]![id] ?? {}), ...resto } : resto;
    gravar();
  },
  async adicionar(colecao, dados) {
    const id = Math.random().toString(36).slice(2, 12);
    await bancoDemo.salvar(colecao, id, dados);
    return id;
  },
  async apagar(colecao, id) {
    const b = await abrir();
    delete b[colecao]?.[id];
    gravar();
  },
  async listar<T>(colecao: string, opcoes?: Opcoes) {
    return filtrar(todos(await abrir(), colecao), opcoes) as T[];
  },
  observar<T>(colecao: string, opcoes: Opcoes, aoMudar: (itens: T[]) => void) {
    const emitir = () => void abrir().then((b) => aoMudar(filtrar(todos(b, colecao), opcoes) as T[]));
    emitir();
    ouvintes.add(emitir);
    return () => void ouvintes.delete(emitir);
  },
  observarDoc<T>(colecao: string, id: string, aoMudar: (item: T | null) => void) {
    const emitir = () => void bancoDemo.obter<T>(colecao, id).then(aoMudar);
    emitir();
    ouvintes.add(emitir);
    return () => void ouvintes.delete(emitir);
  },
  async salvarLote(colecao, itens) {
    const b = await abrir();
    b[colecao] ??= {};
    for (const { id, ...resto } of itens) b[colecao]![id] = { ...(b[colecao]![id] ?? {}), ...resto };
    gravar();
  },
  async contar(colecao) {
    return Object.keys((await abrir())[colecao] ?? {}).length;
  },
};

export const banco: Banco = MODO_DEMO ? bancoDemo : bancoFirebase;

export function limparDemo() {
  localStorage.removeItem(CHAVE);
  base = null;
  carregando = null;
}
