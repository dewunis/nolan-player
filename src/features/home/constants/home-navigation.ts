import { ListVideo, History, Heart, Settings } from "lucide-react";

import tv from "@/assets/tv.png";
import popcorn from "@/assets/popcorn.png";
import clap from "@/assets/clap.png";

export const HOME_MEDIA_ITEMS = [
  {
    id: "live-tv",
    title: "Live TV",
    description: "8 chaînes",
    image: tv,
    to: "/live-tv",
  },
  {
    id: "movies",
    title: "Films",
    description: "8 films",
    image: popcorn,
    to: "/movies",
  },
  {
    id: "series",
    title: "Séries",
    description: "2 séries",
    image: clap,
    to: "/series",
  },
];

export const HOME_QUICK_ACTIONS = [
  {
    id: "playlists",
    title: "Listes de lecture",
    icon: ListVideo,
    to: "/playlists",
  },
  {
    id: "catch-up",
    title: "Catch-up",
    icon: History,
    to: "/catch-up",
  },
  {
    id: "favorites",
    title: "Favoris",
    icon: Heart,
    to: "/favorites",
  },
  {
    id: "settings",
    title: "Paramètres",
    icon: Settings,
    to: "/settings",
  },
];
