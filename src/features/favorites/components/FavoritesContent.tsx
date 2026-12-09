import { Heart, Tv } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { FavoriteButton } from "./FavoriteButton";
import { useCatalog } from "@/features/iptv/hooks/useCatalog";
import { VodPosterCard } from "@/features/vod/components/VodPosterCard";
import { usePlaylistStore } from "@/features/playlists";
import type { ReactNode } from "react";

function FavoritesSection({ title, count, children, onViewAll }: { title: string; count: number; children: ReactNode; onViewAll: () => void }) {
  return <section className="space-y-4"><div className="flex items-center justify-between"><div><h2 className="text-xl font-semibold">{title}</h2><p className="text-sm text-muted-foreground">{count} favori{count === 1 ? "" : "s"}</p></div>{count > 12 && <Button variant="ghost" onClick={onViewAll}>Voir tout</Button>}</div>{children}</section>;
}

export function FavoritesContent() {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const movies = useCatalog({ mediaType: "movie", special: "favorites", search, pageSize: 50 });
  const series = useCatalog({ mediaType: "series", special: "favorites", search, pageSize: 50 });
  const live = useCatalog({ mediaType: "live", special: "favorites", search, pageSize: 50 });
  const total = movies.total + series.total + live.total;

  if (!playlistId) return <EmptyState />;
  return <div className="h-full min-h-0 overflow-y-auto p-8"><div className="mx-auto max-w-7xl space-y-8">
    <header className="flex flex-wrap items-center gap-4"><Button variant="ghost" onClick={() => navigate(-1)}>Retour</Button><div className="min-w-0 flex-1"><h1 className="text-3xl font-bold tracking-tight">Favoris</h1><p className="text-sm text-muted-foreground">{total} média{total === 1 ? "" : "s"}</p></div><input value={search} onChange={(event) => { const next = new URLSearchParams(params); if (event.target.value) next.set("q", event.target.value); else next.delete("q"); setParams(next); }} placeholder="Rechercher dans les favoris..." className="h-10 w-72 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></header>
    {total === 0 ? <EmptyState searched={Boolean(search)} /> : <div className="space-y-10">
      {live.total > 0 && <FavoritesSection title="Chaînes TV" count={live.total} onViewAll={() => navigate("/live?special=favorites")}><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{live.items.slice(0, 12).map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border bg-card p-3"><Tv className="size-8 text-primary" /><button className="min-w-0 flex-1 truncate text-left font-medium hover:text-primary" onClick={() => navigate(`/live?special=favorites&mediaId=${item.id}`)}>{item.name}</button><FavoriteButton mediaType="live" mediaId={item.id} /></div>)}</div></FavoritesSection>}
      {movies.total > 0 && <FavoritesSection title="Films" count={movies.total} onViewAll={() => navigate("/movies?special=favorites")}><div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{movies.items.slice(0, 12).map((item) => <VodPosterCard key={item.id} item={item} mediaType="movie" onSelect={() => navigate(`/movies?special=favorites&mediaId=${item.id}`)} />)}</div></FavoritesSection>}
      {series.total > 0 && <FavoritesSection title="Séries" count={series.total} onViewAll={() => navigate("/series?special=favorites")}><div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{series.items.slice(0, 12).map((item) => <VodPosterCard key={item.id} item={item} mediaType="series" onSelect={() => navigate(`/series?special=favorites&mediaId=${item.id}`)} />)}</div></FavoritesSection>}
    </div>}
  </div></div>;
}

function EmptyState({ searched = false }: { searched?: boolean }) {
  return <div className="flex h-full items-center justify-center p-8"><Empty><EmptyHeader><EmptyMedia variant="icon"><Heart /></EmptyMedia><EmptyTitle>{searched ? "Aucun résultat" : "Aucun favori"}</EmptyTitle><EmptyDescription>{searched ? "Aucun média favori ne correspond à cette recherche." : "Ajoutez vos chaînes, films et séries préférés pour les retrouver ici."}</EmptyDescription></EmptyHeader></Empty></div>;
}
