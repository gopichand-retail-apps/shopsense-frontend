"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadModel } from "@/lib/api";
import { bundledModel } from "@/lib/bundled-model";
import type { PublicModel } from "@/lib/model";

export function useContentModel() {
  const [content, setContent] = useState<{ model: PublicModel; fromBundle: boolean } | null>(null);
  const [retrying, setRetrying] = useState(false);
  const active = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    void loadModel(controller.signal)
      .then((model) => {
        if (!controller.signal.aborted) setContent({ model, fromBundle: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setContent({ model: bundledModel, fromBundle: true });
      })
      .finally(() => {
        if (active.current === controller) {
          active.current = null;
          setRetrying(false);
        }
      });
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [refresh]);

  function retry() {
    setRetrying(true);
    refresh();
  }

  return { model: content?.model ?? null, fromBundle: content?.fromBundle ?? false, retrying, retry };
}
