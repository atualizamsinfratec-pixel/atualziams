import { useState } from "react";
import { CloudSun, Handshake, Heading, Image, LayoutGrid, Megaphone, Minus, MousePointerClick, Pencil, CirclePlay, Plus, Quote, SquareDashed, Star, Trash2, Type } from "lucide-react";
import type { Bloco, ConfigSite, TipoBloco } from "../shared/types";
import { PADROES } from "../shared/arvore";
import { useModal } from "../shared/ui/Modal";
import { Campo, CampoImagem, LinhaAlternador, Opcoes } from "../componentes/Campos";

export const ICONES: Record<TipoBloco, typeof Type> = {
  secao: SquareDashed, titulo: Heading, texto: Type, imagem: Image, referencia: Quote, botao: MousePointerClick, banner: Megaphone,
  destaque: Star, noticias: LayoutGrid, parceiros: Handshake, clima: CloudSun, video: CirclePlay, divisor: Minus,
};

type Def =
  | { chave: string; rotulo: string; tipo: "texto" | "area" | "imagem" | "categoria" | "simnao" | "itens"; dica?: string }
  | { chave: string; rotulo: string; tipo: "numero"; min: number; max: number; dica?: string }
  | { chave: string; rotulo: string; tipo: "opcoes"; opcoes: [string | number, string][]; dica?: string };

const ALINHAMENTO: Def = { chave: "alinhamento", rotulo: "Alinhamento", tipo: "opcoes", opcoes: [["esquerda", "Esquerda"], ["centro", "Centro"], ["direita", "Direita"]] };
const LINK: Def = { chave: "link", rotulo: "Link ao clicar (opcional)", tipo: "texto", dica: "Cole o endereço completo, começando com https://" };

const CAMPOS: Record<TipoBloco, Def[]> = {
  secao: [
    { chave: "titulo", rotulo: "Título do bloco (opcional)", tipo: "texto" },
    { chave: "fundo", rotulo: "Fundo", tipo: "opcoes", opcoes: [["nenhum", "Sem fundo"], ["suave", "Verde suave"], ["cartao", "Cartão branco"]] },
  ],
  titulo: [{ chave: "texto", rotulo: "Texto do título", tipo: "texto" }, { chave: "tamanho", rotulo: "Tamanho", tipo: "opcoes", opcoes: [["pequeno", "Pequeno"], ["medio", "Médio"], ["grande", "Grande"]] }, ALINHAMENTO],
  texto: [{ chave: "texto", rotulo: "Texto", tipo: "area" }, { chave: "tamanho", rotulo: "Tamanho", tipo: "opcoes", opcoes: [["pequeno", "Pequeno"], ["normal", "Normal"], ["grande", "Grande"]] }, ALINHAMENTO],
  imagem: [
    { chave: "url", rotulo: "Imagem", tipo: "imagem" },
    { chave: "alt", rotulo: "Descrição da imagem", tipo: "texto", dica: "Ajuda quem usa leitor de tela e o Google." },
    { chave: "legenda", rotulo: "Legenda (opcional)", tipo: "texto" },
    LINK,
    { chave: "proporcao", rotulo: "Formato", tipo: "opcoes", opcoes: [["16/9", "Paisagem"], ["4/3", "Clássico"], ["1/1", "Quadrado"], ["3/4", "Retrato"], ["livre", "Original"]] },
  ],
  referencia: [{ chave: "texto", rotulo: "Texto da referência", tipo: "texto" }, LINK],
  botao: [{ chave: "texto", rotulo: "Texto do botão", tipo: "texto" }, { ...LINK, rotulo: "Link do botão" }, { chave: "estilo", rotulo: "Estilo", tipo: "opcoes", opcoes: [["cheio", "Verde"], ["contorno", "Contorno"]] }, ALINHAMENTO],
  banner: [
    { chave: "url", rotulo: "Imagem do banner", tipo: "imagem" },
    { ...LINK, rotulo: "Link do anunciante (opcional)" },
    { chave: "alt", rotulo: "Nome do anunciante", tipo: "texto" },
    { chave: "formato", rotulo: "Formato do espaço vazio", tipo: "opcoes", opcoes: [["largo", "Faixa larga"], ["medio", "Médio"], ["quadrado", "Quadrado"], ["alto", "Vertical"]] },
  ],
  destaque: [
    { chave: "categoria", rotulo: "Editoria da manchete", tipo: "categoria", dica: "As notícias marcadas com a estrela de destaque aparecem primeiro." },
    { chave: "estilo", rotulo: "Aparência", tipo: "opcoes", opcoes: [["texto", "Título grande com chamadas abaixo"], ["foto", "Foto grande com chamadas ao lado"]] },
    { chave: "laterais", rotulo: "Quantidade de chamadas", tipo: "numero", min: 0, max: 6 },
  ],
  noticias: [
    { chave: "titulo", rotulo: "Título do quadro", tipo: "texto" },
    { chave: "categoria", rotulo: "Editoria", tipo: "categoria" },
    { chave: "quantidade", rotulo: "Quantidade de notícias", tipo: "numero", min: 1, max: 12 },
    { chave: "estilo", rotulo: "Aparência", tipo: "opcoes", opcoes: [["cartao", "Cartões com foto"], ["compacto", "Foto ao lado do título"], ["lista", "Lista compacta"]] },
    { chave: "colunas", rotulo: "Cartões por linha", tipo: "opcoes", opcoes: [[2, "2"], [3, "3"], [4, "4"]] },
  ],
  parceiros: [{ chave: "titulo", rotulo: "Título da faixa", tipo: "texto" }, { chave: "itens", rotulo: "Parceiros e colunistas", tipo: "itens" }],
  clima: [{ chave: "cidade", rotulo: "Cidade", tipo: "texto", dica: "Exemplo: Três Lagoas,MS. Em branco usa a cidade padrão do site." }],
  video: [{ chave: "titulo", rotulo: "Título (opcional)", tipo: "texto" }, { chave: "url", rotulo: "Link do vídeo no YouTube", tipo: "texto" }],
  divisor: [{ chave: "linha", rotulo: "Mostrar linha", tipo: "simnao" }, { chave: "altura", rotulo: "Espaço", tipo: "opcoes", opcoes: [["pequeno", "Pequeno"], ["medio", "Médio"], ["grande", "Grande"]] }],
};

