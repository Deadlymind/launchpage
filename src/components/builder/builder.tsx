"use client";
import { useCallback, useEffect, useState } from "react";
import type { PageMeta } from "@/lib/projects";
import { firstOpening, type Opening } from "./opening";
import { Workspace } from "./workspace";

/** Finds out which page to open, and gives it a workspace of its own. */
export function Builder() {
  const [opening, setOpening] = useState<Opening | null>(null);
  const [news, setNews] = useState<PageMeta[]>([]);
  useEffect(() => {
    let active = true;
    void firstOpening().then((first) => {
      if (!active) return;
      setNews(first.news);
      setOpening(first.opening);
    });
    return () => {
      active = false;
    };
  }, []);
  const open = useCallback((next: Opening) => {
    setNews([]);
    setOpening(next);
  }, []);
  if (opening) return <Workspace key={opening.id} opening={opening} news={news} onOpen={open} />;
  return (
    <div className="bench" data-waiting="">
      <div className="bar on-wall" />
      <div className="bench-body">
        <div className="index" />
        <div className="stage">
          <p role="status">Opening your page…</p>
        </div>
        <div className="inspector" />
      </div>
      <div className="tabs" />
    </div>
  );
}
