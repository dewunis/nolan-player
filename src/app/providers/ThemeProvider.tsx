import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

type Theme = "dark" | "light";

type ThemeContextType = {
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    theme: Theme;
};

const ThemeContext = createContext<ThemeContextType | undefined>(
    undefined
);

const STORAGE_KEY = "nolan-player-theme";

export function ThemeProvider({ children, }: { children: ReactNode; }) {
    const [theme, setTheme] = useState<Theme>(() => {
        const storedTheme = localStorage.getItem(STORAGE_KEY);
        return storedTheme === "light" ? "light" : "dark";
    });

    useEffect(() => {
        const root = document.documentElement;

        root.classList.remove("light", "dark");
        root.classList.add(theme);

        root.style.colorScheme = theme;

        localStorage.setItem(STORAGE_KEY, theme);
    }, [theme]);

    function toggleTheme() {
        setTheme((current) =>
            current === "dark" ? "light" : "dark"
        );
    }

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }} >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }

    return context;
}