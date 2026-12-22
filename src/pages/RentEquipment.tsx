import SiteFooter from "@/components/SiteFooter";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import {
  ArrowRight,
  CalendarIcon,
  CheckCircle2,
  KeyRound,
  Lock,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Package,
  FileText,
  Upload,
  Trash2,
  X,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { matchesSearch } from "@/lib/searchMatch";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import SiteNav from "@/components/SiteNav";
import BookingSummaryDialog from "@/components/rental/BookingSummaryDialog";
import BookingStatusCard, { type BookingLookup } from "@/components/rental/BookingStatusCard";
import ManageBookingDialog from "@/components/rental/ManageBookingDialog";
import PropsDialog from "@/components/rental/PropsDialog";
import RentalTermsDialog from "@/components/rental/RentalTermsDialog";
import {
  OPERATOR_THRESHOLD,
  PERK_THRESHOLD,
  qualifiesForOperator,
  qualifiesForPerks,
} from "@/lib/rentalTerms";
import EmailVerifyField from "@/components/rental/EmailVerifyField";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import Seo from "@/components/Seo";
import starlightIcon from "@/assets/starlight.png.asset.json";
import { GEAR_LIST_KEY, STARLIGHT_ADD_GEAR_EVENT } from "@/lib/starlightGear";
import PrivacyPolicyDialog from "@/components/PrivacyPolicyDialog";
import { getEclGoKit, kitCart } from "@/data/eclGo";
import {
  RENTAL_CATEGORIES,
  formatNaira,
  getRentalItem,
  getSuggestionReason,
  getSuggestions,
  rentalCatalog,
  type RentalCategory,
} from "@/data/rentalCatalog";

import { discountAmount, readAppliedDiscount, storeAppliedDiscount, type AppliedDiscount } from "@/lib/rentalDiscount";

type Cart = Record<string, number>;
type Step = "details" | "kyc" | "payment";

const LOCATIONS = ["Lagos Island", "Lagos Mainland", "Outside Lagos"];
const STORAGE_KEY = GEAR_LIST_KEY;

type Reservation = {
  reference: string;
  booking_code: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  items: { name: string; qty: number; price: number; lineTotal: number }[];
  days: number;
  start_date: string | null;
  end_date: string | null;
  location: string;
  call_time: string;
  total: number;
  subtotal?: number;
  discount_code?: string | null;
  discount_amount?: number;
  status: string;
  runners: { name: string; phone: string; avatar_url: string | null } | null;
  rental_customers: { full_name: string; email: string } | null;
};

const QtyStepper = ({
  qty,
  onChange,
  size = "md",
}: {
  qty: number;
  onChange: (next: number) => void;
  size?: "sm" | "md";
}) => (
  <div
    className={cn(
      "inline-flex items-center rounded-full border border-border bg-background",
      size === "sm" ? "gap-1" : "gap-2"
    )}
  >
    <button
      type="button"
      aria-label="Decrease quantity"
      onClick={() => onChange(Math.max(0, qty - 1))}
      disabled={qty === 0}
      className={cn(
        "flex items-center justify-center rounded-full text-foreground/70 hover:text-foreground disabled:opacity-30",
        size === "sm" ? "w-7 h-7" : "w-8 h-8"
      )}
    >
      <Minus className="w-3.5 h-3.5" />
    </button>
    <span className="min-w-[1.5rem] text-center text-sm tabular-nums">{qty}</span>
    <button
      type="button"
      aria-label="Increase quantity"
      onClick={() => onChange(qty + 1)}
      className={cn(
        "flex items-center justify-center rounded-full text-foreground/70 hover:text-foreground",
        size === "sm" ? "w-7 h-7" : "w-8 h-8"
      )}
    >
      <Plus className="w-3.5 h-3.5" />
    </button>
  </div>
);

const RentEquipment = () => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All Gear" | RentalCategory>("All Gear");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [cart, setCart] = useState<Cart>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    } catch {
      return {};
    }
  });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [step, setStep] = useState<Step>("details");

  // Discount code
  const [discount, setDiscount] = useState<AppliedDiscount | null>(() => readAppliedDiscount());
  const [codeInput, setCodeInput] = useState("");
  const [checkingCode, setCheckingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const updateDiscount = (d: AppliedDiscount | null) => {
    setDiscount(d);
    storeAppliedDiscount(d);
  };

  // Reservation details
  const [dates, setDates] = useState<Date[] | undefined>();
  const [manualDays, setManualDays] = useState(1);
  const [location, setLocation] = useState("");
  const [callTime, setCallTime] = useState("07:00");

  // KYC
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+234");
  const [email, setEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [returning, setReturning] = useState<boolean | null>(null);
  const [checkingAccount, setCheckingAccount] = useState(false);
  const [idType, setIdType] = useState("");
  const [idImage, setIdImage] = useState<string | null>(null);
  const [idFileName, setIdFileName] = useState("");
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [kycStatus, setKycStatus] = useState<"idle" | "pending" | "rejected" | "approved">("idle");
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [paying, setPaying] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Manage / amend an existing booking
  const [manageOpen, setManageOpen] = useState(false);
  const [booking, setBooking] = useState<BookingLookup | null>(null);
  const [amending, setAmending] = useState(false);
  const [savedCart, setSavedCart] = useState<Cart | null>(null);
  const [payingDiff, setPayingDiff] = useState(false);
  const [propsOpen, setPropsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  // ECL Go: preload a kit and jump straight to date confirmation.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("go");
    if (!slug) return;
    const kit = getEclGoKit(slug);
    params.delete("go");
    const qs = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
    if (!kit) return;
    setCart(kitCart(kit));
    setStep("details");
    setSheetOpen(true);
    toast(`${kit.name} added`, { description: "Confirm your dates, or add more lights before checkout.", duration: 3500 });
  }, []);

  const clearGearList = () => {
    setCart({});
    localStorage.removeItem(STORAGE_KEY);
    updateDiscount(null);
    setStep("details");
    setSheetOpen(false);
    toast("Gear list cleared", { description: "Your list is now empty.", duration: 2500 });
  };

  // Verify payment when Paystack redirects back.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") ?? params.get("trxref");
    if (!reference) return;
    setCheckingPayment(true);
    supabase.functions
      .invoke("rental-verify", { body: { reference } })
      .then(({ data, error }) => {
        if (error) throw error;
        if (data?.paid) {
          setReservation(data.reservation as Reservation);
          setSummaryOpen(true);
          setCart({});
          updateDiscount(null);
          setAmending(false);
          setBooking(null);
          toast.success(
            data?.amendment ? "Booking updated" : "Reservation completed",
            {
              description: data?.amendment
                ? "Your added gear is now on the booking."
                : "A confirmation has been sent to your email.",
            }
          );
        } else {
          toast.error("Payment was not completed.");
        }
      })
      .catch(() => toast.error("We could not confirm your payment."))
      .finally(() => {
        setCheckingPayment(false);
        window.history.replaceState({}, "", "/light-house");
      });
  }, []);

  const cartIds = useMemo(() => Object.keys(cart).filter((id) => cart[id] > 0), [cart]);
  const cartCount = useMemo(
    () => cartIds.reduce((sum, id) => sum + cart[id], 0),
    [cartIds, cart]
  );
  const suggestions = useMemo(() => getSuggestions(cartIds), [cartIds]);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const days = useMemo(() => {
    if (dates && dates.length > 0) return dates.length;
    return manualDays;
  }, [dates, manualDays]);

  const lineItems = useMemo(
    () =>
      cartIds.map((id) => {
        const item = getRentalItem(id)!;
        return { ...item, qty: cart[id], lineTotal: item.price * cart[id] * days };
      }),
    [cartIds, cart, days]
  );
  const total = useMemo(() => lineItems.reduce((s, i) => s + i.lineTotal, 0), [lineItems]);

  const baseQty = useMemo(() => {
    const map: Cart = {};
    if (amending && booking) {
      for (const i of booking.reservation.items ?? []) map[i.id] = Number(i.qty) || 0;
    }
    return map;
  }, [amending, booking]);
  const paidTotal = booking?.reservation.total ?? 0;
  // A discount on the original booking stays as that naira amount; new gear is full price.
  const amendTotal = Math.max(0, total - (booking?.reservation.discount_amount ?? 0));
  const difference = amendTotal - paidTotal;
  const discountOff = discount ? discountAmount(total, discount.percent) : 0;
  const payable = total - discountOff;
  const amendmentChanged = useMemo(() => {
    if (!amending) return false;
    const ids = new Set([...Object.keys(baseQty), ...cartIds]);
    return Array.from(ids).some((id) => (cart[id] ?? 0) !== (baseQty[id] ?? 0));
  }, [amending, baseQty, cart, cartIds]);

  const startAmendment = () => {
    if (!booking) return;
    setSavedCart(cart);
    const next: Cart = {};
    for (const i of booking.reservation.items ?? []) next[i.id] = Number(i.qty) || 0;
    setCart(next);
    setDates(undefined);
    setManualDays(booking.reservation.days || 1);
    setAmending(true);
    setSheetOpen(false);
    toast("Change mode on", {
      description: "Add gear or swap for equal-or-higher value kit. Paid items stay on the booking.",
      duration: 2600,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelAmendment = () => {
    setAmending(false);
    setCart(savedCart ?? {});
    setSavedCart(null);
  };

  const payDifference = async () => {
    if (!booking) return;
    setPayingDiff(true);
    try {
      const { data, error } = await supabase.functions.invoke("rental-amend-initialize", {
        body: {
          bookingCode: booking.reservation.booking_code,
          email: booking.reservation.contact_email,
          items: lineItems.map((i) => ({ id: i.id, name: i.name, qty: i.qty })),
          callbackUrl: `${window.location.origin}/light-house`,
        },
      });
      if (error && !data) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      if (data?.applied) {
        toast.success("Booking updated", { description: "Equal-value swap — nothing more to pay." });
        setAmending(false);
        setBooking(null);
        setCart(savedCart ?? {});
        return;
      }
      window.location.href = data.authorization_url;
    } catch {
      toast.error("Could not start payment. Please try again.");
    } finally {
      setPayingDiff(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim();
    return rentalCatalog
      .filter(
        (i) =>
          (category === "All Gear" || i.category === category) &&
          matchesSearch(i.name, q)
      )
      .sort((a, b) => {
        // Available items first, then alphabetically within each group.
        if (a.comingSoon === b.comingSoon) return a.name.localeCompare(b.name);
        return a.comingSoon ? 1 : -1;
      });
  }, [query, category]);

  const [rentedOut, setRentedOut] = useState<Record<string, number>>({});
  useEffect(() => {
    // Reservation-based counts plus manual counts pushed from the admin
    // inventory ("Push to website"); take the higher of the two per item so
    // the same rental is never double-counted.
    Promise.all([
      supabase.rpc("rental_rented_out_counts" as never),
      supabase.from("light_house_availability" as never).select("item_id, rented_out"),
    ]).then(([rpcRes, manualRes]) => {
      const map: Record<string, number> = {};
      ((rpcRes.data as { item_id: string; qty: number }[] | null) ?? []).forEach(
        (r) => (map[r.item_id] = r.qty)
      );
      ((manualRes.data as { item_id: string; rented_out: number }[] | null) ?? []).forEach(
        (r) => (map[r.item_id] = Math.max(map[r.item_id] ?? 0, r.rented_out))
      );
      setRentedOut(map);
    });
    supabase.rpc("rental_next_available" as never).then(({ data }) => {
      const m: Record<string, string> = {};
      ((data as { item_id: string; available_from: string }[] | null) ?? []).forEach(
        (r) => (m[r.item_id] = r.available_from)
      );
      setNextAvail(m);
    });
  }, []);
  const [nextAvail, setNextAvail] = useState<Record<string, string>>({});
  const leftOf = (id: string, stock?: number) =>
    stock === undefined ? undefined : Math.max(0, stock - (rentedOut[id] ?? 0));

  const setQty = (id: string, next: number, itemName: string) => {
    const item = rentalCatalog.find((x) => x.id === id);
    const stock = item?.stock;
    if (stock !== undefined && next > stock && next > (cart[id] ?? 0)) {
      toast(`Only ${stock} in our Light House`, { description: itemName, duration: 2200 });
      return;
    }
    const left = leftOf(id, stock);
    if (left !== undefined && next > left && next > (cart[id] ?? 0)) {
      const from = nextAvail[id];
      toast("Currently rented out", {
        description: from
          ? `${itemName} is booked by another customer. You can pick dates from ${new Date(from + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.`
          : `${itemName} is booked by another customer. Some dates won't be available.`,
        duration: 3500,
      });
    }
    setCart((prev) => {
      const current = prev[id] ?? 0;
      const locked = baseQty[id] ?? 0;
      if (amending && next < current && next < locked) {
        toast("This item is already paid for", {
          description: "You can swap it for equal or higher value gear, but it can't be refunded.",
          duration: 2600,
        });
      }
      if (next > current) {
        toast("Item added to Gear List", { description: itemName, duration: 1500 });
      }
      const updated = { ...prev, [id]: next };
      if (next <= 0) delete updated[id];
      return updated;
    });
  };

  // Starlight's "Add" cards go through the same rules as the catalogue buttons.
  const addFromStarlight = useRef<(id: string) => void>(() => {});
  addFromStarlight.current = (id) => {
    const item = getRentalItem(id);
    if (item && !item.comingSoon) setQty(id, (cart[id] ?? 0) + 1, item.name);
  };
  useEffect(() => {
    const onAdd = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (id) addFromStarlight.current(id);
    };
    window.addEventListener(STARLIGHT_ADD_GEAR_EVENT, onAdd);
    return () => window.removeEventListener(STARLIGHT_ADD_GEAR_EVENT, onAdd);
  }, []);

  // Items in the gear list that are currently booked by someone else, and the earliest date they're free.
  const busyItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => {
        const item = rentalCatalog.find((x) => x.id === id);
        const left = leftOf(id, item?.stock);
        if (!item || left === undefined || q <= left) return null;
        return { id, name: item.name, from: nextAvail[id] };
      })
      .filter(Boolean) as { id: string; name: string; from?: string }[];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, rentedOut, nextAvail]);
  const earliestBookable = useMemo(() => {
    let d = new Date();
    d.setHours(0, 0, 0, 0);
    busyItems.forEach((b) => {
      if (!b.from) return;
      const f = new Date(b.from + "T00:00:00");
      if (f > d) d = f;
    });
    return d;
  }, [busyItems]);
  useEffect(() => {
    setDates((prev) => {
      if (!prev) return prev;
      const kept = prev.filter((x) => x >= earliestBookable);
      return kept.length === prev.length ? prev : kept;
    });
  }, [earliestBookable]);

  const sortedDates = useMemo(
    () => (dates ? [...dates].sort((a, b) => a.getTime() - b.getTime()) : []),
    [dates]
  );

  const handleIdUpload = (file: File) => {
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be under 8MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setIdImage(String(reader.result));
      setIdFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const checkEmail = async (value: string) => {
    const clean = value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
      setReturning(null);
      return;
    }
    setCheckingAccount(true);
    try {
      const { data } = await supabase.functions.invoke("rental-kyc", {
        body: { action: "check", email: clean },
      });
      const isReturning = Boolean(data?.returning);
      setReturning(isReturning);
      if (isReturning) {
        toast.success("Welcome back — we recognise you.", { duration: 5000 });
        if (data?.fullName && !fullName) setFullName(data.fullName);
        if (data?.phone && !phone) {
          const raw = String(data.phone);
          const match = raw.match(/^\+(234|254|233|971|44|27|1)/);
          if (match) setCountryCode(`+${match[1]}`);
          setPhone(raw.replace(/^\+\d{1,3}/, ""));
        }
        if (data?.status === "rejected") {
          setKycStatus("rejected");
          setRejectionReason(data?.rejectionReason ?? null);
        } else if (data?.status === "pending") {
          setKycStatus("pending");
        } else if (data?.status === "verified") {
          setKycStatus("approved");
          if (data?.customerId) setCustomerId(data.customerId);
        }
      } else {
        toast("Upload your ID to complete identity verification.", { duration: 5000 });
        setKycStatus("idle");
        setRejectionReason(null);
      }
    } finally {
      setCheckingAccount(false);
    }
  };

  const verifyIdentity = async () => {
    setTouched({ email: true, fullName: true, phone: true, idType: true, idImage: true });
    if (!emailVerified) {
      toast.error("Verify your email address first.");
      return;
    }
    if (!kycValid) {
      toast.error("Please complete every required field before continuing.");
      return;
    }
    setVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke("rental-kyc", {
        body: {
          action: "submit",
          fullName,
          email,
          phone: `${countryCode}${phone.replace(/\D/g, "").replace(/^0/, "")}`,
          idType: idType || undefined,
          idImage: idImage || undefined,
          endDate: sortedDates.length
            ? format(sortedDates[sortedDates.length - 1], "yyyy-MM-dd")
            : null,
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setCustomerId(data.customerId);
      if (data.status === "verified") {
        setKycStatus("approved");
        toast.success("Identity approved", { duration: 1800 });
        setStep("payment");
        return;
      }
      setKycStatus(data.status === "rejected" ? "rejected" : "pending");
      setRejectionReason(data.rejectionReason ?? null);
      if (data.status === "rejected") {
        setCooldown(300);
        toast.error("We couldn't approve this ID", {
          description: data.rejectionReason ?? undefined,
          duration: 6000,
        });
      } else {
        setCooldown(300);
      }
    } catch {
      toast.error("We could not verify your identity. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (kycStatus !== "pending" || !email) return;
    const poll = async () => {
      const { data } = await supabase.functions.invoke("rental-kyc", {
        body: { action: "status", email: email.trim() },
      });
      if (data?.customerId) setCustomerId(data.customerId);
      if (data?.status === "verified") {
        setKycStatus("approved");
        toast.success("Identity approved", { duration: 1800 });
        setStep("payment");
      } else if (data?.status === "rejected") {
        setKycStatus("rejected");
        setRejectionReason(data?.rejectionReason ?? null);
      }
    };
    const t = setInterval(poll, 10000);
    return () => clearInterval(t);
  }, [kycStatus, email]);

  const applyCode = async () => {
    const code = codeInput.trim();
    if (!code || checkingCode) return;
    setCheckingCode(true);
    setCodeError(null);
    try {
      const { data, error } = await supabase.functions.invoke("rental-discount", {
        body: { code, email: email.trim() || null },
      });
      if (error) throw error;
      if (data?.valid) {
        updateDiscount({ code: data.code, percent: Number(data.percent) });
        setCodeInput("");
        toast.success(`${data.code} applied — ${data.percent}% off`);
      } else {
        setCodeError(data?.message ?? "That discount code isn't valid.");
      }
    } catch {
      setCodeError("Could not check this code. Please try again.");
    } finally {
      setCheckingCode(false);
    }
  };

  const startPayment = async () => {
    if (!customerId) return;
    setPaying(true);
    try {
      const { data, error } = await supabase.functions.invoke("rental-initialize", {
        body: {
          customerId,
          days,
          location,
          callTime,
          startDate: sortedDates[0] ? format(sortedDates[0], "yyyy-MM-dd") : null,
          endDate: sortedDates.length
            ? format(sortedDates[sortedDates.length - 1], "yyyy-MM-dd")
            : null,
          items: lineItems.map((i) => ({ id: i.id, name: i.name, qty: i.qty })),
          discountCode: discount?.code ?? null,
          callbackUrl: `${window.location.origin}/light-house`,
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        if (data.discountInvalid) updateDiscount(null);
        return;
      }
      window.location.href = data.authorization_url;
    } catch {
      toast.error("Could not start payment. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  const datesValid = Boolean(dates && dates.length > 0);
  const detailsValid =
    datesValid && Boolean(location) && Boolean(callTime) && lineItems.length > 0;
  const kycBaseValid =
    emailVerified &&
    fullName.trim().length > 1 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
    phone.replace(/\D/g, "").length >= 10;
  const kycValid = kycBaseValid && (returning === true || (Boolean(idType) && Boolean(idImage)));
  // Perks follow the amount actually paid, the same figure the booking is checked against.
  const perksUnlocked = qualifiesForPerks(payable);
  const perkGap = Math.max(0, PERK_THRESHOLD - payable);
  const operatorUnlocked = qualifiesForOperator(payable);
  const operatorGap = Math.max(0, OPERATOR_THRESHOLD - payable);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex flex-col min-h-screen">
        <Seo
          title="Rent Lighting Equipment in Lagos — ECL Light Bank"
          description="Rent professional lights, stands, grips and modifiers from the ECL Light Bank. Build a gear list, pick your dates and get it delivered with a lighting operator."
          path="/light-house"
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "Service",
            name: "Lighting Equipment Rental",
            serviceType: "Lighting equipment rental",
            areaServed: "Lagos, Nigeria",
            provider: { "@type": "Organization", name: "Everyone Can Light" },
            url: "https://everyonecanlight.co/light-house",
          }}
        />
        <SiteNav />

        <main className="flex-1 px-4 sm:px-8 max-w-[1400px] mx-auto w-full py-8 sm:py-12">
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-3xl md:text-4xl font-semibold">Light House</h1>
              <p className="mt-3 text-foreground/60 text-sm md:text-base">
                The most affordable rental house in Lagos city.
              </p>
            </div>
          </header>

          <ManageBookingDialog
            open={manageOpen}
            onOpenChange={setManageOpen}
            onLoaded={(b) => {
              setBooking(b);
              setAmending(false);
            }}
          />

          <PropsDialog open={propsOpen} onOpenChange={setPropsOpen} />

          {booking && (
            <BookingStatusCard
              booking={booking}
              amending={amending}
              onAmend={startAmendment}
              onCancelAmend={cancelAmendment}
              onClose={() => {
                if (amending) cancelAmendment();
                setBooking(null);
              }}
            />
          )}

          {reservation && (
            <section className="mt-10 rounded-xl border border-primary/40 bg-[hsl(var(--surface))] p-6">
              <div className="flex items-center gap-2 text-primary">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-semibold">Reservation Completed</h2>
              </div>
              <p className="mt-1 text-sm text-foreground/60">
                {reservation.days} day
                {reservation.days > 1 ? "s" : ""} · Call time {reservation.call_time} ·{" "}
                {reservation.location}
              </p>
              {reservation.booking_code && (
                <div className="mt-4 inline-flex items-center gap-3 rounded-lg border border-foreground/15 bg-background px-4 py-3">
                  <span className="text-xs uppercase tracking-wider text-foreground/50">
                    Booking reference
                  </span>
                  <span className="font-mono text-lg font-semibold tracking-[0.2em]">
                    {reservation.booking_code}
                  </span>
                </div>
              )}
              <div className="mt-6 grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs uppercase tracking-wider text-foreground/50">Gear list</h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {reservation.items?.map((i) => (
                      <li key={i.name} className="flex justify-between gap-4">
                        <span className="text-foreground/80">
                          {i.qty} × {i.name}
                        </span>
                        <span className="tabular-nums">{formatNaira(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  {(reservation.discount_amount ?? 0) > 0 && (
                    <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm text-foreground/70">
                      <span>Discount ({reservation.discount_code})</span>
                      <span className="tabular-nums">−{formatNaira(reservation.discount_amount ?? 0)}</span>
                    </div>
                  )}
                  <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm font-medium">
                    <span>Total paid</span>
                    <span>{formatNaira(reservation.total)}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-wider text-foreground/50">
                    Lighting Operator assigned
                  </h3>
                  {reservation.runners ? (
                    <div className="mt-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-muted overflow-hidden flex items-center justify-center text-sm">
                        {reservation.runners.avatar_url ? (
                          <img
                            src={reservation.runners.avatar_url}
                            alt={reservation.runners.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          reservation.runners.name.charAt(0)
                        )}
                      </div>
                      <div className="text-sm">
                        <div className="font-medium">{reservation.runners.name}</div>
                        <a
                          href={`tel:${reservation.runners.phone}`}
                          className="text-foreground/60 hover:text-foreground"
                        >
                          {reservation.runners.phone}
                        </a>
                        <p className="mt-1 text-xs text-foreground/50">
                          Escorts your gear to location, monitors safety on set, and returns it to
                          the warehouse.
                        </p>
                      </div>
                    </div>
                  ) : (
                      <p className="mt-3 text-sm text-foreground/60">
                        {qualifiesForOperator(reservation.total)
                          ? "A lighting operator will be assigned and shared with you before your call time."
                          : `Rentals from ${formatNaira(OPERATOR_THRESHOLD)} include a lighting operator. This booking covers pick-up and monitoring only.`}
                      </p>
                  )}
                </div>
              </div>
              <div className="mt-6">
                <Button
                  variant="outline"
                  className="rounded-full gap-2"
                  onClick={() => setSummaryOpen(true)}
                >
                  View & download summary
                </Button>
              </div>
            </section>
          )}

          {reservation && (
            <BookingSummaryDialog
              reservation={reservation}
              open={summaryOpen}
              onOpenChange={setSummaryOpen}
            />
          )}

          {checkingPayment && (
            <p className="mt-8 flex items-center gap-2 text-sm text-foreground/60">
              <Loader2 className="w-4 h-4 animate-spin" /> Confirming your payment…
            </p>
          )}

          <div className="sticky top-0 z-40 -mx-4 sm:-mx-8 mt-10 border-b border-border bg-background/95 px-4 sm:px-8 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setPropsOpen(true)}
              className="gap-2 rounded-full px-5"
            >
              <Package className="w-4 h-4" />
              Props
            </Button>
            <Button
              variant="outline"
              onClick={() => setManageOpen(true)}
              className="gap-2 rounded-full px-5"
            >
              <KeyRound className="w-4 h-4" />
              Manage Booking
            </Button>
            <Button
              variant="action"
              onClick={() => setSheetOpen(true)}
              className="relative gap-2 rounded-full px-5"
            >
              <ShoppingBag className="w-4 h-4" />
              Gear List
              <ArrowRight className="w-4 h-4 -rotate-45" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 min-w-[1.25rem] h-5 px-1 rounded-full bg-foreground text-background text-xs flex items-center justify-center border border-background">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>

          <div className="mt-4 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
            <div className="relative w-full lg:w-[360px]">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/50"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the Light Bank"
                className="w-full bg-muted/40 border border-border rounded-full pl-11 pr-4 py-3 text-sm placeholder:text-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/30"
              />
            </div>
            <div className="w-full md:hidden">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCategoriesOpen((open) => !open)}
                aria-expanded={categoriesOpen}
                aria-controls="mobile-rental-categories"
                className="w-full justify-between rounded-md px-4"
              >
                <span className="min-w-0 truncate text-left">
                  Categories · {category}
                  {cartCount > 0 ? ` · ${cartCount} in gear list` : ""}
                </span>
                <ChevronDown
                  className={cn("h-4 w-4 shrink-0 transition-transform", categoriesOpen && "rotate-180")}
                />
              </Button>
              {categoriesOpen && (
                <nav id="mobile-rental-categories" className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {RENTAL_CATEGORIES.map((c) => (
                    <Button
                      key={c}
                      type="button"
                      variant={category === c ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setCategory(c);
                        setCategoriesOpen(false);
                      }}
                      className="h-auto min-h-9 justify-start whitespace-normal text-left"
                    >
                      {c}
                    </Button>
                  ))}
                </nav>
              )}
            </div>
            <nav className="hidden md:flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {RENTAL_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`transition-colors ${
                    category === c ? "text-foreground" : "text-foreground/55 hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </nav>
          </div>

          {suggestions.length > 0 && (
            <section className="mt-4 rounded-xl border border-border bg-[hsl(var(--surface))] p-4">
              <div className="flex items-start gap-3">
                <img
                  src={starlightIcon.url}
                  alt="Starlight, your lighting companion"
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-medium">Starlight suggests</span>
                    <span className="text-foreground/60">
                      {" "}· “I looked at the lights in your gear list — here's what I'd bring along
                      so nothing slows you down on set.”
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("starlight:ask", {
                          detail: {
                            text: "Based on the lights in my gear list, what else should I rent and why?",
                          },
                        })
                      )
                    }
                    className="mt-1 text-xs text-primary underline decoration-primary/60 underline-offset-4 hover:decoration-primary"
                  >
                    Not sure what you need? Ask Starlight
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSuggestionsOpen((v) => !v)}
                  aria-expanded={suggestionsOpen}
                  aria-label={suggestionsOpen ? "Hide Starlight suggestions" : "Show Starlight suggestions"}
                  className="ml-auto flex shrink-0 items-center gap-1 rounded-full border border-border px-2 py-1 text-xs text-foreground/70 md:hidden"
                >
                  {suggestions.length}
                  {suggestionsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>
              <div className={cn("mt-3 gap-3 overflow-x-auto pb-1 md:flex", suggestionsOpen ? "flex" : "hidden")}>
                {suggestions.map((s) => (
                  <div
                    key={s.id}
                    className="flex w-[300px] shrink-0 flex-col gap-2 rounded-lg border border-border bg-background p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded bg-white flex items-center justify-center p-1 shrink-0">
                        <img src={s.image} alt={s.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm truncate">{s.name}</p>
                        <p className="text-xs text-foreground/55">{formatNaira(s.price)} / day</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full disabled:opacity-50"
                        disabled={s.comingSoon}
                        onClick={() => setQty(s.id, (cart[s.id] ?? 0) + 1, s.name)}
                      >
                        {s.comingSoon ? "Not yet available" : "Add"}
                      </Button>
                    </div>
                    <p className="flex items-start gap-1.5 text-xs leading-relaxed text-foreground/60">
                      <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                      {getSuggestionReason(s.id)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-sm bg-card transition-shadow hover:shadow-lg"
              >
                <div className="aspect-square bg-white flex items-center justify-center p-6 overflow-hidden relative">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                  {item.comingSoon && (
                    <span className="absolute top-2 left-2 text-[10px] uppercase tracking-wide bg-foreground/80 text-background px-2 py-0.5 rounded">
                      Coming soon
                    </span>
                  )}
                </div>
                <div className="bg-[#373737] text-white text-center py-4 px-3 flex-1 flex flex-col items-center gap-3">
                  <p className="text-sm leading-snug">{item.name}</p>
                  <p className="text-sm font-medium text-white/90">
                    {formatNaira(item.price)}
                    <span className="text-white/50 text-xs"> / day</span>
                  </p>
                  {!item.comingSoon && item.stock !== undefined && (() => {
                    const left = leftOf(item.id, item.stock)!;
                    const rented = (rentedOut[item.id] ?? 0) > 0;
                    return (
                      <p className="text-[11px] text-white/60">
                        {item.stock} at Light House
                        {rented && (
                          <span className={left === 0 ? "text-destructive" : "text-primary"}>
                            {" · "}{left === 0 ? "Rented out for today" : `${left} left`}
                          </span>
                        )}
                        {rented && left === 0 && nextAvail[item.id] && (
                          <span className="block text-primary">
                            Available from {new Date(nextAvail[item.id] + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                      </p>
                    );
                  })()}
                  <div className="mt-auto pt-1">
                    {item.comingSoon ? (
                      <span className="text-xs text-white/50">Not yet available</span>
                    ) : (
                      <QtyStepper
                        size="sm"
                        qty={cart[item.id] ?? 0}
                        onChange={(n) => setQty(item.id, n, item.name)}
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <p className="mt-12 text-center text-foreground/60">No gear matches that search.</p>
          )}
        </main>

        <SiteFooter />
      </div>

      {amending && booking && !sheetOpen && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-slate-900 text-slate-100 px-6 py-4">
          <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <p className="font-medium">
                Changing booking{" "}
                <span className="font-mono tracking-[0.15em]">
                  {booking.reservation.booking_code}
                </span>
              </p>
              <p className="text-xs text-slate-400">
                Paid {formatNaira(paidTotal)} ·{" "}
                {difference > 0
                  ? `${formatNaira(difference)} to pay`
                  : difference < 0
                    ? "Below paid value — add or swap up"
                    : "No extra charge"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                className="text-slate-300 hover:text-slate-100 hover:bg-slate-800"
                onClick={cancelAmendment}
              >
                Cancel
              </Button>
              <Button className="rounded-full gap-2" onClick={() => setSheetOpen(true)}>
                Review changes
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {amending
                ? `Change booking ${booking?.reservation.booking_code ?? ""}`
                : step === "details"
                  ? "Your Gear List"
                  : step === "kyc"
                    ? "Confirm your identity"
                    : "Reservation summary"}
            </SheetTitle>
          </SheetHeader>

          {!amending && lineItems.length > 0 && (
            <div className="mt-3 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-foreground/70 hover:text-destructive"
                onClick={clearGearList}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear gear list
              </Button>
            </div>
          )}

          {lineItems.length === 0 ? (
            <p className="mt-8 text-sm text-foreground/60">
              Your gear list is empty. Add equipment to get started.
            </p>
          ) : (
            <div className="mt-6 space-y-8 pb-10">
              {amending && booking && (
                <>
                  <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-xs text-foreground/75">
                    <p className="flex items-center gap-2 font-medium text-foreground">
                      <Lock className="w-3.5 h-3.5 text-primary" /> Paid gear is locked
                    </p>
                    <p className="mt-2">
                      Your {booking.reservation.days} day
                      {booking.reservation.days > 1 ? "s" : ""} rental, pickup and call time stay as
                      booked. Add gear or swap for equal-or-higher value — we'll only charge the
                      difference.
                    </p>
                    <p className="mt-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-foreground/80">
                      Rental dates can't be changed once payment has been made. Need a different
                      date? Write to us at{" "}
                      <a
                        className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-2"
                        href="mailto:cx@everyonecanlight.com"
                      >
                        cx@everyonecanlight.com
                      </a>
                      .
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {lineItems.map((i) => {
                      const locked = baseQty[i.id] ?? 0;
                      return (
                        <li key={i.id} className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded bg-white flex items-center justify-center p-1 shrink-0">
                            <img src={i.image} alt={i.name} className="w-full h-full object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm truncate">{i.name}</p>
                            <p className="text-xs text-foreground/55">
                              {locked > 0 ? `${locked} paid for · ` : "New · "}
                              {formatNaira(i.price)} / day
                            </p>
                          </div>
                          <QtyStepper
                            size="sm"
                            qty={i.qty}
                            onChange={(n) => setQty(i.id, n, i.name)}
                          />
                        </li>
                      );
                    })}
                  </ul>

                  <div className="space-y-2 text-sm border-t border-border pt-4">
                    <div className="flex justify-between">
                      <span className="text-foreground/60">Already paid</span>
                      <span className="tabular-nums">{formatNaira(paidTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/60">New booking value</span>
                      <span className="tabular-nums">{formatNaira(amendTotal)}</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Balance to pay</span>
                      <span className="tabular-nums">
                        {formatNaira(Math.max(0, difference))}
                      </span>
                    </div>
                  </div>

                  {difference < 0 && (
                    <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground/80">
                      Your new gear list is worth less than what you've paid. Swaps must be for
                      equal or higher value — add gear back or choose a higher-value alternative.
                    </p>
                  )}

                  <div className="flex gap-3">
                    <Button variant="outline" onClick={cancelAmendment}>
                      Cancel
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={payingDiff || !amendmentChanged || difference < 0}
                      onClick={payDifference}
                    >
                      {payingDiff && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {difference > 0 ? `Pay ${formatNaira(difference)}` : "Confirm swap"}
                    </Button>
                  </div>
                </>
              )}

              {!amending && step === "details" && (
                <>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-foreground/50">
                      Rental dates
                      <span className="text-destructive"> *</span>
                    </Label>
                    <p className="mt-1 text-xs text-foreground/55">
                      Tip: tap each day you need the gear — select multiple dates for a multi-day
                      shoot.
                    </p>
                    <div
                      className={cn(
                        "mt-3 rounded-lg border",
                        touched.dates && !datesValid ? "border-destructive" : "border-border",
                      )}
                    >
                      <Calendar
                        mode="multiple"
                        selected={dates}
                        onSelect={(d) => {
                          setDates(d);
                          touch("dates");
                        }}
                        disabled={{ before: earliestBookable > new Date() ? earliestBookable : new Date() }}
                        className={cn("p-3 pointer-events-auto")}
                        classNames={{
                          day_today:
                            "bg-transparent text-foreground ring-1 ring-inset ring-primary/70 font-medium",
                          day_selected:
                            "bg-primary text-primary-foreground ring-0 hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                        }}
                      />
                    </div>
                    {busyItems.length > 0 && (
                      <div className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5 text-xs text-foreground/80">
                        <p className="font-medium text-destructive">Some gear is already rented out</p>
                        <ul className="mt-1 space-y-0.5">
                          {busyItems.map((b) => (
                            <li key={b.id}>
                              {b.name} is booked by a previous customer
                              {b.from
                                ? ` — available from ${new Date(b.from + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.`
                                : "."}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-1 text-foreground/60">Earlier dates are greyed out on the calendar.</p>
                      </div>
                    )}
                    {touched.dates && !datesValid && (
                      <p className="mt-2 text-xs text-destructive">
                        Select at least one rental date.
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm text-foreground/70">Rental days</span>
                      {dates && dates.length > 0 ? (
                        <span className="text-sm tabular-nums">{dates.length} selected</span>
                      ) : (
                        <QtyStepper
                          qty={manualDays}
                          onChange={(n) => setManualDays(Math.max(1, n))}
                        />
                      )}
                    </div>
                    {sortedDates.length > 0 && (
                      <p className="mt-2 text-xs text-foreground/55 flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        {format(sortedDates[0], "d MMM")} –{" "}
                        {format(sortedDates[sortedDates.length - 1], "d MMM yyyy")}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-4">
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-foreground/50">
                        LOCATION TO BE USED
                        <span className="text-destructive"> *</span>
                      </Label>
                      <Select
                        value={location}
                        onValueChange={(v) => {
                          setLocation(v);
                          touch("location");
                        }}
                      >
                        <SelectTrigger
                          className={cn(
                            "mt-2",
                            touched.location &&
                              !location &&
                              "border-destructive focus:ring-destructive"
                          )}
                          onBlur={() => touch("location")}
                        >
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent>
                          {LOCATIONS.map((l) => (
                            <SelectItem key={l} value={l}>
                              {l}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {touched.location && !location && (
                        <p className="mt-1.5 text-xs text-destructive">
                          Select where the equipment will be used.
                        </p>
                      )}
                    </div>
                    <div>
                      <Label
                        htmlFor="call-time"
                        className="text-xs uppercase tracking-wider text-foreground/50"
                      >
                        Call time for pickup
                        <span className="text-destructive"> *</span>
                      </Label>
                      <Input
                        id="call-time"
                        type="time"
                        min="05:30"
                        step={900}
                        value={callTime}
                        onChange={(e) => setCallTime(e.target.value)}
                        onBlur={() => touch("callTime")}
                        className={cn(
                          "mt-2 [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer",
                          touched.callTime &&
                            !callTime &&
                            "border-destructive focus-visible:ring-destructive"
                        )}
                      />
                      {touched.callTime && !callTime && (
                        <p className="mt-1.5 text-xs text-destructive">
                          Choose a pickup call time.
                        </p>
                      )}
                      <p className="mt-2 text-xs text-foreground/70">
                        The Light Bank opens from 5:30 AM. Note: returns after 11:00 PM attract a
                        full extra day's payment.
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs uppercase tracking-wider text-foreground/50">
                      Summary
                    </Label>
                    <ul className="mt-3 space-y-3">
                      {lineItems.map((i) => (
                        <li key={i.id} className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded bg-white flex items-center justify-center p-1 shrink-0">
                            <img
                              src={i.image}
                              alt={i.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm truncate">{i.name}</p>
                            <p className="text-xs text-foreground/55">
                              {formatNaira(i.price)} / day × {days} day{days > 1 ? "s" : ""}
                            </p>
                          </div>
                          <QtyStepper
                            size="sm"
                            qty={i.qty}
                            onChange={(n) => setQty(i.id, n, i.name)}
                          />
                          <button
                            type="button"
                            aria-label={`Remove ${i.name}`}
                            onClick={() => setQty(i.id, 0, i.name)}
                            className="text-foreground/40 hover:text-foreground"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 pt-4 border-t border-border flex justify-between text-sm font-medium">
                      <span>{discount ? "Subtotal" : "Total"} ({days} day{days > 1 ? "s" : ""})</span>
                      <span>{formatNaira(total)}</span>
                    </div>
                    {discount ? (
                      <div className="mt-3 space-y-2 text-sm" data-testid="discount-applied">
                        <div className="flex items-center justify-between gap-3 text-[hsl(var(--ux-success))]">
                          <span>
                            Discount {discount.code} ({discount.percent}% off)
                          </span>
                          <span className="tabular-nums">−{formatNaira(discountOff)}</span>
                        </div>
                        <div className="flex justify-between font-medium">
                          <span>Total to pay</span>
                          <span className="tabular-nums">{formatNaira(payable)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateDiscount(null)}
                          className="text-xs text-foreground/55 underline underline-offset-2 hover:text-foreground"
                        >
                          Remove discount code
                        </button>
                      </div>
                    ) : (
                      <form
                        className="mt-4"
                        onSubmit={(e) => {
                          e.preventDefault();
                          applyCode();
                        }}
                      >
                        <label htmlFor="discount-code" className="text-xs text-foreground/60">
                          Discount code
                        </label>
                        <div className="mt-1.5 flex gap-2">
                          <Input
                            id="discount-code"
                            value={codeInput}
                            onChange={(e) => {
                              setCodeInput(e.target.value.toUpperCase());
                              setCodeError(null);
                            }}
                            placeholder="Enter code"
                            maxLength={30}
                            autoComplete="off"
                            className="uppercase"
                          />
                          <Button type="submit" variant="outline" disabled={!codeInput.trim() || checkingCode}>
                            {checkingCode && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Apply
                          </Button>
                        </div>
                        {codeError && (
                          <p role="alert" className="mt-1.5 text-xs text-destructive">
                            {codeError}
                          </p>
                        )}
                      </form>
                    )}
                    <div
                      className={`mt-4 rounded-lg border p-3 text-xs leading-relaxed ${
                        perksUnlocked
                          ? "border-[hsl(var(--ux-success))]/40 bg-[hsl(var(--ux-success))]/5 text-foreground/80"
                          : "border-border bg-[hsl(var(--surface))] text-foreground/65"
                      }`}
                    >
                      {operatorUnlocked && perksUnlocked ? (
                        <>
                          <span className="font-semibold text-[hsl(var(--ux-success))]">Perks unlocked.</span> A Lighting
                          Operator follows your gear to set, and props are free on this booking.
                        </>
                      ) : perksUnlocked ? (
                        <>
                          <span className="font-semibold text-foreground">Free props unlocked.</span> Add{" "}
                          {formatNaira(operatorGap)} more to have a Lighting Operator follow your gear — included on
                          rentals from {formatNaira(OPERATOR_THRESHOLD)} up.
                        </>
                      ) : (
                        <>
                          <span className="font-semibold text-foreground">
                            Add {formatNaira(perkGap)} for free props
                          </span>{" "}
                          or {formatNaira(operatorGap)} to include a Lighting Operator, who follows the gear on rentals
                          from {formatNaira(OPERATOR_THRESHOLD)} up. Below that, pick-up and monitoring are yours to
                          handle.
                        </>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="action"
                    className="w-full"
                    onClick={() => {
                      if (!detailsValid) {
                        setTouched((t) => ({ ...t, dates: true, location: true, callTime: true }));
                        toast("Complete your details", {
                          description: !lineItems.length
                            ? "Add at least one item to your gear list."
                            : !datesValid
                              ? "Pick the date (or dates) you need the gear."
                              : !location
                                ? "Select the location the equipment will be used."
                                : "Choose a pickup call time.",
                          duration: 4000,
                        });
                        return;
                      }
                      setStep("kyc");
                    }}
                  >
                    Continue to Reservation
                  </Button>
                </>
              )}

              {!amending && step === "kyc" && (
                <>
                  <p className="text-sm text-foreground/75">
                    Start with your email address, we'll send you a 6-digit code to confirm it,
                    then only ask for what's still missing.
                  </p>
                  <p className="text-xs text-foreground/65">
                    Fields marked <span className="text-destructive">*</span> are required.
                  </p>

                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-foreground">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        Why do we need this information?
                        <ChevronDown className="ml-auto h-3.5 w-3.5 text-foreground/50 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-2 text-xs leading-relaxed text-foreground/70">
                        We verify first-time renters to protect you, our equipment owners, and the
                        equipment you rent. Your information is handled securely and used only for
                        verification and rental-related purposes.
                      </p>
                    </details>
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen(true)}
                      className="mt-3 text-xs text-foreground/60 underline decoration-foreground/30 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/60"
                    >
                      View Privacy &amp; Data Protection Policy
                    </button>
                  </div>
                  <PrivacyPolicyDialog open={privacyOpen} onOpenChange={setPrivacyOpen} />
                  <div className="grid gap-4">
                    <div>
                      <EmailVerifyField
                        email={email}
                        verified={emailVerified}
                        onEmailChange={(v) => {
                          setEmail(v);
                          setReturning(null);
                        }}
                        onUnverified={() => {
                          setEmailVerified(false);
                          setReturning(null);
                          setKycStatus("idle");
                          setRejectionReason(null);
                          setCustomerId(null);
                        }}
                        onVerified={(v) => {
                          setEmailVerified(true);
                          setEmail(v);
                          touch("email");
                          checkEmail(v);
                        }}
                      />
                      {checkingAccount && (
                        <p className="mt-2 text-xs text-foreground/55 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Checking your details…
                        </p>
                      )}
                      {!checkingAccount && returning === true && (
                        <p className="mt-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-foreground/90">
                          Welcome back — your ID is already on file, nothing else needed.
                        </p>
                      )}
                      {!checkingAccount && returning === false && (
                        <p className="mt-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground/70">
                          Upload a clear photo of your government ID so we can verify your identity.
                        </p>
                      )}
                    </div>
                    <div
                      className={cn(
                        "grid gap-4 transition-opacity",
                        returning === null
                          ? "opacity-40 pointer-events-none select-none"
                          : "opacity-100"
                      )}
                      aria-disabled={returning === null}
                    >
                      <div>
                        <Label htmlFor="kyc-name">
                          Full name (as it appears on your ID){" "}
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="kyc-name"
                          value={fullName}
                          required
                          disabled={returning === null}
                          onChange={(e) => setFullName(e.target.value)}
                          onBlur={() => touch("fullName")}
                          placeholder="Adebayo Johnson"
                          className={cn(
                            "mt-2",
                            touched.fullName &&
                              fullName.trim().length < 2 &&
                              "border-destructive focus-visible:ring-destructive"
                          )}
                        />
                        {touched.fullName && fullName.trim().length < 2 && (
                          <p className="mt-1.5 text-xs text-destructive">
                            Please enter your full name as it appears on your ID.
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="kyc-phone">
                          Phone number <span className="text-destructive">*</span>
                        </Label>
                        <div className="mt-2 flex gap-2">
                          <Select
                            value={countryCode}
                            onValueChange={setCountryCode}
                            disabled={returning === null}
                          >
                            <SelectTrigger className="w-[110px] shrink-0">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="+234">🇳🇬 +234</SelectItem>
                              <SelectItem value="+1">🇺🇸 +1</SelectItem>
                              <SelectItem value="+44">🇬🇧 +44</SelectItem>
                              <SelectItem value="+27">🇿🇦 +27</SelectItem>
                              <SelectItem value="+254">🇰🇪 +254</SelectItem>
                              <SelectItem value="+233">🇬🇭 +233</SelectItem>
                              <SelectItem value="+971">🇦🇪 +971</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            id="kyc-phone"
                            inputMode="tel"
                            required
                            value={phone}
                            disabled={returning === null}
                            onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ""))}
                            onBlur={() => touch("phone")}
                            placeholder="801 234 5678"
                            className={cn(
                              touched.phone &&
                                phone.replace(/\D/g, "").length < 10 &&
                                "border-destructive focus-visible:ring-destructive"
                            )}
                          />
                        </div>
                        {touched.phone && phone.replace(/\D/g, "").length < 10 && (
                          <p className="mt-1.5 text-xs text-destructive">
                            Enter a valid phone number (at least 10 digits).
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className={cn(
                        "grid gap-4 transition-opacity",
                        returning === false
                          ? "opacity-100"
                          : "opacity-40 pointer-events-none select-none"
                      )}
                      aria-disabled={returning !== false}
                    >
                        <div>
                          <Label>
                            Government issued ID type{" "}
                            {returning === false && <span className="text-destructive">*</span>}
                          </Label>
                          <Select
                            value={idType}
                            onValueChange={(v) => {
                              setIdType(v);
                              touch("idType");
                            }}
                            disabled={returning !== false}
                          >
                            <SelectTrigger
                              className={cn(
                                "mt-2",
                                returning === false &&
                                  touched.idType &&
                                  !idType &&
                                  "border-destructive"
                              )}
                            >
                              <SelectValue placeholder="Select ID type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Passport">International Passport</SelectItem>
                              <SelectItem value="Drivers License">Driver's License</SelectItem>
                              <SelectItem value="NIN">NIN Slip or NIN Card</SelectItem>
                            </SelectContent>
                          </Select>
                          {returning === false && touched.idType && !idType && (
                            <p className="mt-1.5 text-xs text-destructive">
                              Choose the ID document you'll upload.
                            </p>
                          )}
                        </div>
                        <div>
                          <Label>
                            Upload a clear image of your ID{" "}
                            {returning === false && <span className="text-destructive">*</span>}
                          </Label>
                          <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleIdUpload(f);
                            }}
                          />
                          <button
                            type="button"
                            disabled={returning !== false}
                            onClick={() => fileRef.current?.click()}
                            className={cn(
                              "mt-2 w-full rounded-lg border border-dashed border-border py-6 text-sm text-foreground/60 hover:text-foreground hover:border-foreground/40 flex flex-col items-center gap-2",
                              returning === false &&
                                touched.idImage &&
                                !idImage &&
                                "border-destructive text-destructive"
                            )}
                          >
                            <Upload className="w-4 h-4" />
                            {idFileName || "Choose an image (JPG or PNG, max 8MB)"}
                          </button>
                          {idImage && (
                            <img
                              src={idImage}
                              alt="ID preview"
                              className="mt-3 w-full max-h-48 object-contain rounded-lg border border-border"
                            />
                          )}
                          {returning === false && touched.idImage && !idImage && (
                            <p className="mt-1.5 text-xs text-destructive">
                              An image of your ID is required to verify you.
                            </p>
                          )}
                        </div>
                    </div>
                  </div>

                  {kycStatus === "pending" && (
                    <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
                      <div className="flex items-center gap-2 font-medium">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Hang tight — we're confirming your identity
                      </div>
                      <p className="mt-2 text-foreground/65 text-xs">
                        Our team is reviewing your document now. This page updates automatically
                        once it's approved.
                      </p>
                      {cooldown > 0 && (
                        <p className="mt-2 text-xs text-foreground/55">
                          You can resubmit in {Math.floor(cooldown / 60)}:
                          {String(cooldown % 60).padStart(2, "0")}
                        </p>
                      )}
                    </div>
                  )}

                  {kycStatus === "rejected" && (
                    <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
                      <div className="font-medium text-destructive">
                        We couldn't approve this ID
                      </div>
                      <p className="mt-2 text-xs text-foreground/75">
                        Reason: {rejectionReason ?? "Identity concerns"}
                      </p>
                      <p className="mt-2 text-xs text-foreground/75">
                        Upload a clearer, valid document and try again, or write to us at{" "}
                        <a
                          className="inline-block rounded bg-foreground/10 px-1.5 py-0.5 font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-2 hover:text-primary"
                          href="mailto:cx@everyonecanlight.com"
                        >
                          cx@everyonecanlight.com
                        </a>{" "}
                        to dispute this decision.
                      </p>
                    </div>
                  )}

                  {kycStatus === "approved" && (
                    <div className="flex items-center gap-2 text-sm text-emerald-500">
                      <CheckCircle2 className="w-4 h-4" /> Approved
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setStep("details")}>
                      Back
                    </Button>
                    <Button
                      variant="action"
                      className="flex-1"
                      disabled={
                        !kycValid ||
                        verifying ||
                        kycStatus === "pending" ||
                        (kycStatus === "rejected" && cooldown > 0)
                      }
                      onClick={verifyIdentity}
                    >
                      {verifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {kycStatus === "pending"
                        ? "Awaiting approval…"
                        : cooldown > 0 && kycStatus === "rejected"
                          ? `Try again in ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, "0")}`
                          : returning === true && kycStatus === "approved"
                            ? "Proceed"
                            : "Confirm my identity"}
                    </Button>
                  </div>
                </>
              )}

              {!amending && step === "payment" && (
                <>
                  <div className="flex items-center gap-2 text-sm text-[hsl(var(--ux-success))]">
                    <CheckCircle2 className="w-4 h-4" /> Identity verified
                  </div>
                  <div className="rounded-lg border border-border p-4 text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-foreground/60">Name</span>
                      <span>{fullName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/60">Pickup</span>
                      <span>
                        {location} · {callTime}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/60">Days</span>
                      <span>{days}</span>
                    </div>
                    {sortedDates.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-foreground/60">Dates</span>
                        <span>
                          {format(sortedDates[0], "d MMM")} –{" "}
                          {format(sortedDates[sortedDates.length - 1], "d MMM yyyy")}
                        </span>
                      </div>
                    )}
                  </div>
                  <ul className="space-y-2 text-sm">
                    {lineItems.map((i) => (
                      <li key={i.id} className="flex justify-between gap-4">
                        <span className="text-foreground/80">
                          {i.qty} × {i.name}
                        </span>
                        <span className="tabular-nums">{formatNaira(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  {discount && (
                    <div className="pt-4 border-t border-border space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-foreground/60">Subtotal</span>
                        <span className="tabular-nums">{formatNaira(total)}</span>
                      </div>
                      <div className="flex justify-between text-[hsl(var(--ux-success))]">
                        <span>
                          Discount {discount.code} ({discount.percent}% off)
                        </span>
                        <span className="tabular-nums">−{formatNaira(discountOff)}</span>
                      </div>
                    </div>
                  )}
                  <div className="pt-4 border-t border-border flex justify-between font-medium">
                    <span>Total due</span>
                    <span>{formatNaira(payable)}</span>
                  </div>
                  <div className="rounded-lg border border-border bg-[hsl(var(--surface))] p-3">
                    <label className="flex items-start gap-3 text-xs leading-relaxed text-foreground/80">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[hsl(var(--action))]"
                      />
                      <span>
                        I have read and accept the rental{" "}
                        <button
                          type="button"
                          onClick={() => setTermsOpen(true)}
                          className="font-medium text-[hsl(var(--action))] underline decoration-[hsl(var(--action))] underline-offset-2"
                        >
                          Terms &amp; Conditions
                        </button>
                        .
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setTermsOpen(true)}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs text-foreground/60 hover:text-foreground"
                    >
                      <FileText className="w-3.5 h-3.5" /> View / download the T&amp;C document
                    </button>
                  </div>
                  <Button
                    variant="action"
                    className="w-full"
                    disabled={paying || !termsAccepted}
                    onClick={startPayment}
                  >
                    {paying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Pay {formatNaira(payable)}
                  </Button>
                  <p className="text-xs text-foreground/50 text-center">
                    Secure checkout by Paystack. A confirmation email follows your payment.
                  </p>
                </>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <RentalTermsDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        accepted={termsAccepted}
        onAccept={() => setTermsAccepted(true)}
      />
    </div>
  );
};

export default RentEquipment;