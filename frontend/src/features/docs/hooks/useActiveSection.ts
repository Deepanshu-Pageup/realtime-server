"use client";

import { useEffect, useState } from "react";
import type { DocsSectionLink } from "../types/docs.types";

/** Distance from the top of the viewport at which a section counts as current. */
const ACTIVATION_OFFSET_PX = 120;

/**
 * Tracks which docs section is being read, and scrolls to the URL hash on mount
 * (the browser cannot do that itself because the page renders after auth loads).
 */
export function useActiveSection(
  sections: readonly DocsSectionLink[],
): string | undefined {
  const [activeId, setActiveId] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      document.getElementById(hash)?.scrollIntoView();
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const atBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2;

      let current = sections[0]?.id;
      for (const section of sections) {
        const top = document
          .getElementById(section.id)
          ?.getBoundingClientRect().top;
        if (atBottom || (top !== undefined && top <= ACTIVATION_OFFSET_PX)) {
          current = section.id;
        }
      }
      setActiveId(current);
    };

    const schedule = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update);
      }
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return activeId;
}
