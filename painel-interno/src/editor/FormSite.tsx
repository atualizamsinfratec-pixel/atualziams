import { useState } from "react";
import { ArrowDown, ArrowUp, LoaderCircle, Plus, Trash2 } from "lucide-react";
import type { ConfigSite } from "../shared/types";
import { banco } from "../shared/dados";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { Campo, CampoImagem, LinhaAlternador } from "../componentes/Campos";

type Parte = "cabecalho" | "rodape" | "identidade";

/** Formulário do cabeçalho, do rodapé ou da identidade do site. Salva direto no banco. */
export function FormSite({ parte, config, aoSalvar, noModal }: { parte: Parte; config: ConfigSite; aoSalvar: (c: ConfigSite) => void; noModal?: boolean }) {
  const modal = useModal();
  const [c, setC] = useState<ConfigSite>(config);
  const [ocupado, setOcupado] = useState(false);

  const salvar = async () => {
    setOcupado(true);
    try {
      const limpo = { ...c, menu: c.menu.filter((m) => m.rotulo.trim()) };
      await banco.salvar("config", "site", limpo);
      aoSalvar(limpo);
      if (noModal) modal.fechar();
      modal.aviso("sucesso", "Alterações salvas", "O site público já mostra as novas informações.");
    } catch (e) {
      modal.aviso("erro", "Não foi possível salvar", mensagemAmigavel(e));
    }
    setOcupado(false);
  };
  const menu = (i: number, campo: "rotulo" | "link", v: string) => setC({ ...c, menu: c.menu.map((m, j) => (j === i ? { ...m, [campo]: v } : m)) });
  const trocar = (i: number, j: number) => {
    if (j < 0 || j >= c.menu.length) return;
    const m = [...c.menu];
    [m[i], m[j]] = [m[j]!, m[i]!];
    setC({ ...c, menu: m });
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), void salvar())}>
      {parte === "identidade" && (
        <>
          <Campo rotulo="Nome do site"><input className="campo" required maxLength={60} value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} /></Campo>
          <Campo rotulo="Frase de apresentação"><input className="campo" maxLength={120} value={c.slogan} onChange={(e) => setC({ ...c, slogan: e.target.value })} /></Campo>
        </>
      )}
      {parte === "cabecalho" && (
        <>
          <CampoImagem rotulo="Logo do topo (só o ícone)" valor={c.logoIcone} aoMudar={(logoIcone) => setC({ ...c, logoIcone })} />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Itens do menu</span>
            {c.menu.map((m, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] items-center gap-2">
                <input className="campo py-2 text-sm" aria-label={`Nome do item ${i + 1}`} placeholder="Nome" maxLength={30} value={m.rotulo} onChange={(e) => menu(i, "rotulo", e.target.value)} />
                <select className="campo py-2 text-sm" aria-label={`Destino do item ${i + 1}`} value={m.link} onChange={(e) => menu(i, "link", e.target.value)}>
                  <option value="/">Página inicial</option>
                  {c.categorias.map((cat) => <option key={cat.slug} value={`/categoria/${cat.slug}`}>Editoria: {cat.nome}</option>)}
                  {!m.link.startsWith("/") && <option value={m.link}>{m.link}</option>}
                </select>
                <span className="flex">
                  <button type="button" aria-label={`Subir item ${i + 1}`} onClick={() => trocar(i, i - 1)} className="flex size-8 items-center justify-center rounded-full hover:bg-fundo"><ArrowUp className="size-4" /></button>
                  <button type="button" aria-label={`Descer item ${i + 1}`} onClick={() => trocar(i, i + 1)} className="flex size-8 items-center justify-center rounded-full hover:bg-fundo"><ArrowDown className="size-4" /></button>
                  <button type="button" aria-label={`Remover item ${i + 1}`} onClick={() => setC({ ...c, menu: c.menu.filter((_, j) => j !== i) })} className="flex size-8 items-center justify-center rounded-full text-alerta hover:bg-fundo"><Trash2 className="size-4" /></button>
                </span>
              </div>
            ))}
            <button type="button" onClick={() => setC({ ...c, menu: [...c.menu, { rotulo: "", link: "/" }] })} className="botao botao-claro self-start px-3 py-1.5 text-sm"><Plus className="size-4" /> Adicionar item</button>
          </div>
          <Campo rotulo="Cidade da previsão do tempo" dica="Exemplo: Três Lagoas,MS"><input className="campo" maxLength={60} value={c.clima.cidade} onChange={(e) => setC({ ...c, clima: { ...c.clima, cidade: e.target.value } })} /></Campo>
          <LinhaAlternador rotulo="Mostrar o tempo no topo do site" ligado={c.clima.mostrarNoTopo} aoMudar={(mostrarNoTopo) => setC({ ...c, clima: { ...c.clima, mostrarNoTopo } })} />
        </>
      )}
      {parte === "rodape" && (
        <>
          <CampoImagem rotulo="Logo do rodapé (ícone com o nome)" valor={c.logoCompleta} aoMudar={(logoCompleta) => setC({ ...c, logoCompleta })} />
          <Campo rotulo="Texto curto"><input className="campo" maxLength={160} value={c.rodape.texto} onChange={(e) => setC({ ...c, rodape: { ...c.rodape, texto: e.target.value } })} /></Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Telefone"><input className="campo" maxLength={30} value={c.rodape.telefone} onChange={(e) => setC({ ...c, rodape: { ...c.rodape, telefone: e.target.value } })} /></Campo>
            <Campo rotulo="E-mail"><input className="campo" type="email" maxLength={80} value={c.rodape.email} onChange={(e) => setC({ ...c, rodape: { ...c.rodape, email: e.target.value } })} /></Campo>
            <Campo rotulo="Instagram (link)"><input className="campo" value={c.redes.instagram} onChange={(e) => setC({ ...c, redes: { ...c.redes, instagram: e.target.value } })} placeholder="https://instagram.com/..." /></Campo>
            <Campo rotulo="Facebook (link)"><input className="campo" value={c.redes.facebook} onChange={(e) => setC({ ...c, redes: { ...c.redes, facebook: e.target.value } })} placeholder="https://facebook.com/..." /></Campo>
            <Campo rotulo="YouTube (link)"><input className="campo" value={c.redes.youtube} onChange={(e) => setC({ ...c, redes: { ...c.redes, youtube: e.target.value } })} placeholder="https://youtube.com/..." /></Campo>
            <Campo rotulo="WhatsApp do site (número)" dica="Usado no botão “Anuncie aqui”."><input className="campo" type="tel" value={c.redes.whatsapp} onChange={(e) => setC({ ...c, redes: { ...c.redes, whatsapp: e.target.value } })} placeholder="(67) 99999-0000" /></Campo>
          </div>
          <Campo rotulo="Linha de direitos autorais"><input className="campo" maxLength={120} value={c.rodape.creditos} onChange={(e) => setC({ ...c, rodape: { ...c.rodape, creditos: e.target.value } })} /></Campo>
        </>
      )}
      <button className="botao botao-marca self-end" disabled={ocupado}>{ocupado && <LoaderCircle className="size-4 animate-spin" />} Salvar</button>
    </form>
  );
}
