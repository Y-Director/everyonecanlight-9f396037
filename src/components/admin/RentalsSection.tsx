import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Eye, Loader2, Search, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { logActivity } from "@/lib/activityLog";
import DiscountCodesSection from "@/components/admin/DiscountCodesSection";

type GearItem = { name: string; qty: number; price: number; lineTotal: number };

type Row = {
  id: string;
  reference: string;
  booking_code: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  items: GearItem[];
  days: number;
  start_date: string | null;
  end_date: string | null;
  location: string;
  call_time: string;
  total: number;
  discount_code: string | null;
  discount_amount: number;
  status: string;
  fulfilment_status: string;
  checked_out_at: string | null;
  returned_at: string | null;
  paid_at: string | null;
  created_at: string;
  runners: { name: string; phone: string; avatar_url: string | null } | null;
  rental_customers: {
    full_name: string;
    email: string;
    phone: string;
    id_type: string | null;
    id_image_path: string | null;
    kyc_status: string;
  } | null;
};

type Identity = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  id_type: string | null;
  id_image_path: string | null;
  kyc_status: string;
  rejection_reason: string | null;
  created_at: string;
};

const REJECT_REASONS = [
  "Unclear image upload",
  "Expired identity document",
  "Unapproved due to identity concerns",
  "False document uploaded",
];

type SortKey = "created_at" | "contact_name" | "contact_email" | "contact_phone" | "total";

const FULFILMENT = [
  { value: "awaiting_pickup", label: "Awaiting pickup" },
  { value: "rented_out", label: "Rented out" },
  { value: "returned", label: "Rental returned" },
  { value: "attention_needed", label: "Attention needed" },
] as const;

const fulfilmentLabel = (v: string) =>
  FULFILMENT.find((f) => f.value === v)?.label ?? "Awaiting pickup";

const fulfilmentStyle = (v: string) =>
  v === "rented_out"
    ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
    : v === "returned"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : v === "attention_needed"
        ? "bg-red-500/15 text-red-400 border-red-500/30"
        : "bg-foreground/5 text-foreground/60 border-foreground/20";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

const statusStyle = (status: string) =>
  status === "confirmed"
    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
    : status === "failed"
      ? "bg-red-500/15 text-red-400 border-red-500/30"
      : "bg-amber-500/15 text-amber-400 border-amber-500/30";

