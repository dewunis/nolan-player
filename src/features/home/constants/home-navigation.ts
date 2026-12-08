import { ListVideo, History, Heart, Settings } from "lucide-react";

import tv from "@/assets/tv.png";
import popcorn from "@/assets/popcorn.png";
import clap from "@/assets/clap.png";

export const HOME_MEDIA_ITEMS = [
    {
        id: "live-tv",
        title: "Live TV",
        image: tv,
        to: "/live-tv",
        statisticsKey: "channels",
        singular: "chaîne",
        plural: "chaînes",
    },
    {
        id: "movies",
        title: "Films",
        image: popcorn,
        to: "/movies",
        statisticsKey: "movies",
        singular: "film",
        plural: "films",
    },
    {
        id: "series",
        title: "Séries",
        image: clap,
        to: "/series",
        statisticsKey: "series",
        singular: "série",
        plural: "séries",
    },
] as const;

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