export const LARGURAS: [number, string][] = [[12, "Inteira"], [8, "2/3"], [6, "Metade"], [4, "1/3"], [3, "1/4"]];

interface Item { nome: string; funcao?: string; imagem?: string; link?: string }

function FormItem({ item, aoSalvar }: { item: Item; aoSalvar: (i: Item) => void }) {
  const modal = useModal();
  const [v, setV] = useState<Item>(item);
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), aoSalvar(v), modal.voltar())}>
      <Campo rotulo="Nome"><input className="campo" required maxLength={60} value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} /></Campo>
      <Campo rotulo="Função ou coluna (opcional)"><input className="campo" maxLength={60} value={v.funcao ?? ""} onChange={(e) => setV({ ...v, funcao: e.target.value })} /></Campo>
      <CampoImagem rotulo="Foto ou logotipo" valor={v.imagem ?? ""} aoMudar={(imagem) => setV({ ...v, imagem })} />
      <Campo rotulo="Link ao clicar (opcional)"><input className="campo" value={v.link ?? ""} onChange={(e) => setV({ ...v, link: e.target.value })} placeholder="https://" /></Campo>
      <button className="botao botao-marca self-end">Salvar</button>
    </form>
  );
}

function ListaItens({ itens, aoMudar }: { itens: Item[]; aoMudar: (i: Item[]) => void }) {
  const modal = useModal();
  const abrir = (indice: number | null) =>
    modal.abrir({
      titulo: indice === null ? "Novo parceiro" : "Editar parceiro",
      conteudo: <FormItem item={indice === null ? { nome: "" } : itens[indice]!} aoSalvar={(novo) => aoMudar(indice === null ? [...itens, novo] : itens.map((x, i) => (i === indice ? novo : x)))} />,
    });
  return (
    <div className="flex flex-col gap-2">
      {itens.map((it, i) => (
        <div key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-fundo px-3 py-2">
          {it.imagem ? <img src={it.imagem} alt="" className="size-9 rounded-full object-cover" /> : <span className="size-9 rounded-full bg-linha" />}
          <span className="truncate text-sm font-semibold">{it.nome}</span>
          <span className="flex gap-1">
            <button type="button" onClick={() => abrir(i)} aria-label={`Editar ${it.nome}`} className="flex size-8 items-center justify-center rounded-full hover:bg-cartao"><Pencil className="size-4" /></button>
            <button type="button" onClick={() => aoMudar(itens.filter((_, j) => j !== i))} aria-label={`Remover ${it.nome}`} className="flex size-8 items-center justify-center rounded-full text-alerta hover:bg-cartao"><Trash2 className="size-4" /></button>
          </span>
        </div>
      ))}
      <button type="button" onClick={() => abrir(null)} className="botao botao-claro self-start px-3 py-1.5 text-sm"><Plus className="size-4" /> Adicionar parceiro</button>
    </div>
  );
}

