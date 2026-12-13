import { banco, type Filtro } from "./dados";
import type { ConfigPagamento, ConfigSite, Materia, Pagina } from "./types";
import { hojeISO } from "./arvore";
import { emDestaque } from "./util";
import { paginaPadrao } from "./padrao";

export const CONFIG_PADRAO: ConfigSite = {
  nome: "Atualiza MS",
  slogan: "Notícias de Três Lagoas e de Mato Grosso do Sul",
  logoIcone: "/logo-icone.png",
  logoCompleta: "/logo-completa.png",
  menu: [
    { rotulo: "Início", link: "/" },
    { rotulo: "Três Lagoas", link: "/categoria/tres-lagoas" },
    { rotulo: "Política", link: "/categoria/politica" },
    { rotulo: "Economia", link: "/categoria/economia" },
    { rotulo: "Celulose", link: "/categoria/florestal-e-celulose" },
    { rotulo: "Turismo", link: "/categoria/turismo" },
    { rotulo: "Esporte", link: "/categoria/esporte" },
    { rotulo: "Colunas", link: "/categoria/colunas" },
  ],
  categorias: [
    { slug: "destaques", nome: "Destaques" },
    { slug: "tres-lagoas", nome: "Três Lagoas" },
    { slug: "mato-grosso-do-sul", nome: "Mato Grosso do Sul" },
    { slug: "cidades", nome: "Cidades" },
    { slug: "regiao", nome: "Região" },
    { slug: "politica", nome: "Política" },
    { slug: "economia", nome: "Economia" },
    { slug: "florestal-e-celulose", nome: "Florestal e Celulose" },
    { slug: "agronegocio", nome: "Agronegócio" },
    { slug: "turismo", nome: "Turismo" },
    { slug: "esporte", nome: "Esporte" },
    { slug: "policia", nome: "Polícia" },
    { slug: "saude", nome: "Saúde" },
    { slug: "emprego", nome: "Emprego" },
    { slug: "inovacao-e-tecnologia", nome: "Inovação e Tecnologia" },
    { slug: "colunas", nome: "Colunas" },
    { slug: "geral", nome: "Geral" },
    { slug: "publieditorial", nome: "Publieditorial" },
  ],
  redes: { instagram: "", facebook: "", whatsapp: "", youtube: "" },
  rodape: {
    texto: "Jornalismo local, direto ao ponto.",
    email: "",
    telefone: "",
    creditos: "Atualiza MS. Todos os direitos reservados.",
  },
  clima: { cidade: "Três Lagoas,MS", mostrarNoTopo: true },
};

export const PAGAMENTO_PADRAO: ConfigPagamento = {
  contatoNome: "",
  contatoTelefone: "",
  chavePix: "",
  favorecidoPix: "",
  links: [],
  observacoes: "",
};

export async function carregarConfig(): Promise<ConfigSite> {
  const c = await banco.obter<Partial<ConfigSite>>("config", "site").catch(() => null);
  return {
    ...CONFIG_PADRAO,
    ...(c ?? {}),
    redes: { ...CONFIG_PADRAO.redes, ...(c?.redes ?? {}) },
    rodape: { ...CONFIG_PADRAO.rodape, ...(c?.rodape ?? {}) },
    clima: { ...CONFIG_PADRAO.clima, ...(c?.clima ?? {}) },
  };
}

export async function carregarPagina(id = "inicio"): Promise<Pagina> {
  const p = await banco.obter<Pagina>("paginas", id).catch(() => null);
  return p?.blocos ? p : paginaPadrao();
}

/* Guarda as listas por 5 minutos para economizar leituras no banco. */
const memoria = new Map<string, { quando: number; itens: Materia[] }>();
const VALIDADE = 5 * 60 * 1000;

export function esquecerMaterias() {
  memoria.clear();
}

export interface BuscaMaterias {
  categoria?: string;
  limite?: number;
  antesDe?: string;
  soDestaques?: boolean;
}

export async function buscarMaterias(b: BuscaMaterias = {}): Promise<Materia[]> {
  const chave = JSON.stringify(b);
  const guardado = memoria.get(chave);
  if (guardado && Date.now() - guardado.quando < VALIDADE) return guardado.itens;
  const onde: Filtro[] = [["ativo", "==", true]];
  if (b.categoria) onde.push(["categorias", "array-contains", b.categoria]);
  if (b.soDestaques) onde.push(["destaque", "==", true]);
  if (b.antesDe) onde.push(["data", "<", b.antesDe]);
  const itens = await banco.listar<Materia>("materias", { onde, ordem: ["data", "desc"], limite: b.limite ?? 6 });
  memoria.set(chave, { quando: Date.now(), itens });
  return itens;
}

/** Manchetes: primeiro as matérias marcadas como destaque (dentro do prazo), depois as mais recentes. */
export async function buscarManchetes(categoria: string, total: number): Promise<Materia[]> {
  const hoje = hojeISO();
  const [marcadas, recentes] = await Promise.all([
    buscarMaterias({ soDestaques: true, limite: total }).catch(() => [] as Materia[]),
    buscarMaterias({ categoria: categoria || undefined, limite: total }),
  ]);
  const saida: Materia[] = [];
  for (const m of [...marcadas.filter((x) => emDestaque(x, hoje)), ...recentes]) {
    if (!saida.some((x) => x.id === m.id)) saida.push(m);
  }
  return saida.slice(0, total);
}

export async function buscarMateria(slug: string): Promise<Materia | null> {
  const r = await banco.listar<Materia>("materias", { onde: [["ativo", "==", true], ["slug", "==", slug]], limite: 1 });
  return r[0] ?? null;
}
