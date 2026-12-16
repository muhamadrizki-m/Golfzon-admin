import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/tokens.css";
import "./styles/admin-layout.css";
import "./styles/operational.css";
import "./styles/components.css";
import "./styles/analytics.css";
import "./styles/support.css";
import "./styles/refresh.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
