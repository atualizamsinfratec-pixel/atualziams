import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ProvedorModal } from "./shared/ui/Modal";
import { App } from "./App";
import "./estilos.css";

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <BrowserRouter>
      <ProvedorModal>
        <App />
      </ProvedorModal>
    </BrowserRouter>
  </StrictMode>,
);
