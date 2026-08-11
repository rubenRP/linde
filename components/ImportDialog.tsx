"use client";

import { useState } from "react";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { parseCatastroExport } from "@/lib/catastro/parseExport";
import { createOwner } from "@/lib/store";
import type { Owner, ParsedExport } from "@/lib/types";

export type ImportMode = "merge" | "replace";

type ImportDialogProps = {
  open: boolean;
  owners: Owner[];
  progress: { completed: number; total: number } | null;
  onClose: () => void;
  onImport: (
    owner: Owner,
    parsed: ParsedExport,
    mode: ImportMode,
  ) => Promise<void>;
};

export function ImportDialog({
  open,
  owners,
  progress,
  onClose,
  onImport,
}: ImportDialogProps) {
  const t = useTranslations("import");
  const common = useTranslations("common");
  const [ownerChoice, setOwnerChoice] = useState(
    owners.length > 0 ? owners[0].id : "new",
  );
  const [ownerName, setOwnerName] = useState("");
  const [importMode, setImportMode] = useState<ImportMode>("merge");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const existingOwnerSelected = ownerChoice !== "new";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!file) {
      setError(t("fileRequired"));
      return;
    }

    try {
      setBusy(true);
      const owner =
        ownerChoice === "new"
          ? createOwner(ownerName, owners)
          : owners.find((item) => item.id === ownerChoice);
      if (!owner) throw new Error(t("ownerRequired"));
      const parsed = parseCatastroExport(await file.arrayBuffer());
      if (parsed.properties.length === 0) {
        throw new Error(t("emptyFile"));
      }
      const mode =
        ownerChoice === "new" || importMode === "merge" ? "merge" : "replace";
      if (mode === "replace") {
        const confirmed = window.confirm(
          t("confirmReplace", { name: owner.name }),
        );
        if (!confirmed) return;
      }
      await onImport(owner, parsed, mode);
      setFile(null);
      setOwnerName("");
      setImportMode("merge");
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t("failed"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        aria-labelledby="import-title"
        aria-modal="true"
        className="import-dialog"
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <span className="dialog-kicker">{t("kicker")}</span>
            <h2 id="import-title">{t("title")}</h2>
          </div>
          <button
            aria-label={common("close")}
            className="icon-button"
            disabled={busy}
            onClick={onClose}
            type="button"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>{t("owner")}</span>
            <select
              disabled={busy}
              onChange={(event) => {
                setOwnerChoice(event.target.value);
                setImportMode("merge");
              }}
              value={ownerChoice}
            >
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name}
                </option>
              ))}
              <option value="new">{t("newOwner")}</option>
            </select>
          </label>

          {ownerChoice === "new" && (
            <label className="field">
              <span>{t("name")}</span>
              <input
                autoFocus
                disabled={busy}
                onChange={(event) => setOwnerName(event.target.value)}
                placeholder={t("namePlaceholder")}
                value={ownerName}
              />
            </label>
          )}

          {existingOwnerSelected && (
            <fieldset className="import-mode" disabled={busy}>
              <legend>{t("modeLegend")}</legend>
              <label>
                <input
                  checked={importMode === "merge"}
                  name="import-mode"
                  onChange={() => setImportMode("merge")}
                  type="radio"
                  value="merge"
                />
                <span>
                  <strong>{t("modeMerge")}</strong>
                  <small>{t("modeMergeHelp")}</small>
                </span>
              </label>
              <label>
                <input
                  checked={importMode === "replace"}
                  name="import-mode"
                  onChange={() => setImportMode("replace")}
                  type="radio"
                  value="replace"
                />
                <span>
                  <strong>{t("modeReplace")}</strong>
                  <small>{t("modeReplaceHelp")}</small>
                </span>
              </label>
            </fieldset>
          )}

          <label className="file-drop">
            <input
              accept=".xlsx,.xls"
              disabled={busy}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              type="file"
            />
            <FileSpreadsheet aria-hidden size={28} />
            <strong>{file?.name ?? t("selectFile")}</strong>
            <span>{t("fileHelp")}</span>
          </label>

          {progress && progress.total > 0 && (
            <div className="import-progress" aria-live="polite">
              <div>
                <span>{t("locating")}</span>
                <strong>
                  {progress.completed} / {progress.total}
                </strong>
              </div>
              <progress max={progress.total} value={progress.completed} />
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button
            className="primary-button primary-button--wide"
            disabled={busy}
            type="submit"
          >
            <Upload aria-hidden size={17} />
            {busy ? t("importing") : t("submit")}
          </button>
        </form>
      </section>
    </div>
  );
}
