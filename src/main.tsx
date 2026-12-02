import "@fontsource-variable/inter";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { refreshData, watchStorage } from "@/data/store";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento raiz indisponível.");

const app = createRoot(root);
watchStorage();
void refreshData().finally(() => {
  app.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
