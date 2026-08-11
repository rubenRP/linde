"use client";

import { Check, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import type { Owner } from "@/lib/types";

type OwnerFilterProps = {
  owners: Owner[];
  selectedOwnerIds: Set<string>;
  onToggle: (ownerId: string) => void;
  onRename: (ownerId: string, name: string) => void;
  onRemove: (ownerId: string) => void;
};

export function OwnerFilter({
  owners,
  selectedOwnerIds,
  onToggle,
  onRename,
  onRemove,
}: OwnerFilterProps) {
  const t = useTranslations("common");
  const app = useTranslations("app");
  const [menuOwnerId, setMenuOwnerId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const menuLabelId = useId();

  useEffect(() => {
    if (!menuOwnerId) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOwnerId(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOwnerId(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOwnerId]);

  useEffect(() => {
    if (renamingId) renameInputRef.current?.focus();
  }, [renamingId]);

  if (owners.length === 0) return null;

  function startRename(owner: Owner) {
    setMenuOwnerId(null);
    setRenamingId(owner.id);
    setDraftName(owner.name);
  }

  function commitRename() {
    if (!renamingId) return;
    const next = draftName.trim();
    if (next) onRename(renamingId, next);
    setRenamingId(null);
    setDraftName("");
  }

  function confirmRemove(owner: Owner) {
    setMenuOwnerId(null);
    const confirmed = window.confirm(
      app("confirmRemoveOwner", { name: owner.name }),
    );
    if (confirmed) onRemove(owner.id);
  }

  return (
    <div className="owner-filter" aria-label={t("filterByOwner")}>
      {owners.map((owner) => {
        const selected = selectedOwnerIds.has(owner.id);
        const menuOpen = menuOwnerId === owner.id;
        const renaming = renamingId === owner.id;

        if (renaming) {
          return (
            <form
              className="owner-filter__rename"
              key={owner.id}
              onSubmit={(event) => {
                event.preventDefault();
                commitRename();
              }}
            >
              <span
                className="owner-filter__dot"
                style={{ backgroundColor: owner.color }}
              />
              <input
                aria-label={app("renameOwner")}
                onBlur={commitRename}
                onChange={(event) => setDraftName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setRenamingId(null);
                    setDraftName("");
                  }
                }}
                ref={renameInputRef}
                value={draftName}
              />
            </form>
          );
        }

        return (
          <div className="owner-filter__item" key={owner.id} ref={menuOpen ? menuRef : undefined}>
            <button
              className="owner-filter__button"
              data-selected={selected}
              onClick={() => onToggle(owner.id)}
              type="button"
            >
              <span
                className="owner-filter__dot"
                style={{ backgroundColor: owner.color }}
              >
                {selected && <Check aria-hidden size={11} strokeWidth={3} />}
              </span>
              {owner.name}
            </button>
            <button
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={app("manageOwner", { name: owner.name })}
              className="owner-filter__menu-trigger"
              data-open={menuOpen}
              onClick={() =>
                setMenuOwnerId((current) =>
                  current === owner.id ? null : owner.id,
                )
              }
              type="button"
            >
              ···
            </button>
            {menuOpen && (
              <div
                aria-labelledby={menuLabelId}
                className="owner-filter__menu"
                role="menu"
              >
                <span className="sr-only" id={menuLabelId}>
                  {app("manageOwner", { name: owner.name })}
                </span>
                <button
                  onClick={() => startRename(owner)}
                  role="menuitem"
                  type="button"
                >
                  <Pencil aria-hidden size={14} />
                  {app("renameOwner")}
                </button>
                <button
                  className="owner-filter__menu-danger"
                  onClick={() => confirmRemove(owner)}
                  role="menuitem"
                  type="button"
                >
                  <Trash2 aria-hidden size={14} />
                  {app("removeOwner")}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
