import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ProvedorModal } from "./shared/ui/Modal";
import { ProvedorSessao } from "./sessao";
import { App } from "./App";
import "./estilos.css";

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <BrowserRouter>
      {/* A sessão fica por fora para que o conteúdo dos modais também saiba quem está logado. */}
      <ProvedorSessao>
        <ProvedorModal>
          <App />
        </ProvedorModal>
      </ProvedorSessao>
    </BrowserRouter>
  </StrictMode>,
);