export function FormBloco({ bloco, config, aoAplicar }: { bloco: Bloco; config: ConfigSite; aoAplicar: (b: Bloco) => void }) {
  const modal = useModal();
  const [b, setB] = useState<Bloco>(bloco);
  const p = (chave: string, valor: unknown) => setB((x) => ({ ...x, props: { ...x.props, [chave]: valor } }));
  const anuncio = b.anuncio ?? { vendavel: false, nome: PADROES[b.tipo].rotulo, preco: "", status: "livre" as const };

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => (e.preventDefault(), aoAplicar(b), modal.fechar())}>
      <div className="flex flex-col gap-4">
        {CAMPOS[b.tipo].map((c) => {
          const v = b.props[c.chave];
          if (c.tipo === "imagem") return <CampoImagem key={c.chave} rotulo={c.rotulo} valor={v ?? ""} aoMudar={(x) => p(c.chave, x)} />;
          if (c.tipo === "simnao") return <LinhaAlternador key={c.chave} rotulo={c.rotulo} ligado={!!v} aoMudar={(x) => p(c.chave, x)} />;
          if (c.tipo === "itens") return <div key={c.chave} className="flex flex-col gap-1.5"><span className="text-sm font-semibold">{c.rotulo}</span><ListaItens itens={v ?? []} aoMudar={(x) => p(c.chave, x)} /></div>;
          if (c.tipo === "opcoes") return <div key={c.chave} className="flex flex-col gap-1.5"><span className="text-sm font-semibold">{c.rotulo}</span><Opcoes rotulo={c.rotulo} valor={v} opcoes={c.opcoes} aoMudar={(x) => p(c.chave, x)} /></div>;
          return (
            <Campo key={c.chave} rotulo={c.rotulo} dica={c.dica}>
              {c.tipo === "area" ? (
                <textarea className="campo min-h-32" value={v ?? ""} onChange={(e) => p(c.chave, e.target.value)} />
              ) : c.tipo === "categoria" ? (
                <select className="campo" value={v ?? ""} onChange={(e) => p(c.chave, e.target.value)}>
                  <option value="">Todas as editorias</option>
                  {config.categorias.map((cat) => <option key={cat.slug} value={cat.slug}>{cat.nome}</option>)}
                </select>
              ) : c.tipo === "numero" ? (
                <input className="campo" type="number" min={c.min} max={c.max} value={v ?? c.min} onChange={(e) => p(c.chave, Math.max(c.min, Math.min(c.max, Number(e.target.value) || c.min)))} />
              ) : (
                <input className="campo" value={v ?? ""} onChange={(e) => p(c.chave, e.target.value)} />
              )}
            </Campo>
          );
        })}
      </div>

      <fieldset className="flex flex-col gap-3 border-t border-linha pt-5">
        <legend className="sr-only">Exibição</legend>
        <h3 className="text-xs font-bold uppercase tracking-wider text-suave">Exibição no site</h3>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Largura na página</span>
          <Opcoes rotulo="Largura na página" valor={b.largura} opcoes={LARGURAS} aoMudar={(largura) => setB({ ...b, largura })} />
        </div>
        <LinhaAlternador rotulo="Mostrar no site" dica="Desligado, o bloco fica guardado mas ninguém vê." ligado={b.ativo} aoMudar={(ativo) => setB({ ...b, ativo })} />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Aparece a partir de"><input className="campo" type="date" value={b.inicio ?? ""} onChange={(e) => setB({ ...b, inicio: e.target.value })} /></Campo>
          <Campo rotulo="Some depois de"><input className="campo" type="date" value={b.fim ?? ""} onChange={(e) => setB({ ...b, fim: e.target.value })} /></Campo>
        </div>
        <p className="text-xs text-suave">Deixe as datas em branco para o bloco aparecer sempre.</p>
      </fieldset>

      <fieldset className="flex flex-col gap-3 border-t border-linha pt-5">
        <legend className="sr-only">Publicidade</legend>
        <h3 className="text-xs font-bold uppercase tracking-wider text-suave">Espaço para parceiros</h3>
        <LinhaAlternador rotulo="Oferecer este espaço aos parceiros" dica="Os parceiros veem o espaço destacado e podem pedir a vaga." ligado={anuncio.vendavel} aoMudar={(vendavel) => setB({ ...b, anuncio: { ...anuncio, vendavel } })} />
        {anuncio.vendavel && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Nome da vaga"><input className="campo" maxLength={60} value={anuncio.nome} onChange={(e) => setB({ ...b, anuncio: { ...anuncio, nome: e.target.value } })} /></Campo>
              <Campo rotulo="Valor (opcional)"><input className="campo" maxLength={40} value={anuncio.preco} onChange={(e) => setB({ ...b, anuncio: { ...anuncio, preco: e.target.value } })} placeholder="R$ 500 por mês" /></Campo>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Situação da vaga</span>
              <Opcoes rotulo="Situação da vaga" valor={anuncio.status} opcoes={[["livre", "Livre"], ["negociando", "Em negociação"], ["ocupado", "Ocupada"]]} aoMudar={(status) => setB({ ...b, anuncio: { ...anuncio, status } })} />
            </div>
          </>
        )}
      </fieldset>

      <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 border-t border-linha bg-cartao px-5 py-4">
        <button type="button" className="botao botao-claro" onClick={modal.fechar}>Cancelar</button>
        <button className="botao botao-marca">Aplicar</button>
      </div>
    </form>
  );
}

export function SeletorBloco({ aoEscolher }: { aoEscolher: (t: TipoBloco) => void }) {
  const tipos = Object.keys(PADROES) as TipoBloco[];
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {tipos.map((t) => {
        const I = ICONES[t];
        return (
          <li key={t}>
            <button onClick={() => aoEscolher(t)} className="flex w-full items-start gap-3 rounded-2xl border border-linha p-3 text-left transition hover:border-marca hover:bg-marca-clara/60">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-clara text-marca-forte"><I className="size-5" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{PADROES[t].rotulo}</span>
                <span className="block text-xs leading-snug text-suave">{PADROES[t].descricao}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
