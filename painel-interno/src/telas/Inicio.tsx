import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Megaphone, Newspaper, PanelsTopLeft, Users } from "lucide-react";
import { banco } from "../shared/dados";
import type { Interesse, Usuario } from "../shared/types";
import { useSessao } from "../sessao";
import { Cartao } from "../componentes/Campos";
import { Pagina } from "../Casca";

export function TelaInicio() {
  const { usuario, ehAdmin, ehDev } = useSessao();
  const [materias, setMaterias] = useState<number | null>(null);
  const [pedidos, setPedidos] = useState<Interesse[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  useEffect(() => {
    if (!usuario) return;
    const parar: (() => void)[] = [];
    if (ehAdmin) {
      banco.contar("materias").then(setMaterias).catch(() => setMaterias(null));
      parar.push(banco.observar<Interesse>("interesses", { onde: [["status", "==", "pendente"]] }, setPedidos));
      parar.push(banco.observar<Usuario>("usuarios", { onde: [["status", "==", "pendente"]] }, setUsuarios));
    } else {
      parar.push(banco.observar<Interesse>("interesses", { onde: [["parceiroUid", "==", usuario.id]], ordem: ["criadoEm", "desc"] }, setPedidos));
    }
    return () => parar.forEach((f) => f());
  }, [usuario?.id, ehAdmin]);

  const aguardando = usuarios.filter((u) => ehDev || u.papel === "parceiro");
  const atalhos = ehAdmin
    ? [
        { para: "/site", icone: PanelsTopLeft, titulo: "Ver e editar o site", texto: "Mude a página inicial olhando para ela, como os leitores veem." },
        { para: "/noticias", icone: Newspaper, titulo: "Notícias", texto: materias === null ? "Publique, destaque e desative matérias." : `${materias.toLocaleString("pt-BR")} matérias guardadas.` },
        { para: "/anuncios", icone: Megaphone, titulo: "Publicidade", texto: pedidos.length ? `${pedidos.length} pedido(s) de parceiro aguardando resposta.` : "Nenhum pedido aguardando resposta." , alerta: pedidos.length > 0 },
        { para: "/usuarios", icone: Users, titulo: "Usuários", texto: aguardando.length ? `${aguardando.length} cadastro(s) aguardando liberação.` : "Nenhum cadastro aguardando liberação.", alerta: aguardando.length > 0 },
      ]
    : [
        { para: "/site", icone: PanelsTopLeft, titulo: "Ver o site", texto: "Navegue pelo site e escolha o espaço para a sua marca." },
        { para: "/anuncios", icone: Megaphone, titulo: "Meus pedidos", texto: pedidos.length ? `Você tem ${pedidos.length} pedido(s) de espaço.` : "Você ainda não pediu nenhum espaço." },
      ];

  return (
    <Pagina titulo={`Olá, ${usuario?.nome.split(" ")[0] ?? ""}`} texto={ehAdmin ? "Aqui está o que precisa da sua atenção hoje." : "Escolha um espaço no site para anunciar a sua marca."}>
      <div className="grid gap-4 sm:grid-cols-2">
        {atalhos.map((a) => (
          <Link key={a.para} to={a.para} className="group">
            <Cartao className="flex h-full items-start gap-4 transition group-hover:-translate-y-0.5">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${a.alerta ? "bg-alerta-clara text-alerta" : "bg-marca-clara text-marca-forte"}`}>
                <a.icone className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-1 text-base font-bold">
                  {a.titulo} <ArrowRight className="size-4 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
                </h2>
                <p className="mt-0.5 text-sm text-suave">{a.texto}</p>
              </div>
            </Cartao>
          </Link>
        ))}
      </div>
    </Pagina>
  );
}
