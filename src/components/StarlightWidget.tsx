import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ImagePlus, Maximize2, Minimize2, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StarlightAvatar } from "@/components/StarlightAvatar";
import { isStarlightChristmas, shouldWelcomeVisitor, STARLIGHT_WELCOME_KEY } from "@/lib/starlightWelcome";
import { cn } from "@/lib/utils";
import type { RentalItem } from "@/data/rentalCatalog";
import {
  addToStoredGearList,
  imageToDataUrl,
  loadStarlightData,
  readGearList,
  splitGearTokens,
  STARLIGHT_ADD_GEAR_EVENT,
  type StarlightMode,
} from "@/lib/starlightGear";
import { StarlightGearCards } from "@/components/starlight/StarlightGearCards";
import { StarlightStarters } from "@/components/starlight/StarlightStarters";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
const ThinkingIndicator = ({ label }: { label: string }) => (
  <div className="flex items-center gap-2 text-sm text-muted-foreground">
    <span className="flex gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-[#ddff35] animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
    <span className="animate-pulse">{label}</span>
  </div>
);

const FAQS = [
  "What light should I start with?",
  "How do I rent equipment here?",
  "What is the Shift The Light Masterclass?",
];

const PAGE_LABELS: Record<string, string> = {
  "/": "the home page",
  "/light-house": "the Light House page (rental catalogue, gear list, props, booking)",
  "/lighting-equipment": "the Equipment Database",
  "/control-apps": "the Control Apps page",
  "/learn": "the Learn page (Articles, Studio video lessons, Masterclass)",
  "/courses": "Studio, the video lesson library",
  "/company": "the Company portfolio page",
  "/articles": "the Articles page",
  "/masterclass": "the Shift The Light Masterclass page",
};

const describePage = (pathname: string) => {
  if (PAGE_LABELS[pathname]) return PAGE_LABELS[pathname];
  if (pathname.startsWith("/courses/")) return "a Studio video lesson";
  if (pathname.startsWith("/articles/")) return "an article page in Learn";
  if (pathname.startsWith("/lighting-equipment/")) return "an equipment detail page in the Equipment Database";
  return "the Everyone Can Light website";
};

