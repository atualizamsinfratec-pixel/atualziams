export type Papel = "dev" | "admin" | "parceiro";
export type StatusUsuario = "pendente" | "aprovado" | "recusado";

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  papel: Papel;
  status: StatusUsuario;
  criadoEm: string;
  aprovadoPor?: string;
}

export type TipoBloco =
  | "secao"
  | "titulo"
  | "texto"
  | "imagem"
  | "referencia"
  | "botao"
  | "banner"
  | "destaque"
  | "noticias"
  | "parceiros"
  | "clima"
  | "video"
  | "divisor";

export type StatusVaga = "livre" | "negociando" | "ocupado";

export interface Anuncio {
  vendavel: boolean;
  nome: string;
  preco: string;
  status: StatusVaga;
}

export interface Bloco {
  id: string;
  tipo: TipoBloco;
  /** Largura na grade de 12 colunas: 3, 4, 6, 8 ou 12. */
  largura: number;
  ativo: boolean;
  /** Datas ISO (aaaa-mm-dd) em que o bloco aparece no site. Vazio = sempre. */
  inicio?: string;
  fim?: string;
  props: Record<string, any>;
  anuncio?: Anuncio;
  filhos?: Bloco[];
}

export interface Pagina {
  blocos: Bloco[];
  atualizadoEm?: string;
  atualizadoPor?: string;
}

export interface Materia {
  id: string;
  titulo: string;
  slug: string;
  resumo: string;
  conteudoHtml: string;
  categorias: string[];
  imagem: string;
  imagemAlt?: string;
  data: string;
  ativo: boolean;
  destaque: boolean;
  /** Data ISO até quando a matéria fica marcada como destaque. Vazio = sem prazo. */
  destaqueAte?: string;
  origem?: string;
}

export interface Categoria {
  slug: string;
  nome: string;
}

export interface ItemMenu {
  rotulo: string;
  link: string;
}

export interface ConfigSite {
  nome: string;
  slogan: string;
  logoIcone: string;
  logoCompleta: string;
  menu: ItemMenu[];
  categorias: Categoria[];
  redes: { instagram: string; facebook: string; whatsapp: string; youtube: string };
  rodape: { texto: string; email: string; telefone: string; creditos: string };
  clima: { cidade: string; mostrarNoTopo: boolean };
}

export interface ConfigPagamento {
  contatoNome: string;
  contatoTelefone: string;
  chavePix: string;
  favorecidoPix: string;
  links: { rotulo: string; url: string }[];
  observacoes: string;
}

export type StatusInteresse = "pendente" | "respondido" | "aprovado" | "recusado";

export interface Interesse {
  id: string;
  blocoId: string;
  vagaNome: string;
  parceiroUid: string;
  parceiroNome: string;
  parceiroTelefone: string;
  mensagem: string;
  status: StatusInteresse;
  valor: string;
  resposta: string;
  criadoEm: string;
}

export interface Notificacao {
  id: string;
  paraUid: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

export interface Evento {
  id: string;
  uid: string;
  nome: string;
  acao: string;
  detalhe: string;
  criadoEm: string;
}

export interface Midia {
  id: string;
  url: string;
  titulo: string;
  largura?: number;
  altura?: number;
  criadoEm: string;
}

export interface Clima {
  cidade: string;
  temperatura: number;
  descricao: string;
  condicao: "sol" | "nuvens" | "chuva" | "tempestade" | "neblina" | "noite";
  umidade?: number;
  vento?: string;
  previsao: { dia: string; max: number; min: number; condicao: Clima["condicao"] }[];
}
