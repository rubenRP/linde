"use client";

import { useState } from "react";
import { FileSpreadsheet, Upload, X } from "lucide-react";

import { parseCatastroExport } from "@/lib/catastro/parseExport";
import { createOwner } from "@/lib/store";
import type { Owner, ParsedExport } from "@/lib/types";

type ImportDialogProps = {
  open: boolean;
  owners: Owner[];
  progress: { completed: number; total: number } | null;
  onClose: () => void;
  onImport: (owner: Owner, parsed: ParsedExport) => Promise<void>;
};

export function ImportDialog({
  open,
  owners,
  progress,
  onClose,
  onImport,
}: ImportDialogProps) {
  const [ownerChoice, setOwnerChoice] = useState(
    owners.length > 0 ? owners[0].id : "new",
  );
  const [ownerName, setOwnerName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!file) {
      setError("Selecciona un archivo .xlsx del Catastro.");
      return;
    }

    try {
      setBusy(true);
      const owner =
        ownerChoice === "new"
          ? createOwner(ownerName, owners)
          : owners.find((item) => item.id === ownerChoice);
      if (!owner) throw new Error("Selecciona un propietario.");
      const parsed = parseCatastroExport(await file.arrayBuffer());
      if (parsed.properties.length === 0) {
        throw new Error("El archivo no contiene inmuebles reconocibles.");
      }
      await onImport(owner, parsed);
      setFile(null);
      setOwnerName("");
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "No se pudo importar.",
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
            <span className="dialog-kicker">Nuevo archivo</span>
            <h2 id="import-title">Importar desde Catastro</h2>
          </div>
          <button
            aria-label="Cerrar"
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
            <span>Propietario</span>
            <select
              disabled={busy}
              onChange={(event) => setOwnerChoice(event.target.value)}
              value={ownerChoice}
            >
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name}
                </option>
              ))}
              <option value="new">+ Nuevo propietario</option>
            </select>
          </label>

          {ownerChoice === "new" && (
            <label className="field">
              <span>Nombre</span>
              <input
                autoFocus
                disabled={busy}
                onChange={(event) => setOwnerName(event.target.value)}
                placeholder="Abuela, Madre, Rubén…"
                value={ownerName}
              />
            </label>
          )}

          <label className="file-drop">
            <input
              accept=".xlsx,.xls"
              disabled={busy}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              type="file"
            />
            <FileSpreadsheet aria-hidden size={28} />
            <strong>{file?.name ?? "Selecciona el listado de inmuebles"}</strong>
            <span>Archivo Excel exportado desde la Sede del Catastro</span>
          </label>

          {progress && progress.total > 0 && (
            <div className="import-progress" aria-live="polite">
              <div>
                <span>Localizando fincas</span>
                <strong>
                  {progress.completed} / {progress.total}
                </strong>
              </div>
              <progress max={progress.total} value={progress.completed} />
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button className="primary-button primary-button--wide" disabled={busy} type="submit">
            <Upload aria-hidden size={17} />
            {busy ? "Importando…" : "Importar y situar en el mapa"}
          </button>
        </form>
      </section>
    </div>
  );
}
