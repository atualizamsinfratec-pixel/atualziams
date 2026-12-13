import { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import type { ConfigSite, Pagina } from "./shared/types";
import { carregarConfig, carregarPagina } from "./shared/conteudo";
import { ProvedorSite } from "./shared/site/Contexto";
import { EstruturaSite, PaginaCategoria, PaginaInicial, PaginaMateria, PaginaNaoEncontrada } from "./shared/site/Paginas";

export function App() {
  const [dados, setDados] = useState<{ config: ConfigSite; pagina: Pagina } | null>(null);

  useEffect(() => {
    void Promise.all([carregarConfig(), carregarPagina()]).then(([config, pagina]) => setDados({ config, pagina }));
  }, []);

  if (!dados) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-marca" role="status" aria-label="Carregando">
        <LoaderCircle className="size-8 animate-spin" />
      </div>
    );
  }

  return (
    <ProvedorSite value={{ config: dados.config, base: "" }}>
      <EstruturaSite>
        <Routes>
          <Route path="/" element={<PaginaInicial pagina={dados.pagina} />} />
          <Route path="/noticia/:slug" element={<PaginaMateria />} />
          <Route path="/categoria/:slug" element={<PaginaCategoria />} />
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Routes>
      </EstruturaSite>
    </ProvedorSite>
  );
}
