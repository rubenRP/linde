import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Owner } from "@/lib/types";

type OwnerFilterProps = {
  owners: Owner[];
  selectedOwnerIds: Set<string>;
  onToggle: (ownerId: string) => void;
};

export function OwnerFilter({
  owners,
  selectedOwnerIds,
  onToggle,
}: OwnerFilterProps) {
  const t = useTranslations("common");
  if (owners.length === 0) return null;

  return (
    <div className="owner-filter" aria-label={t("filterByOwner")}>
      {owners.map((owner) => {
        const selected = selectedOwnerIds.has(owner.id);
        return (
          <button
            className="owner-filter__button"
            data-selected={selected}
            key={owner.id}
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
        );
      })}
    </div>
  );
}
