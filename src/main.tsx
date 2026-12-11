import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Barlow Condensed: titulos da interface. Barlow Semi Condensed: texto das cartas.
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-semi-condensed/500.css";
import "@fontsource/barlow-semi-condensed/500-italic.css";
import "@fontsource/barlow-semi-condensed/700.css";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