const RentalsSection = ({ partnerOnly = false }: { partnerOnly?: boolean }) => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [asc, setAsc] = useState(false);
  const [fulfilment, setFulfilment] = useState("all");
  const [active, setActive] = useState<Row | null>(null);
  const [idUrl, setIdUrl] = useState<string | null>(null);
  const [tab, setTab] = useState<"bookings" | "identity" | "discounts">("bookings");
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [identitiesLoading, setIdentitiesLoading] = useState(false);
  const [identityUrls, setIdentityUrls] = useState<Record<string, string>>({});
  const [rejecting, setRejecting] = useState<Identity | null>(null);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0]);
  const [deletingIdentity, setDeletingIdentity] = useState<Identity | null>(null);
  const [resettingIdentity, setResettingIdentity] = useState(false);

  const deleteIdentity = async () => {
    if (!deletingIdentity || resettingIdentity) return;
    setResettingIdentity(true);
    try {
      const { data, error } = await supabase.functions.invoke("rental-identity-reset", {
        body: { customerId: deletingIdentity.id },
      });
      if (error || !data?.ok) throw new Error("reset failed");
      setDeletingIdentity(null);
      setIdUrl(null);
      if (data.fileDeleted === false) {
        toast.warning("Verification reset, but the old file could not be removed. The customer can upload again.");
      } else {
        toast.success("Identity deleted. The customer can upload a new ID and verify again.");
      }
      await Promise.all([loadIdentities(), load()]);
    } catch {
      toast.error("Could not delete this identity. Please try again.");
    } finally {
      setResettingIdentity(false);
    }
  };


  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("rental_reservations")
      .select(
        "id, reference, booking_code, contact_name, contact_email, contact_phone, items, days, start_date, end_date, location, call_time, total, discount_code, discount_amount, status, fulfilment_status, checked_out_at, returned_at, paid_at, created_at, runners(name, phone, avatar_url), rental_customers(full_name, email, phone, id_type, id_image_path, kyc_status)",
      );
    if (partnerOnly) query = query.eq("status", "confirmed");
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(500);
    setLoading(false);
    if (error) {
      toast.error("Could not load reservations");
      return;
    }
    setRows((data ?? []) as unknown as Row[]);
  }, [partnerOnly]);

  const loadIdentities = useCallback(async () => {
    setIdentitiesLoading(true);
    const { data, error } = await supabase
      .from("rental_customers")
      .select("id, full_name, email, phone, id_type, id_image_path, kyc_status, rejection_reason, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    setIdentitiesLoading(false);
    if (error) {
      toast.error("Could not load identities");
      return;
    }
    const list = (data ?? []) as Identity[];
    setIdentities(list);
    const urls: Record<string, string> = {};
    await Promise.all(
      list
        .filter((i) => i.id_image_path)
        .map(async (i) => {
          const { data: signed } = await supabase.storage
            .from("kyc-ids")
            .createSignedUrl(i.id_image_path as string, 600);
          if (signed?.signedUrl) urls[i.id] = signed.signedUrl;
        }),
    );
    setIdentityUrls(urls);
  }, []);

  const setIdentityStatus = async (row: Identity, status: string, reason: string | null) => {
    const { error } = await supabase
      .from("rental_customers")
      .update({
        kyc_status: status,
        rejection_reason: reason,
        reviewed_at: new Date().toISOString(),
        verified_at: status === "verified" ? new Date().toISOString() : null,
      })
      .eq("id", row.id);
    if (error) {
      toast.error("Could not update this identity");
      return;
    }
    const approved = status === "verified";
    toast.success(approved ? "Identity approved" : "Identity rejected");
    // Tell the customer, log it, and email the admins.
    void logActivity({
      category: "identity",
      event: approved ? "identity_approved" : "identity_rejected",
      title: `Identity ${approved ? "approved" : "rejected"} — ${row.full_name}`,
      summary: approved
        ? `${row.full_name} (${row.email}) can now complete rentals.`
        : `${row.full_name} (${row.email}) was rejected: ${reason ?? "no reason given"}.`,
      severity: approved ? "info" : "warning",
      entityType: "rental_customer",
      entityId: row.id,
      lines: [
        { label: "Customer", value: `${row.full_name} · ${row.email}` },
        { label: "ID type", value: row.id_type ?? "—" },
        ...(approved ? [] : [{ label: "Reason", value: reason ?? "—" }]),
      ],
      customer: {
        email: row.email,
        templateName: approved ? "identity-approved" : "identity-rejected",
        templateData: { customerName: row.full_name, reason: reason ?? undefined },
        idempotencyKey: `identity-${status}-${row.id}-${Date.now()}`,
      },
    });
    setRejecting(null);
    loadIdentities();
  };

  useEffect(() => {
    load();
  }, [load]);

  const setFulfilmentStatus = async (row: Row, value: string) => {
    const patch: {
      fulfilment_status: string;
      checked_out_at?: string;
      returned_at?: string;
    } = { fulfilment_status: value };
    if (value === "rented_out") patch.checked_out_at = new Date().toISOString();
    if (value === "returned") patch.returned_at = new Date().toISOString();
    setRows((prev) => prev.map((r) => (r.id === row.id ? ({ ...r, ...patch } as Row) : r)));
    const { error } = await supabase.from("rental_reservations").update(patch).eq("id", row.id);
    if (error) {
      toast.error("Could not update this booking");
      load();
      return;
    }
    toast.success(`Marked as ${fulfilmentLabel(value).toLowerCase()}`);
    if (value === "returned" && row.fulfilment_status !== "returned") {
      const to = String(row.contact_email ?? row.rental_customers?.email ?? "").trim().toLowerCase();
      if (to) {
        void supabase.functions
          .invoke("rental-returned-email", {
            body: { reservationId: row.id },
          })
          .then(({ data, error: e }) => {
            if (e || !data?.sent) toast.error("Return saved, but the thank-you email could not be sent");
            else toast.success("Thank-you email sent to the renter");
          });
      }
    }
    void logActivity({
      category: "rentals",
      event: "fulfilment_updated",
      title: `Booking ${row.booking_code ?? row.reference} marked ${fulfilmentLabel(value).toLowerCase()}`,
      summary: `${row.contact_name ?? "Customer"} · ${naira(row.total)}`,
      severity: value === "attention_needed" ? "critical" : "info",
      entityType: "rental_reservation",
      entityId: row.id,
      lines: [
        { label: "Booking reference", value: String(row.booking_code ?? row.reference) },
        { label: "Customer", value: `${row.contact_name ?? "—"} · ${row.contact_email ?? "—"}` },
        { label: "New status", value: fulfilmentLabel(value) },
      ],
    });
  };

  useEffect(() => {
    if (tab === "identity") loadIdentities();
  }, [tab, loadIdentities]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (fulfilment !== "all" && (r.fulfilment_status ?? "awaiting_pickup") !== fulfilment) return false;
      if (!q) return true;
      return [
        r.booking_code,
        r.reference,
        r.contact_name ?? r.rental_customers?.full_name,
        r.contact_email ?? r.rental_customers?.email,
        r.contact_phone ?? r.rental_customers?.phone,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
    list = [...list].sort((a, b) => {
      const get = (r: Row) => {
        if (sortKey === "total") return r.total;
        if (sortKey === "created_at") return r.created_at;
        if (sortKey === "contact_name") return (r.contact_name ?? r.rental_customers?.full_name ?? "").toLowerCase();
        if (sortKey === "contact_email") return (r.contact_email ?? r.rental_customers?.email ?? "").toLowerCase();
        return (r.contact_phone ?? r.rental_customers?.phone ?? "").toLowerCase();
      };
      const av = get(a);
      const bv = get(b);
      if (av === bv) return 0;
      return (av > bv ? 1 : -1) * (asc ? 1 : -1);
    });
    return list;
  }, [rows, query, status, fulfilment, sortKey, asc]);

  const openRow = async (row: Row) => {
    setActive(row);
    setIdUrl(null);
    const path = row.rental_customers?.id_image_path;
    if (!path) return;
    const { data, error } = await supabase.storage.from("kyc-ids").createSignedUrl(path, 60);
    if (error) {
      toast.error("Could not open the ID image");
      return;
    }
    setIdUrl(data.signedUrl);
  };


  return (
    <>
      <div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: "Reservations", value: rows.length },
            { label: "Confirmed", value: rows.filter((r) => r.status === "confirmed").length },
            {
              label: "Revenue collected",
              value: naira(
                rows.filter((r) => r.status === "confirmed").reduce((s, r) => s + r.total, 0),
              ),
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-foreground/10 bg-[hsl(var(--surface))] p-5"
            >
              <div className="text-xs uppercase tracking-wider text-foreground/50">{s.label}</div>
              <div className="mt-2 text-2xl font-semibold">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid sm:grid-cols-3 gap-4">
          {[
            {
              label: "Rented out",
              value: rows.filter((r) => r.fulfilment_status === "rented_out").length,
              key: "rented_out",
            },
            {
              label: "Returned to bank",
              value: rows.filter((r) => r.fulfilment_status === "returned").length,
              key: "returned",
            },
            {
              label: "Attention needed",
              value: rows.filter((r) => r.fulfilment_status === "attention_needed").length,
              key: "attention_needed",
            },
          ].map((s) => (
            <button
              key={s.label}
              onClick={() => {
                setTab("bookings");
                setFulfilment((cur) => (cur === s.key ? "all" : s.key));
              }}
              className={`text-left rounded-xl border p-5 transition ${
                fulfilment === s.key
                  ? "border-[hsl(var(--cta))] bg-[hsl(var(--cta))]/10"
                  : "border-foreground/10 bg-[hsl(var(--surface))] hover:border-foreground/25"
              }`}
            >
              <div className="text-xs uppercase tracking-wider text-foreground/50">{s.label}</div>
              <div className="mt-2 text-2xl font-semibold">{s.value}</div>
            </button>
          ))}
        </div>

        <div className="mt-8 flex gap-2 border-b border-foreground/10">
          {(partnerOnly ? (["bookings"] as const) : (["bookings", "identity", "discounts"] as const)).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm capitalize border-b-2 -mb-px ${
                tab === t
                  ? "border-[hsl(var(--cta))] text-foreground"
                  : "border-transparent text-foreground/50 hover:text-foreground/80"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "discounts" && !partnerOnly && <DiscountCodesSection />}

        {tab === "identity" && (
          <div className="mt-6 overflow-x-auto rounded-xl border border-foreground/10">
            <table className="w-full text-sm">
              <thead className="bg-[hsl(var(--surface))] text-foreground/60">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Govt ID</th>
                  <th className="px-4 py-3 font-medium">Document</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Review</th>
                </tr>
              </thead>
              <tbody>
                {identitiesLoading && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-foreground/50">
                      <Loader2 className="w-5 h-5 animate-spin inline" />
                    </td>
                  </tr>
                )}
                {!identitiesLoading && identities.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-foreground/50">
                      No identities submitted yet.
                    </td>
                  </tr>
                )}
                {identities.map((i) => (
                  <tr key={i.id} className="border-t border-foreground/10 align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium">{i.full_name}</div>
                      <div className="text-foreground/50">{i.email}</div>
                      <div className="text-foreground/50">{i.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-foreground/70">{i.id_type ?? "—"}</td>
                    <td className="px-4 py-3">
                      {identityUrls[i.id] ? (
                        <a href={identityUrls[i.id]} target="_blank" rel="noreferrer">
                          <img
                            src={identityUrls[i.id]}
                            alt={`Government ID for ${i.full_name}`}
                            className="h-16 rounded border border-foreground/10"
                          />
                        </a>
                      ) : (
                        <span className="text-foreground/50">No image</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-1 text-xs capitalize ${
                          i.kyc_status === "verified"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : i.kyc_status === "rejected"
                              ? "bg-red-500/15 text-red-400 border-red-500/30"
                              : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                        }`}
                      >
                        {i.kyc_status}
                      </span>
                      {i.rejection_reason && (
                        <div className="mt-1 text-xs text-foreground/50">{i.rejection_reason}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => setIdentityStatus(i, "verified", null)}
                          disabled={i.kyc_status === "verified" || !i.id_image_path}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!i.id_image_path}
                          onClick={() => {
                            setRejecting(i);
                            setRejectReason(REJECT_REASONS[0]);
                          }}
                        >
                          Reject
                        </Button>
                        <Button size="sm" variant="destructive" disabled={!i.id_image_path}
                          onClick={() => setDeletingIdentity(i)}>
                          <Trash2 className="mr-1 h-4 w-4" />Delete identity
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "bookings" && (
        <>
        <div className="mt-8 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search booking code, name, email or phone"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="md:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={fulfilment} onValueChange={setFulfilment}>
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All gear states</SelectItem>
              {FULFILMENT.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="created_at">Sort by date</SelectItem>
              <SelectItem value="contact_name">Sort by name</SelectItem>
              <SelectItem value="contact_email">Sort by email</SelectItem>
              <SelectItem value="contact_phone">Sort by phone</SelectItem>
              <SelectItem value="total">Sort by amount</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => setAsc((v) => !v)} title={asc ? "Ascending" : "Descending"}>
            <ArrowUpDown className="w-4 h-4" />
          </Button>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-foreground/10">
          <table className="w-full text-sm">
            <thead className="bg-[hsl(var(--surface))] text-foreground/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">Booking</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Dates</th>
                <th className="px-4 py-3 font-medium">Call time</th>
                <th className="px-4 py-3 font-medium">Lighting Operator</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Gear</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-foreground/50">
                    <Loader2 className="w-5 h-5 animate-spin inline" />
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-foreground/50">
                    No reservations match this search.
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id} className="border-t border-foreground/10 align-top">
                  <td className="px-4 py-3 font-mono tracking-wider">
                    {r.booking_code ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">
                      {r.contact_name ?? r.rental_customers?.full_name ?? "—"}
                    </div>
                    <div className="text-foreground/50">
                      {r.contact_email ?? r.rental_customers?.email}
                    </div>
                    <div className="text-foreground/50">
                      {r.contact_phone ?? r.rental_customers?.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {r.start_date ?? "—"}
                    {r.end_date && r.end_date !== r.start_date ? ` → ${r.end_date}` : ""}
                    <div className="text-foreground/50">
                      {r.days} day{r.days > 1 ? "s" : ""} · {r.location}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-foreground/70">{r.call_time}</td>
                  <td className="px-4 py-3 text-foreground/70">
                    {r.runners ? (
                      <>
                        <div>{r.runners.name}</div>
                        <div className="text-foreground/50">{r.runners.phone}</div>
                      </>
                    ) : (
                      "Unassigned"
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">{naira(r.total)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-1 text-xs capitalize ${statusStyle(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={r.fulfilment_status ?? "awaiting_pickup"}
                      onValueChange={(v) => setFulfilmentStatus(r, v)}
                    >
                      <SelectTrigger
                        className={`h-8 w-[168px] rounded-full border text-xs ${fulfilmentStyle(
                          r.fulfilment_status ?? "awaiting_pickup",
                        )}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FULFILMENT.map((f) => (
                          <SelectItem key={f.value} value={f.value}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {r.fulfilment_status === "rented_out" && r.checked_out_at && (
                      <div className="mt-1 text-xs text-foreground/45">
                        Out {new Date(r.checked_out_at).toLocaleDateString()}
                      </div>
                    )}
                    {r.fulfilment_status === "returned" && r.returned_at && (
                      <div className="mt-1 text-xs text-foreground/45">
                        Back {new Date(r.returned_at).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" onClick={() => openRow(r)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      <Dialog open={Boolean(deletingIdentity)} onOpenChange={(open) => !open && !resettingIdentity && setDeletingIdentity(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete identity?</DialogTitle>
            <DialogDescription>
              This removes {deletingIdentity?.full_name}’s uploaded ID and clears their verification result.
              They can upload the correct file and verify again. Their bookings and payment history stay unchanged.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={resettingIdentity} onClick={() => setDeletingIdentity(null)}>Cancel</Button>
            <Button variant="destructive" disabled={resettingIdentity} onClick={deleteIdentity}>
              {resettingIdentity && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete identity
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejecting)} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject identity</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {rejecting?.full_name} will see this reason and can dispute it by email.
          </p>
          <Select value={rejectReason} onValueChange={setRejectReason}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REJECT_REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="destructive"
            onClick={() => rejecting && setIdentityStatus(rejecting, "rejected", rejectReason)}
          >
            Reject identity
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(active)} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-mono tracking-wider">
              {active?.booking_code ?? active?.reference}
            </DialogTitle>
          </DialogHeader>
          {active && (
            <div className="space-y-6 text-sm">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Customer</div>
                  <div className="mt-1 font-medium">{active.contact_name ?? active.rental_customers?.full_name}</div>
                  <div className="text-muted-foreground">{active.contact_email ?? active.rental_customers?.email}</div>
                  <div className="text-muted-foreground">{active.contact_phone ?? active.rental_customers?.phone}</div>
                  <div className="mt-1 text-muted-foreground">
                    ID: {active.rental_customers?.id_type ?? "—"} · KYC {active.rental_customers?.kyc_status}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Booking</div>
                  <div className="mt-1">
                    {active.days} day{active.days > 1 ? "s" : ""} · {active.location}
                  </div>
                  <div className="text-muted-foreground">Call time {active.call_time}</div>
                  <div className="text-muted-foreground">
                    {active.start_date ?? "—"}
                    {active.end_date && active.end_date !== active.start_date ? ` → ${active.end_date}` : ""}
                  </div>
                  <div className="text-muted-foreground">Payment ref {active.reference}</div>
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Gear list</div>
                <ul className="mt-2 space-y-1">
                  {active.items?.map((i, idx) => (
                    <li key={idx} className="flex justify-between gap-4">
                      <span>
                        {i.name} × {i.qty}
                      </span>
                      <span>{naira(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                {active.discount_amount > 0 && (
                  <div className="mt-3 flex justify-between border-t pt-3 text-muted-foreground">
                    <span>Discount ({active.discount_code})</span>
                    <span>−{naira(active.discount_amount)}</span>
                  </div>
                )}
                <div className="mt-3 flex justify-between border-t pt-3 font-semibold">
                  <span>Total paid</span>
                  <span>{naira(active.total)}</span>
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Government ID
                </div>
                {idUrl ? (
                  <img
                    src={idUrl}
                    alt="Customer government ID"
                    className="mt-2 max-h-72 rounded-lg border"
                  />
                ) : (
                  <p className="mt-2 text-muted-foreground">
                    {active.rental_customers?.id_image_path
                      ? "Generating a temporary secure link…"
                      : "No ID on file."}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Links expire after 60 seconds and are never shared publicly.
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RentalsSection;
