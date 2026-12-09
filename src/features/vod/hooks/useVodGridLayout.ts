import { useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  VOD_GRID_MIN_CARD_WIDTH,
  VOD_GRID_GAP,
  VOD_GRID_PADDING,
  VOD_GRID_TITLE_HEIGHT,
  VOD_GRID_CARD_GAP,
  VOD_GRID_DEFAULT_COLUMNS,
} from "../constants/grid";

export function useVodGridLayout() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [containerWidth, setContainerWidth] = useState(0);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    function measure() {
      if (!container) {
        return;
      }

      const width = container.clientWidth;

      setContainerWidth((current) => (current === width ? current : width));
    }

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  const layout = useMemo(() => {
    const availableWidth = Math.max(0, containerWidth - VOD_GRID_PADDING * 2);

    if (availableWidth === 0) {
      return {
        columns: VOD_GRID_DEFAULT_COLUMNS,
        cardWidth: VOD_GRID_MIN_CARD_WIDTH,
        posterHeight: VOD_GRID_MIN_CARD_WIDTH * 1.5,
        rowHeight:
          VOD_GRID_MIN_CARD_WIDTH * 1.5 +
          VOD_GRID_TITLE_HEIGHT +
          VOD_GRID_CARD_GAP +
          VOD_GRID_GAP,
      };
    }

    const columns = Math.max(
      1,
      Math.floor(
        (availableWidth + VOD_GRID_GAP) /
          (VOD_GRID_MIN_CARD_WIDTH + VOD_GRID_GAP),
      ),
    );

    const totalGapWidth = (columns - 1) * VOD_GRID_GAP;

    const cardWidth = (availableWidth - totalGapWidth) / columns;

    const posterHeight = cardWidth * 1.5;

    const rowHeight =
      posterHeight + VOD_GRID_CARD_GAP + VOD_GRID_TITLE_HEIGHT + VOD_GRID_GAP;

    return {
      columns,
      cardWidth,
      posterHeight,
      rowHeight,
    };
  }, [containerWidth]);

  return {
    containerRef,

    containerWidth,

    isMeasured: containerWidth > 0,

    ...layout,
  };
}
