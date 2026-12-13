import { useEffect, useRef, useState, type ReactNode } from "react";
import { Images, LoaderCircle, Trash2, Upload } from "lucide-react";
import { banco } from "../shared/dados";
import { MODO_DEMO } from "../shared/firebase";
import type { Midia } from "../shared/types";
import { useModal } from "../shared/ui/Modal";
import { cx } from "../shared/util";
import { autenticacao } from "../auth";

export function Campo({ rotulo, dica, children }: { rotulo: string; dica?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{rotulo}</span>
      {children}
      {dica && <span className="text-xs text-suave">{dica}</span>}
    </label>
  );
}

export function Alternador({ ligado, aoMudar, rotulo }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} onClick={() => aoMudar(!ligado)} className={cx("relative h-6 w-11 shrink-0 rounded-full transition-colors", ligado ? "bg-marca" : "bg-linha")}>
      <span className={cx("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", ligado && "translate-x-5")} />
    </button>
  );
}

export function LinhaAlternador(p: { rotulo: string; dica?: string; ligado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-fundo px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{p.rotulo}</p>
        {p.dica && <p className="text-xs text-suave">{p.dica}</p>}
      </div>
      <Alternador ligado={p.ligado} aoMudar={p.aoMudar} rotulo={p.rotulo} />
    </div>
  );
}

export function Opcoes<T extends string | number>({ valor, opcoes, aoMudar, rotulo }: { valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex flex-wrap gap-1.5">
      {opcoes.map(([v, r]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={valor === v} onClick={() => aoMudar(v)} className={cx("rounded-full border px-3 py-1.5 text-sm font-semibold transition", valor === v ? "border-marca bg-marca text-white" : "border-linha bg-cartao text-tinta hover:border-marca/50")}>
          {r}
        </button>
      ))}
    </div>
  );
}

/** Reduz a foto no navegador (usado só no modo demonstração, que não envia nada para a nuvem). */
function reduzir(arquivo: File): Promise<string> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, 1000 / Math.max(img.width, img.height));
      const tela = document.createElement("canvas");
      tela.width = Math.round(img.width * escala);
      tela.height = Math.round(img.height * escala);
      tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
      ok(tela.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = falha;
    img.src = URL.createObjectURL(arquivo);
  });
}

export async function enviarImagem(arquivo: File): Promise<string> {
  let url: string;
  if (MODO_DEMO) {
    url = await reduzir(arquivo);
  } else {
    const r = await fetch("/api/cloudinary-assinatura", { method: "POST", headers: { Authorization: "Bearer " + (await autenticacao.token()) } });
    if (!r.ok) throw new Error("assinatura");
    const a = (await r.json()) as { nuvem: string; chave: string; timestamp: number; assinatura: string; pasta: string };
    const corpo = new FormData();
    corpo.append("file", arquivo);
    corpo.append("api_key", a.chave);
    corpo.append("timestamp", String(a.timestamp));
    corpo.append("signature", a.assinatura);
    corpo.append("folder", a.pasta);
    const envio = await fetch(`https://api.cloudinary.com/v1_1/${a.nuvem}/image/upload`, { method: "POST", body: corpo });
    if (!envio.ok) throw new Error("envio");
    url = ((await envio.json()) as { secure_url: string }).secure_url;
  }
  await banco.adicionar("midias", { url, titulo: arquivo.name, criadoEm: new Date().toISOString() }).catch(() => {});
  return url;
}

export function CampoImagem({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (v: string) => void }) {
  const modal = useModal();
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [sobre, setSobre] = useState(false);

  const enviar = async (arquivo?: File | null) => {
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return modal.aviso("erro", "Arquivo não aceito", "Escolha um arquivo de imagem (JPG, PNG, GIF ou WebP).");
    if (arquivo.size > 10 * 1024 * 1024) return modal.aviso("erro", "Imagem muito grande", "A imagem precisa ter no máximo 10 MB.");
    setEnviando(true);
    try {
      aoMudar(await enviarImagem(arquivo));
    } catch {
      modal.aviso("erro", "Imagem não enviada", "Não foi possível enviar a imagem agora. Tente novamente em instantes.");
    }
    setEnviando(false);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{rotulo}</span>
      <div
        onDragOver={(e) => (e.preventDefault(), setSobre(true))}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => (e.preventDefault(), setSobre(false), void enviar(e.dataTransfer.files[0]))}
        className={cx("flex items-center gap-3 rounded-2xl border border-dashed p-3 transition", sobre ? "border-marca bg-marca-clara" : "border-linha bg-fundo")}
      >
        {valor ? <img src={valor} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-linha/70 text-suave"><Images className="size-6" /></div>}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={enviando} onClick={() => entrada.current?.click()} className="botao botao-marca px-3 py-1.5 text-sm">
              {enviando ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />} Enviar imagem
            </button>
            <button type="button" onClick={() => modal.abrir({ titulo: "Biblioteca de imagens", largura: "grande", conteudo: <Biblioteca aoEscolher={aoMudar} /> })} className="botao botao-claro px-3 py-1.5 text-sm">
              <Images className="size-4" /> Biblioteca
            </button>
            {valor && (
              <button type="button" onClick={() => aoMudar("")} aria-label={`Remover ${rotulo.toLowerCase()}`} className="botao botao-claro px-2.5 py-1.5 text-sm text-alerta">
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
          <input className="campo py-1.5 text-xs" placeholder="ou cole o endereço (link) da imagem" aria-label={`${rotulo}: endereço da imagem`} value={valor.startsWith("data:") ? "" : valor} onChange={(e) => aoMudar(e.target.value)} />
        </div>
        <input ref={entrada} type="file" accept="image/*" hidden onChange={(e) => (void enviar(e.target.files?.[0]), (e.target.value = ""))} />
      </div>
    </div>
  );
}

export function Biblioteca({ aoEscolher }: { aoEscolher: (url: string) => void }) {
  const modal = useModal();
  const [itens, setItens] = useState<Midia[] | null>(null);
  useEffect(() => {
    banco.listar<Midia>("midias", { ordem: ["criadoEm", "desc"], limite: 120 }).then(setItens).catch(() => setItens([]));
  }, []);
  if (!itens) return <div className="flex justify-center py-10 text-marca"><LoaderCircle className="size-6 animate-spin" /></div>;
  if (itens.length === 0) return <p className="py-8 text-center text-sm text-suave">Nenhuma imagem guardada ainda. Envie uma imagem ou importe o backup em Sistema.</p>;
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {itens.map((m) => (
        <li key={m.id}>
          <button onClick={() => (aoEscolher(m.url), modal.voltar())} className="group block w-full overflow-hidden rounded-xl border border-linha transition hover:border-marca" aria-label={`Usar imagem ${m.titulo}`}>
            <img src={m.url} alt="" loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Cartao({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-3xl bg-cartao p-5 shadow-cartao sm:p-6", className)}>{children}</section>;
}

export function Selo({ cor, children }: { cor: "verde" | "amarelo" | "vermelho" | "cinza"; children: ReactNode }) {
  const cores = { verde: "bg-marca-clara text-marca-forte", amarelo: "bg-aviso-clara text-aviso", vermelho: "bg-alerta-clara text-alerta", cinza: "bg-fundo text-suave" };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", cores[cor])}>{children}</span>;
}
