import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Code = {
  id: string;
  code: string;
  percent: number;
  active: boolean;
  once_per_customer: boolean;
  created_at: string;
};

type Use = {
  id: string;
  booking_code: string | null;
  contact_name: string | null;
  contact_email: string | null;
  discount_code: string;
  discount_percent: number;
  discount_amount: number;
  total: number;
  paid_at: string | null;
  created_at: string;
};

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,29}$/;
const naira = (n: number) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;
const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const DiscountCodesSection = () => {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const [deleting, setDeleting] = useState<Code | null>(null);

  const codes = useQuery({
    queryKey: ["discount-codes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_codes")
        .select("id, code, percent, active, once_per_customer, created_at")
        .order("created_at", { ascending: false })
        .order("id");
      if (error) throw error;
      return (data ?? []) as Code[];
    },
  });

  // Paid bookings that used a code, newest first.
  const uses = useQuery({
    queryKey: ["discount-code-uses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rental_reservations")
        .select(
          "id, booking_code, contact_name, contact_email, discount_code, discount_percent, discount_amount, total, paid_at, created_at",
        )
        .not("discount_code", "is", null)
        .eq("status", "confirmed")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as Use[];
    },
  });

  const useCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of uses.data ?? []) map[u.discount_code] = (map[u.discount_code] ?? 0) + 1;
    return map;
  }, [uses.data]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["discount-codes"] });

  const add = useMutation({
    mutationFn: async () => {
      const clean = code.toUpperCase().replace(/\s+/g, "");
      const pct = Number(percent);
      if (!CODE_PATTERN.test(clean)) {
        throw new Error("Use 3 to 30 letters, numbers or hyphens, for example LAUNCH-15.");
      }
      if (!Number.isInteger(pct) || pct < 1 || pct > 90) {
        throw new Error("Enter a whole percentage between 1 and 90.");
      }
      const { error } = await supabase.from("discount_codes").insert({ code: clean, percent: pct });
      if (error) {
        throw new Error(error.code === "23505" ? "That code already exists." : "Could not add this code.");
      }
      return clean;
    },
    onSuccess: (clean) => {
      setCode("");
      toast.success(`${clean} is ready to use.`);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const patch = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<Pick<Code, "active" | "once_per_customer">> }) => {
      const { error } = await supabase.from("discount_codes").update(values).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not update this code."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("discount_codes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setDeleting(null);
      toast.success("Code deleted. Bookings that used it keep their record.");
      refresh();
    },
    onError: () => toast.error("Could not delete this code."),
  });

  return (
    <div className="mt-6 space-y-8">
      <form
        className="rounded-xl border border-foreground/10 bg-[hsl(var(--surface))] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <h3 className="text-sm font-semibold">Add a discount code</h3>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="new-discount-code" className="text-xs text-foreground/60">
              Code
            </label>
            <Input
              id="new-discount-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="LAUNCH-15"
              maxLength={30}
              autoComplete="off"
              className="mt-1.5 uppercase"
            />
          </div>
          <div className="w-32">
            <label htmlFor="new-discount-percent" className="text-xs text-foreground/60">
              Percent off
            </label>
            <Input
              id="new-discount-percent"
              type="number"
              min={1}
              max={90}
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <Button type="submit" disabled={!code.trim() || add.isPending}>
            {add.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add code
          </Button>
        </div>
      </form>

      <div>
        <h3 className="text-sm font-semibold">Your codes</h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-foreground/10">
          <table className="w-full text-sm">
            <thead className="bg-[hsl(var(--surface))] text-foreground/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Discount</th>
                <th className="px-4 py-3 font-medium">Paid bookings</th>
                <th className="px-4 py-3 font-medium">Active</th>
                <th className="px-4 py-3 font-medium">Once per customer</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {codes.isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground/50">
                    Loading…
                  </td>
                </tr>
              ) : codes.isError ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-destructive">
                    Could not load discount codes.
                  </td>
                </tr>
              ) : (codes.data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground/50">
                    No discount codes yet.
                  </td>
                </tr>
              ) : (
                (codes.data ?? []).map((c) => (
                  <tr key={c.id} className="border-t border-foreground/10">
                    <td className="px-4 py-3 font-mono font-medium">
                      {c.code}
                      {c.code === "AYOBAMI-10" && (
                        <p className="mt-1 max-w-[240px] font-sans text-xs font-normal text-foreground/55">
                          One confirmed payment, then switches off. Activate again to allow one more use.
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">{c.percent}% off</td>
                    <td className="px-4 py-3">{useCounts[c.code] ?? 0}</td>
                    <td className="px-4 py-3">
                      <Switch
                        className="data-[state=checked]:bg-[hsl(var(--cta))]"
                        aria-label={`${c.code} active`}
                        checked={c.active}
                        onCheckedChange={(v) => patch.mutate({ id: c.id, values: { active: v } })}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Switch
                        className="data-[state=checked]:bg-[hsl(var(--cta))]"
                        aria-label={`${c.code} once per customer`}
                        checked={c.once_per_customer}
                        onCheckedChange={(v) => patch.mutate({ id: c.id, values: { once_per_customer: v } })}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${c.code}`}
                        onClick={() => setDeleting(c)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">Customers who used a code</h3>
        <p className="mt-1 text-xs text-foreground/55">
          Added automatically when a booking with a discount code is paid.
        </p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-foreground/10">
          <table className="w-full text-sm">
            <thead className="bg-[hsl(var(--surface))] text-foreground/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Booking</th>
                <th className="px-4 py-3 font-medium">Discount</th>
                <th className="px-4 py-3 font-medium">Paid</th>
              </tr>
            </thead>
            <tbody>
              {uses.isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-foreground/50">
                    Loading…
                  </td>
                </tr>
              ) : uses.isError ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-destructive">
                    Could not load code usage.
                  </td>
                </tr>
              ) : (uses.data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-foreground/50">
                    No one has used a discount code yet.
                  </td>
                </tr>
              ) : (
                (uses.data ?? []).map((u) => (
                  <tr key={u.id} className="border-t border-foreground/10">
                    <td className="px-4 py-3 whitespace-nowrap">{day(u.paid_at ?? u.created_at)}</td>
                    <td className="px-4 py-3">{u.contact_name ?? "—"}</td>
                    <td className="px-4 py-3">{u.contact_email ?? "—"}</td>
                    <td className="px-4 py-3 font-mono">
                      {u.discount_code} <span className="font-sans text-foreground/50">({u.discount_percent}%)</span>
                    </td>
                    <td className="px-4 py-3 font-mono">{u.booking_code ?? "—"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">−{naira(u.discount_amount)}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium">{naira(u.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.code}?</DialogTitle>
            <DialogDescription>
              Customers will no longer be able to use this code. Bookings that already used it keep their discount and
              stay in the list below.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => deleting && remove.mutate(deleting.id)}
            >
              {remove.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete code
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DiscountCodesSection;
