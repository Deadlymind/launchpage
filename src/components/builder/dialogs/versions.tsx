"use client";
// Earlier states of the page. The builder keeps some by itself, and one whenever it is asked to.
import { Bookmark, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { ago } from "@/lib/ago";
import { useNow } from "@/lib/hooks";
import { readVersions, removeVersion, returnVersion, type Version } from "@/lib/projects";
import { POSTER } from "@/lib/render/still";
import { useLocale } from "@/use-locale";
import { useDesk } from "../desk";
import { Picture } from "../pictures";
import { Window } from "./window";

export function reasonFor({ why, name }: Version): string {
  if (why === "kept") return name || t("Kept by you");
  if (why === "download") return t("Downloaded");
  if (why === "opened") return t("As you opened it");
  return name ? t("Before “{name}”", { name }) : t("Before a change");
}

export function VersionsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const lang = useLocale();
  const now = useNow(30_000, 0);
  const { edit, keep } = useDesk();
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [name, setName] = useState("");
  useEffect(() => {
    let active = true;
    readVersions(id).then(
      (list) => active && setVersions(list),
      () => active && setVersions([]),
    );
    return () => {
      active = false;
    };
  }, [id]);

  const failed = () => toast.error(t("The browser did not let us store that."));
  const store = async () => {
    await keep("kept", name.trim());
    setName("");
    setVersions(await readVersions(id));
  };
  const bring = async (version: Version) => {
    await keep("before", reasonFor(version));
    edit(() => ({ config: version.config, samples: version.samples }));
    onClose();
    toast.success(t("This is the version “{name}” now", { name: reasonFor(version) }), { description: t("Undo takes you back, and so does the newest entry in the versions.") });
  };
  const remove = async (version: Version) => {
    setVersions(await removeVersion(id, version.id));
    toast(t("Version deleted"), { action: { label: t("Undo"), onClick: () => void returnVersion(id, version).then(setVersions, failed) } });
  };

  return (
    <Window title="Versions" className="window-versions" onClose={onClose}>
      <div className="window-body">
        <form
          className="version-new"
          onSubmit={(event) => {
            event.preventDefault();
            void store().catch(failed);
          }}
        >
          <label>
            <span>Name of the version</span>
            <input dir="auto" value={name} maxLength={80} autoComplete="off" onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="submit" className="btn btn-main">
            <Bookmark size={20} aria-hidden="true" />
            <span>Keep the page as it is now</span>
          </button>
        </form>
        {versions?.length ? (
          <ul className="page-list">
            {versions.map((version) => {
              const reason = reasonFor(version);
              return (
                <li key={version.id}>
                  <span className="page-poster">
                    <Picture config={version.config} sheet={POSTER} now={version.at} />
                  </span>
                  <div>
                    <h3 data-user-content="">
                      <bdi>{reason}</bdi>
                    </h3>
                    <p className="quiet">{now ? ago(version.at, now, lang) : ""}</p>
                    <div className="page-tools">
                      <button type="button" className="btn" aria-label={t("Bring back {name}", { name: reason })} onClick={() => void bring(version).catch(failed)}>
                        <RotateCcw size={18} aria-hidden="true" />
                        <span>Bring back</span>
                      </button>
                      <button type="button" className="icon-button" aria-label={t("Delete {name}", { name: reason })} title={t("Delete")} onClick={() => void remove(version).catch(failed)}>
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : versions ? (
          <p className="window-empty">There is none yet. One is kept with every download, before a template or a file replaces the page, and whenever you ask for it here.</p>
        ) : null}
      </div>
    </Window>
  );
}
