import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import { emit, listen } from "@tauri-apps/api/event";

type Theme = "dark" | "light";

type ThemeContextType = {
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    theme: Theme;
};

const ThemeContext = createContext<
    ThemeContextType | undefined
>(undefined);

const STORAGE_KEY = "nolan-player-theme";

const THEME_CHANGED_EVENT = "app:theme-changed";

function isTheme(value: unknown): value is Theme {
    return value === "light" || value === "dark";
}

function getStoredTheme(): Theme {
    const storedTheme = localStorage.getItem(STORAGE_KEY);

    return isTheme(storedTheme) ? storedTheme : "dark";
}

export function ThemeProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [theme, setThemeState] = useState<Theme>(
        getStoredTheme,
    );

    useEffect(() => {
        const root = document.documentElement;

        root.classList.remove("light", "dark");
        root.classList.add(theme);

        root.style.colorScheme = theme;

        localStorage.setItem(STORAGE_KEY, theme);
    }, [theme]);

    useEffect(() => {
        let disposed = false;

        let unlisten: (() => void) | undefined;

        void listen<Theme>(
            THEME_CHANGED_EVENT,
            ({ payload }) => {
                if (!disposed && isTheme(payload)) {
                    setThemeState(payload);
                }
            },
        )
            .then((unsubscribe) => {
                if (disposed) {
                    unsubscribe();
                    return;
                }

                unlisten = unsubscribe;

                setThemeState(getStoredTheme());
            })
            .catch(console.error);

        return () => {
            disposed = true;

            unlisten?.();
        };
    }, []);

    const setTheme = useCallback((nextTheme: Theme) => {
        localStorage.setItem(STORAGE_KEY, nextTheme);

        setThemeState(nextTheme);

        void emit(
            THEME_CHANGED_EVENT,
            nextTheme,
        ).catch(console.error);
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme(theme === "dark" ? "light" : "dark");
    }, [theme, setTheme]);

    return (
        <ThemeContext.Provider
            value={{
                theme,
                setTheme,
                toggleTheme,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error(
            "useTheme must be used within a ThemeProvider",
        );
    }

    return context;
}