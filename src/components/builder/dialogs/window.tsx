"use client";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

interface Props {
  title: string;
  onClose: () => void;
  /** Next to the title. */
  tools?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A sheet of paper over the workspace. Escape, the cross and a click beside it close it. */
export function Window({ title, onClose, tools, className = "", children }: Props) {
  useLocale();
  const id = useId();
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!sheet.current?.open) sheet.current?.showModal();
  }, []);
  return (
    <dialog ref={sheet} className={`window ${className}`} aria-labelledby={id} data-commands="" onClose={onClose} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
      <div className="window-in">
        <header className="on-wall">
          <h2 id={id}>{t(title)}</h2>
          {tools}
          <button type="button" className="icon-button" aria-label={t("Close")} title={t("Close")} onClick={() => sheet.current?.close()}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
