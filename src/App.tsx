import { AppRouter } from "@/app/router/AppRouter";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import "./App.css";

function GlobalSearchShortcut() {
  const navigate = useNavigate();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.key.toLowerCase() !== "k"
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      event.preventDefault();
      navigate("/search");
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  return null;
}

function App() {
  return (
    <>
      <GlobalSearchShortcut />
      <AppRouter />
    </>
  );
}

export default App;
