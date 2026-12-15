import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Search as SearchIcon, X } from "lucide-react";
import type { ReactNode } from "react";

import { usePlaylistStore } from "@/features/playlists";
import { CatalogLoadMore } from "@/features/iptv/components/CatalogLoadMore";
import { ChannelLogo } from "@/features/live-tv/components/ChannelLogo";
import { FavoriteButton } from "@/features/favorites";
import { VodPosterCard } from "@/features/vod/components/VodPosterCard";
import { useCatalog } from "@/features/iptv/hooks/useCatalog";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { SearchInput } from "@/components/common/SearchInput";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CatalogItem } from "@/core/iptv/catalog.types";
import { useTranslation } from "react-i18next";

type SearchType = "all" | "live" | "movie" | "series";

function isSearchType(value: string | null): value is SearchType {
  return (
    value === "all" ||
    value === "live" ||
    value === "movie" ||
    value === "series"
  );
}

function ResultSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-baseline gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <span className="text-sm text-muted-foreground">{count}</span>
      </div>
      {children}
    </section>
  );
}

function ChannelResult({
  item,
  onSelect,
}: {
  item: CatalogItem;
  onSelect: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
      <ChannelLogo name={item.name} image={item.image} />
      <button
        type="button"
        className="min-w-0 flex-1 truncate text-left text-sm font-medium hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={onSelect}
      >
        {item.name}
      </button>
      <FavoriteButton mediaType="live" mediaId={item.id} />
    </div>
  );
}

