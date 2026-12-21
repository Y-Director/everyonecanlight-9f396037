import { Check, Plus } from "lucide-react";
import { formatNaira, type RentalItem } from "@/data/rentalCatalog";

type Props = {
  items: RentalItem[];
  gearList: Record<string, number>;
  onAdd: (item: RentalItem) => void;
};

/** Gear Starlight recommended, each with a one-tap add to the Gear List. */
export const StarlightGearCards = ({ items, gearList, onAdd }: Props) => {
  if (!items.length) return null;
  return (
    <ul className="mt-3 space-y-2" aria-label="Gear Starlight recommends">
      {items.map((item) => {
        const qty = gearList[item.id] ?? 0;
        const full = item.stock !== undefined && qty >= item.stock;
        return (
          <li
            key={item.id}
            className="flex items-center gap-3 rounded-2xl border border-border bg-background p-2 font-sans"
          >
            <img
              src={item.image}
              alt=""
              loading="lazy"
              className="h-12 w-12 shrink-0 rounded-xl bg-muted object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatNaira(item.price)} / day
                {qty > 0 && <span className="text-foreground"> · {qty} in Gear List</span>}
              </p>
            </div>
            <button
              type="button"
              disabled={full}
              onClick={() => onAdd(item)}
              aria-label={`Add ${item.name} to Gear List`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[hsl(var(--action))] px-3 py-1.5 text-xs font-semibold text-[hsl(var(--action-foreground))] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {qty > 0 ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
              {full ? "All added" : qty > 0 ? "Add another" : "Add"}
            </button>
          </li>
        );
      })}
    </ul>
  );
};
