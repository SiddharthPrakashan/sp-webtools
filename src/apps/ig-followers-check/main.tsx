import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@styles/globals.css";
import App from "@ig-followers-check/App";
import { registerSW } from "@lib/registerSW";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerSW("ig-followers-check");
