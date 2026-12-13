import { Navigate, Route, Routes } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useSessao } from "./sessao";
import { Casca } from "./Casca";
import { TelaAguardando, TelaCompletarCadastro, TelaEntrar } from "./telas/Entrar";
import { TelaInicio } from "./telas/Inicio";
import { TelaSite } from "./telas/Site";
import { TelaNoticias } from "./telas/Noticias";
import { TelaAnuncios } from "./telas/Anuncios";
import { TelaUsuarios } from "./telas/Usuarios";
import { TelaConfiguracoes } from "./telas/Configuracoes";
import { TelaSistema } from "./telas/Sistema";

export function App() {
  const { carregando, conta, usuario, ehAdmin, ehDev } = useSessao();
  if (carregando) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-marca" role="status" aria-label="Carregando">
        <LoaderCircle className="size-8 animate-spin" />
      </div>
    );
  }
  if (!conta) return <TelaEntrar />;
  if (!usuario) return <TelaCompletarCadastro />;
  if (usuario.status !== "aprovado") return <TelaAguardando />;
  return (
    <Casca>
      <Routes>
        <Route path="/" element={<TelaInicio />} />
        <Route path="/site/*" element={<TelaSite />} />
        <Route path="/anuncios" element={<TelaAnuncios />} />
        <Route path="/configuracoes" element={<TelaConfiguracoes />} />
        {ehAdmin && <Route path="/noticias" element={<TelaNoticias />} />}
        {ehAdmin && <Route path="/usuarios" element={<TelaUsuarios />} />}
        {ehDev && <Route path="/sistema" element={<TelaSistema />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Casca>
  );
}
