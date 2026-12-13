import { useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Clock, LoaderCircle, LogOut, MessageCircle, ShieldCheck, UserX } from "lucide-react";
import { autenticacao } from "../auth";
import { criarPerfil, sistemaSemDono, useSessao } from "../sessao";
import { banco } from "../shared/dados";
import { MODO_DEMO } from "../shared/firebase";
import { mensagemAmigavel } from "../shared/mensagens";
import { useModal } from "../shared/ui/Modal";
import { linkWhatsApp, soDigitos } from "../shared/util";
import { Campo, Opcoes } from "../componentes/Campos";

function Moldura({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-fundo px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src="/logo-icone.png" alt="Atualiza MS" className="size-14" />
          <h1 className="text-2xl font-extrabold">{titulo}</h1>
          <p className="text-sm text-suave">{texto}</p>
        </div>
        <div className="rounded-3xl bg-cartao p-6 shadow-cartao">{children}</div>
        {MODO_DEMO && <p className="mt-4 rounded-2xl bg-aviso-clara px-4 py-3 text-center text-xs text-aviso">Modo demonstração: os dados ficam só neste navegador. Preencha o arquivo .env para ligar ao Firebase.</p>}
      </motion.div>
    </div>
  );
}

export function TelaEntrar() {
  const modal = useModal();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const executar = async (acao: () => Promise<void>) => {
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      modal.aviso("erro", "Não foi possível entrar", mensagemAmigavel(e));
    }
    setOcupado(false);
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    void executar(() => (modo === "entrar" ? autenticacao.entrarEmail(email.trim(), senha) : autenticacao.cadastrarEmail(email.trim(), senha)));
  };
  const esqueci = () => {
    if (!email.trim()) return modal.aviso("info", "Informe seu e-mail", "Digite seu e-mail no campo acima e toque de novo em “Esqueci minha senha”.");
    void autenticacao
      .redefinirSenha(email.trim())
      .then(() => modal.aviso("sucesso", "Verifique seu e-mail", "Se existir uma conta com este e-mail, você receberá um link para criar uma nova senha."))
      .catch((e) => modal.aviso("erro", "Não foi possível enviar", mensagemAmigavel(e)));
  };

  return (
    <Moldura titulo="Painel Atualiza MS" texto="Entre para gerenciar o site, as notícias e os espaços de publicidade.">
      <div className="mb-5">
        <Opcoes rotulo="Tipo de acesso" valor={modo} aoMudar={setModo} opcoes={[["entrar", "Já tenho conta"], ["criar", "Criar conta"]]} />
      </div>
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <Campo rotulo="E-mail">
          <input className="campo" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
        </Campo>
        <Campo rotulo="Senha" dica={modo === "criar" ? "Use pelo menos 6 caracteres." : undefined}>
          <input className="campo" type="password" required minLength={6} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Campo>
        <button className="botao botao-marca" disabled={ocupado}>
          {ocupado && <LoaderCircle className="size-4 animate-spin" />} {modo === "entrar" ? "Entrar" : "Criar conta"}
        </button>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs text-suave before:h-px before:flex-1 before:bg-linha after:h-px after:flex-1 after:bg-linha">ou</div>
      <button onClick={() => void executar(autenticacao.entrarGoogle)} disabled={ocupado} className="botao botao-claro w-full">
        <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Continuar com o Google
      </button>
      {modo === "entrar" && (
        <button onClick={esqueci} className="mt-4 w-full text-center text-sm font-semibold text-marca-forte hover:underline">
          Esqueci minha senha
        </button>
      )}
    </Moldura>
  );
}

export function TelaCompletarCadastro() {
  const { conta } = useSessao();
  const modal = useModal();
  const [primeiro, setPrimeiro] = useState<boolean | null>(null);
  const [nome, setNome] = useState(conta?.nome ?? "");
  const [telefone, setTelefone] = useState("");
  const [papel, setPapel] = useState<"admin" | "parceiro">("parceiro");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    sistemaSemDono().then(setPrimeiro).catch(() => setPrimeiro(false));
  }, []);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (soDigitos(telefone).length < 10) return modal.aviso("info", "Confira o telefone", "Informe o número com DDD, por exemplo (67) 99999-0000.");
    setOcupado(true);
    try {
      await criarPerfil(conta!, { nome, telefone, papel });
    } catch (erro) {
      modal.aviso("erro", "Cadastro não concluído", mensagemAmigavel(erro));
    }
    setOcupado(false);
  };

  return (
    <Moldura titulo="Complete seu cadastro" texto="Esses dados aparecem para quem vai liberar seu acesso e nas conversas pelo WhatsApp.">
      {primeiro && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl bg-marca-clara px-4 py-3 text-sm text-marca-forte">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" /> Você é a primeira pessoa a entrar. Esta conta será a do administrador geral do sistema.
        </p>
      )}
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <Campo rotulo="Nome completo">
          <input className="campo" required minLength={3} maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
        </Campo>
        <Campo rotulo="Telefone (WhatsApp)">
          <input className="campo" type="tel" required maxLength={20} value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(67) 99999-0000" />
        </Campo>
        {primeiro === false && (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Como você vai usar o painel?</span>
            <Opcoes rotulo="Tipo de conta" valor={papel} aoMudar={setPapel} opcoes={[["parceiro", "Sou parceiro / anunciante"], ["admin", "Administro o site"]]} />
          </div>
        )}
        <button className="botao botao-marca" disabled={ocupado || primeiro === null}>
          {ocupado && <LoaderCircle className="size-4 animate-spin" />} Concluir cadastro
        </button>
        <button type="button" onClick={() => void autenticacao.sair()} className="text-center text-sm font-semibold text-suave hover:text-tinta">
          Sair
        </button>
      </form>
    </Moldura>
  );
}

export function TelaAguardando() {
  const { usuario } = useSessao();
  const [contato, setContato] = useState<{ nome: string; telefone: string } | null>(null);
  const recusado = usuario?.status === "recusado";

  useEffect(() => {
    const ordem = usuario?.papel === "admin" ? ["dev"] : ["admin", "dev"];
    void (async () => {
      for (const id of ordem) {
        const c = await banco.obter<{ nome: string; telefone: string }>("contatos", id).catch(() => null);
        if (c?.telefone) return setContato(c);
      }
    })();
  }, [usuario?.papel]);

  return (
    <Moldura titulo={recusado ? "Acesso não liberado" : "Aguardando liberação"} texto={recusado ? "Seu pedido de acesso não foi aprovado." : "Seu cadastro foi recebido. Assim que for liberado, esta tela muda sozinha."}>
      <div className="flex flex-col items-center gap-4 text-center">
        <span className={`flex size-14 items-center justify-center rounded-full ${recusado ? "bg-alerta-clara text-alerta" : "bg-aviso-clara text-aviso"}`}>{recusado ? <UserX className="size-7" /> : <Clock className="size-7" />}</span>
        <p className="text-sm text-suave">
          {usuario?.nome}, {recusado ? "se achar que houve engano, fale com o responsável." : "se quiser agilizar, avise o responsável pelo WhatsApp."}
        </p>
        {contato && (
          <a className="botao botao-marca w-full" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(contato.telefone, `Olá, ${contato.nome}! Sou ${usuario?.nome} e me cadastrei no painel do Atualiza MS. Pode liberar meu acesso?`)}>
            <MessageCircle className="size-4" /> Falar com {contato.nome.split(" ")[0]}
          </a>
        )}
        <button onClick={() => void autenticacao.sair()} className="botao botao-claro w-full">
          <LogOut className="size-4" /> Sair
        </button>
      </div>
    </Moldura>
  );
}
