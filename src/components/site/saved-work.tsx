"use client";
import { useEffect, useState } from "react";
import { plural, t } from "@/i18n";
import { readableSize, toast } from "@/kit";
import { clearSavedWork, listPages, moveOldPages, type PageMeta } from "@/lib/projects";
import { useLocale } from "@/use-locale";

/** Says what this browser keeps, and deletes it on request. */
export function SavedWork() {
  useLocale();
  const [pages, setPages] = useState<PageMeta[] | null>(null);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    let active = true;
    moveOldPages()
      .catch(() => 0)
      .then(listPages)
      .catch((): PageMeta[] => [])
      .then((list) => active && setPages(list));
    return () => {
      active = false;
    };
  }, []);

  const clear = async () => {
    try {
      await clearSavedWork();
      setPages([]);
      setSure(false);
      toast.success(t("Cleared the saved work"));
    } catch {
      toast.error(t("This browser did not let the page delete it. Clear the site data in your browser settings."));
    }
  };

  return (
    <section className="saved-work" aria-labelledby="saved-title">
      <h2 id="saved-title">Saved in this browser</h2>
      {pages === null ? (
        <p>Looking…</p>
      ) : pages.length ? (
        <>
          <p>
            {plural(pages.length, "{count} page with its versions, about {size}", "{count} pages with their versions, about {size}", { size: readableSize(pages.reduce((sum, one) => sum + one.size, 0)) })}
          </p>
          <ul data-user-content="">
            {pages.slice(0, 8).map(({ id, name }) => (
              <li key={id}>{name}</li>
            ))}
          </ul>
        </>
      ) : (
        <p>Nothing yet. Pages appear here once you have changed something in the builder.</p>
      )}
      {pages?.length ? (
        sure ? (
          <div className="saved-sure" role="group" aria-label={t("Clear saved work")}>
            <p>This deletes all of them for good.</p>
            <button type="button" className="btn btn-main" onClick={() => void clear()}>
              Delete everything
            </button>
            <button type="button" className="btn" onClick={() => setSure(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setSure(true)}>
            Clear saved work
          </button>
        )
      ) : null}
    </section>
  );
}
