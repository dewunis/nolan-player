import { useEffect, useRef } from "react";

import { usePlayerStore } from "../stores/usePlayerStore";

import { playerRepository } from "@/infra/player/tauri-player.repository";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";
import { pipService } from "@/infra/player/tauri-pip.service";

import { getSeekShortcutOffset } from "../utils/seek-shortcut";

interface UsePlayerShortcutsOptions {
  enabled?: boolean;
  allowDisplayModes?: boolean;
}

function isInteractiveTarget(
  target: EventTarget | null,
) {
  if (!(target instanceof Element)) {
    return false;
  }

  return Boolean(
    (
      target instanceof HTMLElement &&
      target.isContentEditable
    ) ||
    target.closest(
      [
        "input",
        "textarea",
        "select",
        "button",
        "a",
        "[contenteditable='true']",
        "[role='slider']",
        "[role='dialog']",
        "[role='menu']",
        "[role='menuitem']",
        "[role='menuitemradio']",
        "[role='menuitemcheckbox']",
        "[role='listbox']",
        "[role='textbox']",
      ].join(","),
    ),
  );
}

export function usePlayerShortcuts({
  enabled = true,
  allowDisplayModes = true,
}: UsePlayerShortcutsOptions = {}) {
  const executingRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    async function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        isInteractiveTarget(event.target) ||
        executingRef.current
      ) {
        return;
      }

      const { snapshot, connected } =
        usePlayerStore.getState();

      if (!connected || !snapshot.media) {
        return;
      }

      const key = event.key.toLowerCase();

      const active = [
        "playing",
        "paused",
        "buffering",
        "ready",
      ].includes(snapshot.status);

      if (!active && key !== "escape") {
        return;
      }

      const isOnDemand =
        snapshot.media.mediaType === "movie" ||
        snapshot.media.mediaType === "series";

      const canSeek =
        snapshot.initialized &&
        active &&
        isOnDemand &&
        snapshot.seekable === true;

      let operation:
        (() => Promise<void>) | null = null;

      const seekOffset =
        getSeekShortcutOffset(event.key);

      if (seekOffset !== null) {
        if (!canSeek) {
          return;
        }

        operation = () =>
          playerRepository.seekRelative(seekOffset);
      } else {
        switch (key) {
          case " ":
            operation = () =>
              snapshot.paused
                ? playerRepository.play()
                : playerRepository.pause();

            break;

          case "m":
            operation = () =>
              playerRepository.setMute(
                !(snapshot.muted ?? false),
              );

            break;

          case "arrowup":
            operation = () =>
              playerRepository.setVolume(
                Math.min(
                  100,
                  (snapshot.volume ?? 100) + 5,
                ),
              );

            break;

          case "arrowdown":
            operation = () =>
              playerRepository.setVolume(
                Math.max(
                  0,
                  (snapshot.volume ?? 100) - 5,
                ),
              );

            break;

          case "f":
            if (allowDisplayModes) {
              operation = async () => {
                if (await pipService.isActive()) {
                  return;
                }

                const fullscreen =
                  await fullscreenService.isFullscreen();

                await fullscreenService.setFullscreen(
                  !fullscreen,
                );
              };
            }

            break;

          case "escape":
            if (allowDisplayModes) {
              operation = async () => {
                if (
                  await fullscreenService.isFullscreen()
                ) {
                  await fullscreenService.setFullscreen(
                    false,
                  );
                }
              };
            }

            break;

          case "p":
            if (allowDisplayModes) {
              operation = async () => {
                if (
                  await fullscreenService.isFullscreen()
                ) {
                  await fullscreenService.setFullscreen(
                    false,
                  );
                }

                await pipService.open();
              };
            }

            break;

          default:
            return;
        }
      }

      if (!operation) {
        return;
      }

      event.preventDefault();

      executingRef.current = true;

      try {
        await operation();
      } catch (error) {
        usePlayerStore
          .getState()
          .setCommandError(
            error instanceof Error
              ? error.message
              : String(error),
          );
      } finally {
        executingRef.current = false;
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [enabled, allowDisplayModes]);
}