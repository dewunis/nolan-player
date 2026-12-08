import { QueryProvider } from "@/app/providers/QueryProvider";
import { initializeWindow } from "@/lib/window";
import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip"
import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router";
import App from "./App";

initializeWindow().catch(console.error);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <QueryProvider>
        <TooltipProvider delay={300}>
          <HashRouter>
            <App />
          </HashRouter>
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
