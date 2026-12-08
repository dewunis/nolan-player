import Home from "../../pages/Home";
import LiveTV from "../../pages/LiveTV";
import Movies from "../../pages/Movies";
import Series from "../../pages/Series";
import Settings from "../../pages/Settings";
import NotFound from "../../pages/NotFound";

nolan-player/
├── src/
│   ├── app/
│   │   ├── layouts/
│   │   ├── providers/
│   │   └── router/
│   │
│   ├── features/
│   │   ├── onboarding/
│   │   ├── playlists/
│   │   ├── profiles/
│   │   ├── home/
│   │   ├── live-tv/
│   │   ├── movies/
│   │   ├── series/
│   │   ├── player/
│   │   ├── epg/
│   │   ├── search/
│   │   ├── favorites/
│   │   ├── history/
│   │   └── settings/
│   │
│   ├── core/
│   │   ├── entities/
│   │   ├── ports/
│   │   └── errors/
│   │
│   ├── infrastructure/
│   │   ├── adapters/
│   │   │   ├── mock/
│   │   │   └── tauri/
│   │   └── mocks/
│   │
│   ├── components/
│   │   └── ui/
│   ├── hooks/
│   ├── lib/
│   ├── assets/
│   ├── App.tsx
│   └── main.tsx
│
├── src-tauri/
├── public/
├── components.json
├── package.json
├── bun.lock
└── vite.config.ts

-- si on clique sur le button logout on doit quitter l'application 
-- Ajouter le toggle theme  btn aussi dans home header juste apres le refresh
-- catalog-query-keys.ts a la racine de iptv dans features c'est bon ca ? 