function SearchLoading({ type }: { type: SearchType }) {
  const { t } = useTranslation();
  const sections =
    type === "all" ? (["live", "movie", "series"] as const) : [type];

  return (
    <div
      role="status"
      aria-label={t("extra:search.loading")}
      className="space-y-10"
    >
      {sections.map((section) => (
        <section key={section} className="space-y-4" aria-hidden="true">
          <h2 className="text-xl font-semibold">
            {section === "live"
              ? t("extra:search.channels")
              : section === "movie"
                ? "Films"
                : "Séries"}
          </h2>
          {section === "live" ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3"
                >
                  <Skeleton className="size-12 shrink-0 rounded-lg" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="size-8 shrink-0 rounded-md" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="aspect-[2/3] rounded-xl" />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function Search() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const requestedType = params.get("type");
  const type = isSearchType(requestedType) ? requestedType : "all";
  const inputRef = useRef<HTMLInputElement>(null);
  const enabled = query.trim().length > 0;
  const live = useCatalog({
    mediaType: "live",
    search: query,
    pageSize: 12,
    enabled: enabled && (type === "all" || type === "live"),
    sort: "name-asc",
  });
  const movies = useCatalog({
    mediaType: "movie",
    search: query,
    pageSize: 12,
    enabled: enabled && (type === "all" || type === "movie"),
    sort: "name-asc",
  });
  const series = useCatalog({
    mediaType: "series",
    search: query,
    pageSize: 12,
    enabled: enabled && (type === "all" || type === "series"),
    sort: "name-asc",
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const total =
    (type === "all" || type === "live" ? live.total : 0) +
    (type === "all" || type === "movie" ? movies.total : 0) +
    (type === "all" || type === "series" ? series.total : 0);
  const activeCatalogs =
    type === "live"
      ? [live]
      : type === "movie"
        ? [movies]
        : type === "series"
          ? [series]
          : [live, movies, series];
  const loading = activeCatalogs.some(
    (catalog) => catalog.isLoading || catalog.isSearching,
  );
  const error = activeCatalogs.find(
    (catalog) => catalog.isError && !catalog.isFetchNextPageError,
  )?.error;

  function updateQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value.trim()) next.set("q", value);
    else next.delete("q");
    setParams(next, { replace: true });
  }

  function updateType(value: string) {
    if (!isSearchType(value)) return;
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("type");
    else next.set("type", value);
    setParams(next, { replace: true });
  }

  function openMovie(item: CatalogItem) {
    navigate(
      `/movies?mediaId=${item.id}&returnTo=${encodeURIComponent(`/search?${params.toString()}`)}`,
      { state: { item, playlistId, mediaType: "movie", autoplay: true } },
    );
  }

  function openSeries(item: CatalogItem) {
    navigate(
      `/series?mediaId=${item.id}&returnTo=${encodeURIComponent(`/search?${params.toString()}`)}`,
      { state: { item, playlistId, mediaType: "series", autoplay: true } },
    );
  }

  function openChannel(item: CatalogItem) {
    navigate(`/live?mediaId=${item.id}`, {
      state: { item, playlistId, mediaType: "live", autoplay: true },
    });
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 p-6 lg:p-10">
        <header className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold tracking-tight">
              {t("search:title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {enabled
                ? t("extra:search.result", { count: total })
                : t("extra:search.prompt")}
            </p>
          </div>
          <div className="relative w-full max-w-xs">
            <SearchInput
              ref={inputRef}
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder={t("search:placeholder")}
              aria-label={t("search:inCatalog")}
              className="h-11 pr-10 text-base"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("search:clear")}
                className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                onClick={() => {
                  updateQuery("");
                  inputRef.current?.focus();
                }}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        </header>
        <Tabs value={type} onValueChange={updateType}>
          <TabsList>
            <TabsTrigger value="all">{t("common:all")}</TabsTrigger>
            <TabsTrigger value="live">{t("common:live")}</TabsTrigger>
            <TabsTrigger value="movie">{t("common:movies")}</TabsTrigger>
            <TabsTrigger value="series">{t("common:series")}</TabsTrigger>
          </TabsList>
        </Tabs>
        {!enabled ? (
          <div className="flex min-h-80 items-center justify-center">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchIcon />
                </EmptyMedia>
                <EmptyTitle>{t("search:media")}</EmptyTitle>
                <EmptyDescription>{t("search:enterName")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : loading ? (
          <SearchLoading type={type} />
        ) : error ? (
          <div className="flex min-h-80 items-center justify-center">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchIcon />
                </EmptyMedia>
                <EmptyTitle>{t("search:unavailable")}</EmptyTitle>
                <EmptyDescription>{t("search:tryAgain")}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="outline"
                  onClick={() => {
                    void Promise.all(
                      activeCatalogs.map((catalog) => catalog.retry()),
                    );
                  }}
                >
                  {t("common:retry")}
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        ) : total === 0 ? (
          <div className="flex min-h-80 items-center justify-center">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchIcon />
                </EmptyMedia>
                <EmptyTitle>{t("search:noResults")}</EmptyTitle>
                <EmptyDescription>{t("search:anotherName")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <div className="space-y-10">
            {(type === "all" || type === "live") && live.total > 0 && (
              <ResultSection title={t("search:tvChannels")} count={live.total}>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {live.items.map((item) => (
                    <ChannelResult
                      key={item.id}
                      item={item}
                      onSelect={() => openChannel(item)}
                    />
                  ))}
                </div>
                <CatalogLoadMore catalog={live} label={t("common:live")} />
              </ResultSection>
            )}
            {(type === "all" || type === "movie") && movies.total > 0 && (
              <ResultSection title={t("common:movies")} count={movies.total}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                  {movies.items.map((item) => (
                    <VodPosterCard
                      key={item.id}
                      item={item}
                      mediaType="movie"
                      onSelect={openMovie}
                    />
                  ))}
                </div>
                <CatalogLoadMore catalog={movies} label={t("common:movies")} />
              </ResultSection>
            )}
            {(type === "all" || type === "series") && series.total > 0 && (
              <ResultSection title={t("common:series")} count={series.total}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                  {series.items.map((item) => (
                    <VodPosterCard
                      key={item.id}
                      item={item}
                      mediaType="series"
                      onSelect={openSeries}
                    />
                  ))}
                </div>
                <CatalogLoadMore catalog={series} label={t("common:series")} />
              </ResultSection>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export { Search };