const StarlightWidget = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState<Map<string, RentalItem>>(new Map());
  const [gearList, setGearList] = useState<Record<string, number>>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [input, setInput] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [christmas, setChristmas] = useState(() => isStarlightChristmas());
  const welcomedRef = useRef(false);
  const dragRef = useRef<{ moved: boolean }>({ moved: false });
  const panelRef = useRef<HTMLDivElement | null>(null);
  const focusInput = () =>
    panelRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();

  const { messages, sendMessage, setMessages, status, error, stop } = useChat({
    transport: new DefaultChatTransport({
      api: `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/starlight-chat`,
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        "Content-Type": "application/json",
      },
    }),
  });

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    const timer = window.setInterval(() => setChristmas(isStarlightChristmas()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let welcomed = welcomedRef.current;
    try {
      welcomed ||= sessionStorage.getItem(STARLIGHT_WELCOME_KEY) === "1";
    } catch { /* The greeting still works when browser storage is unavailable. */ }
    if (!shouldWelcomeVisitor(pathname, welcomed)) return;
    const timer = window.setTimeout(() => {
      welcomedRef.current = true;
      try { sessionStorage.setItem(STARLIGHT_WELCOME_KEY, "1"); } catch { /* Use the in-memory guard. */ }
      toast("Hey creator, welcome! I’m Starlight.", {
        id: "starlight-welcome",
        position: "top-right",
        description: "Take a look around, rent lighting gear and learn something new. I’m here if you need a hand",
        icon: <StarlightAvatar christmas={isStarlightChristmas()} className="h-8 w-8" />,
        classNames: {
          toast: "font-sans",
          title: "font-sans",
          description: "font-sans",
          actionButton: "font-sans",
          icon: "!h-8 !w-8 !mr-2 !self-start",
        },
        duration: 10000,
        closeButton: true,
        action: { label: "Ask Starlight", onClick: () => setOpen(true) },
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => focusInput(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (open && status === "ready") focusInput();
  }, [open, status]);

  useEffect(() => {
    if (!open || !fullScreen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullScreen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, fullScreen]);

  // The catalogue is only loaded once someone opens the chat.
  useEffect(() => {
    if (!open) return;
    setGearList(readGearList());
    loadStarlightData().then((data) => setItems(data.items)).catch(() => {});
  }, [open, pathname]);

  const ask = async (text: string, mode?: StarlightMode) => {
    const attached = photo;
    const value = text.trim() || (attached ? "How was this lit, and how can I recreate it?" : "");
    if (!value || busy) return;
    setInput("");
    setPhoto(null);
    const knowledge = await loadStarlightData().then((d) => d.knowledge).catch(() => undefined);
    const list = readGearList();
    setGearList(list);
    sendMessage(
      {
        text: value,
        files: attached ? [{ type: "file", mediaType: "image/jpeg", url: attached }] : undefined,
      },
      {
        body: {
          pageContext: describePage(pathname),
          mode: mode ?? (attached ? "look" : undefined),
          gearList: list,
          knowledge,
        },
      },
    );
  };

  const handleSubmit = (message: PromptInputMessage) => {
    void ask(message.text ?? input);
  };

  const attachPhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Please choose an image", { description: "Starlight can read photos and screenshots." });
      return;
    }
    try {
      setPhoto(await imageToDataUrl(file));
      focusInput();
    } catch {
      toast("That image could not be opened", { description: "Try a JPG or PNG screenshot instead." });
    }
  };

  const addGear = (item: RentalItem) => {
    if (pathname === "/light-house") {
      // Light House owns the Gear List while it is open, including its stock checks.
      window.dispatchEvent(new CustomEvent(STARLIGHT_ADD_GEAR_EVENT, { detail: { id: item.id } }));
      window.setTimeout(() => setGearList(readGearList()), 150);
      return;
    }
    if (!addToStoredGearList(item.id, item.stock)) {
      toast(`Only ${item.stock} in our Light House`, { description: item.name, duration: 2200 });
      return;
    }
    setGearList(readGearList());
    toast("Item added to Gear List", {
      description: item.name,
      duration: 4000,
      action: { label: "Open Gear List", onClick: () => navigate("/light-house") },
    });
  };

  /** Lets any page open Starlight, optionally with a question already asked. */
  useEffect(() => {
    const onExternalAsk = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      setOpen(true);
      if (text) setTimeout(() => void ask(text, /gear list/i.test(text) ? "audit" : undefined), 150);
    };
    window.addEventListener("starlight:ask", onExternalAsk);
    return () => window.removeEventListener("starlight:ask", onExternalAsk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, pathname, photo]);

  const MASCOT = 64;

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;
    dragRef.current = { moved: false };

    const move = (ev: PointerEvent) => {
      if (
        !dragRef.current.moved &&
        Math.abs(ev.clientX - e.clientX) < 4 &&
        Math.abs(ev.clientY - e.clientY) < 4
      )
        return;
      dragRef.current.moved = true;
      setDragging(true);
      setHovered(false);
      const x = Math.min(
        Math.max(ev.clientX - offsetX, 8),
        window.innerWidth - MASCOT - 8,
      );
      const y = Math.min(
        Math.max(ev.clientY - offsetY, 8),
        window.innerHeight - MASCOT - 8,
      );
      setPos({ x, y });
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
      if (!dragRef.current.moved) setOpen((v) => !v);
      dragRef.current.moved = false;
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const panelStyle = (() => {
    if (!pos) return undefined;
    const width = Math.min(384, window.innerWidth - 32);
    const height = Math.min(544, window.innerHeight - 128);
    const left = Math.min(Math.max(pos.x, 8), window.innerWidth - width - 8);
    const spaceAbove = pos.y - 8;
    const top =
      spaceAbove >= height
        ? pos.y - height - 8
        : Math.min(pos.y + MASCOT + 8, window.innerHeight - height - 8);
    return { left, top: Math.max(top, 8) } as React.CSSProperties;
  })();

  return (
    <>
      {/* Floating mascot */}
      <div
        className={cn(
          "fixed z-50 flex items-end gap-3",
          !pos && "bottom-5 left-5",
        )}
        style={pos ? { left: pos.x, top: pos.y } : undefined}
      >
        <Button
          variant="ghost"
          type="button"
          aria-label="Chat with Starlight (drag to move)"
          title="Drag me anywhere"
          onPointerDown={startDrag}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={cn(
            "group relative h-16 w-16 shrink-0 touch-none rounded-full p-0 hover:bg-transparent outline-none transition-transform duration-300",
            "hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
            dragging ? "scale-105 cursor-grabbing" : "cursor-grab",
            !open && !dragging && "starlight-bounce",
          )}
        >
          <span className="absolute inset-0 rounded-full bg-[#ddff35]/25 blur-xl starlight-glow" />
          <StarlightAvatar
            christmas={christmas}
            alt="Starlight, the Everyone Can Light AI lighting companion"
            className="relative h-16 w-16 select-none object-contain group-hover:starlight-dance"
          />
        </Button>

        {hovered && !open && !dragging && (
          <div className="mb-2 max-w-[15rem] animate-in fade-in slide-in-from-left-2 rounded-2xl border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg">
            Hello creator, I'm Starlight. Ready to guide you.
          </div>
        )}
      </div>

      {/* Chat panel */}
      {open && (
        <div
          ref={panelRef}
          data-testid="starlight-panel"
          style={fullScreen ? undefined : panelStyle}
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-background shadow-2xl",
            fullScreen
              ? "inset-0 h-[100dvh] w-screen rounded-none border-0"
              : "h-[min(34rem,calc(100vh-8rem))] w-[min(24rem,calc(100vw-2rem))] rounded-3xl border border-border",
            !pos && !fullScreen && "bottom-24 left-4",
          )}
        >

          <header className="flex items-center gap-3 border-b border-border px-4 py-3">
            <StarlightAvatar christmas={christmas} className="h-9 w-9 starlight-eyes" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Starlight</p>
              <p className="truncate text-xs text-muted-foreground">Your AI lighting companion</p>
            </div>
            <button
              type="button"
              aria-label="Clear chat"
              title="Clear chat"
              onClick={() => {
                if (busy) stop();
                setMessages([]);
                setInput("");
                setPhoto(null);
                setTimeout(() => focusInput(), 60);
              }}
              className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="size-4" />
            </button>
            <button
              type="button"
              aria-label={fullScreen ? "Exit full screen" : "Open Starlight full screen"}
              title={fullScreen ? "Return to pop-up" : "Open full screen"}
              onClick={() => setFullScreen((value) => !value)}
              className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {fullScreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="Close Starlight"
              onClick={() => {
                setOpen(false);
                setFullScreen(false);
              }}
              className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </header>

          <Conversation className="flex-1">
            <ConversationContent className="gap-5 p-4">
              {messages.length === 0 && (
                <StarlightStarters
                  faqs={FAQS}
                  hasGear={Object.keys(gearList).length > 0}
                  onAsk={(text, mode) => void ask(text, mode)}
                  onPickImage={() => fileRef.current?.click()}
                />
              )}

              {messages.map((message) => (
                <Message from={message.role} key={message.id}>
                  <MessageContent
                    className={cn(
                      message.role === "user" &&
                        "!bg-[#ddff35] !text-[#12140a] [&_*]:!text-[#12140a] font-medium",
                    )}
                  >
                    {message.parts.map((part, index) => {
                      if (part.type === "file" && part.mediaType.startsWith("image/")) {
                        return (
                          <img
                            key={index}
                            src={part.url}
                            alt="Reference frame you shared"
                            className="mb-2 max-h-44 w-auto rounded-xl object-contain"
                          />
                        );
                      }
                      if (part.type !== "text") return null;
                      if (message.role !== "assistant") {
                        return <MessageResponse key={index}>{part.text}</MessageResponse>;
                      }
                      const { text, ids } = splitGearTokens(part.text);
                      return (
                        <div key={index}>
                          <MessageResponse className="starlight-response">{text}</MessageResponse>
                          <StarlightGearCards
                            items={ids.map((id) => items.get(id)).filter((i): i is RentalItem => Boolean(i))}
                            gearList={gearList}
                            onAdd={addGear}
                          />
                        </div>
                      );
                    })}
                  </MessageContent>
                </Message>
              ))}

              {busy &&
                !(
                  status === "streaming" &&
                  messages[messages.length - 1]?.role === "assistant" &&
                  messages[messages.length - 1]?.parts.some(
                    (p) => p.type === "text" && p.text.length > 0,
                  )
                ) && (
                  <ThinkingIndicator
                    label={
                      status === "submitted"
                        ? "Starlight is thinking..."
                        : "Starlight is finding answers..."
                    }
                  />
                )}

              {messages.length > 0 && !busy && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setInput("");
                    focusInput();
                  }}
                  className="self-start text-xs text-muted-foreground underline decoration-[#ddff35] underline-offset-4 transition-colors hover:text-foreground"
                >
                  Clear chat & ask something new
                </button>
              )}

              {error && (
                <p className="text-sm text-destructive">
                  Starlight couldn't answer that just now. Please try again in a moment.
                </p>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div className="border-t border-border p-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void attachPhoto(e.currentTarget.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
            {photo && (
              <div className="mb-2 flex items-center gap-2 rounded-2xl border border-border p-2">
                <img src={photo} alt="Reference frame ready to send" className="h-12 w-12 rounded-lg object-cover" />
                <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                  Reference frame attached. Add a note, or just send it.
                </p>
                <button
                  type="button"
                  aria-label="Remove reference frame"
                  onClick={() => setPhoto(null)}
                  className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}
            <PromptInput onSubmit={handleSubmit}>
              <PromptInputTextarea
                value={input}
                onChange={(e) => setInput(e.currentTarget.value)}
                placeholder="Ask Starlight about lighting..."
              />
              <PromptInputFooter className="justify-between">
                <button
                  type="button"
                  aria-label="Share a reference frame"
                  title="Share a photo or screenshot of a look you like"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <ImagePlus className="size-4" />
                </button>
                <PromptInputSubmit status={status} onStop={stop} disabled={!input.trim() && !photo && !busy} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      )}
    </>
  );
};

export default StarlightWidget;