import { useState } from "react";
import { Link, Navigate, Outlet, useOutletContext, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useGaffersLabData, useGaffersLabMember, type GaffersLabData } from "@/hooks/useGaffersLab";
import { moduleProgress, modulePassed, type GlMember } from "@/lib/gafferslab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import Seo from "@/components/Seo";

export type GaffersLabContext = GaffersLabData & { userId: string; member: GlMember };
export const useGaffersLab = () => useOutletContext<GaffersLabContext>();

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-16">{children}</div>
);

const ApplicationForm = ({ userId, email, suggestedName }: { userId: string; email: string; suggestedName: string }) => {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(suggestedName);
  const [phone, setPhone] = useState("");
  const [motivation, setMotivation] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2 || phone.trim().length < 7) {
      toast.error("Please enter your full name and a phone number.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("gafferslab_members").insert({
      user_id: userId,
      email,
      full_name: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 30),
      motivation: motivation.trim().slice(0, 1500),
    });
    setBusy(false);
    if (error) {
      toast.error("We could not send your application. Please try again.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["gafferslab-member", userId] });
  };

  return (
    <Centered>
      <h1 className="text-3xl font-medium tracking-tight">Apply to GaffersLab</h1>
      <p className="mt-2 text-sm leading-relaxed text-foreground/60">
        Tell us a little about yourself. Every application is reviewed before the programme opens for you.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="gl-name">Full name</Label>
          <Input id="gl-name" required maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gl-phone">Phone number (WhatsApp)</Label>
          <Input id="gl-phone" required type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gl-why">Why do you want to join GaffersLab?</Label>
          <Textarea id="gl-why" rows={5} maxLength={1500} value={motivation} onChange={(e) => setMotivation(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy} className="w-full rounded-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send application"}
        </Button>
      </form>
    </Centered>
  );
};

const GaffersLabLayout = () => {
  const { session, loading: authLoading } = useAuthSession();
  const userId = session?.user.id;
  const member = useGaffersLabMember(userId);
  const approved = member.data?.status === "approved";
  const data = useGaffersLabData(userId, approved);
  const { position, lessonId } = useParams();

  if (!authLoading && !session) return <Navigate to="/gafferslab/auth" replace />;

  let progress: { label: string; value: number } | null = null;
  if (data.data) {
    const { modules, lessons, done, attempts } = data.data;
    const lessonModuleId = lessons.find((l) => l.id === lessonId)?.module_id;
    const current = modules.find((m) => (lessonModuleId ? m.id === lessonModuleId : String(m.position) === position));
    if (current) {
      progress = {
        label: `Module ${current.position}`,
        value: moduleProgress(lessons.filter((l) => l.module_id === current.id), done, modulePassed(attempts, current.id)),
      };
    } else {
      const passed = modules.filter((m) => modulePassed(attempts, m.id)).length;
      progress = {
        label: `${passed} of ${modules.length} modules`,
        value: modules.length ? Math.round((passed / modules.length) * 100) : 0,
      };
    }
  }

  let body: React.ReactNode;
  if (authLoading || member.isLoading || (approved && data.isLoading)) {
    body = <Centered><Loader2 className="mx-auto h-6 w-6 animate-spin text-foreground/50" /></Centered>;
  } else if (member.isError || data.isError) {
    body = <Centered><p className="text-center text-foreground/70">We could not load GaffersLab. Please refresh the page.</p></Centered>;
  } else if (!member.data) {
    body = (
      <ApplicationForm
        userId={userId!}
        email={session!.user.email ?? ""}
        suggestedName={(session!.user.user_metadata?.full_name as string) ?? (session!.user.user_metadata?.display_name as string) ?? ""}
      />
    );
  } else if (member.data.status === "pending") {
    body = (
      <Centered>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-foreground/10"><Clock className="h-4 w-4" /></span>
        <h1 className="mt-4 text-3xl font-medium tracking-tight">Application received</h1>
        <p className="mt-2 leading-relaxed text-foreground/60">
          Thanks, {member.data.full_name}. The GaffersLab team is reviewing your application. Once you are approved, your modules will appear here.
        </p>
      </Centered>
    );
  } else if (member.data.status === "rejected") {
    body = (
      <Centered>
        <h1 className="text-3xl font-medium tracking-tight">Not this time</h1>
        <p className="mt-2 leading-relaxed text-foreground/60">
          Your application was not accepted for this intake. You are welcome to keep learning through the free articles and courses from Everyone Can Light.
        </p>
        <Button asChild variant="outline" className="mt-6 w-fit rounded-full"><Link to="/learn">Go to Learn</Link></Button>
      </Centered>
    );
  } else {
    body = <Outlet context={{ ...data.data!, userId: userId!, member: member.data } satisfies GaffersLabContext} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Seo title="GaffersLab — Powered by Everyone Can Light" description="GaffersLab is a 6-week intensive lighting lab for beginners, powered by Everyone Can Light." path="/gafferslab" />
      <header className="sticky top-0 z-20 border-b border-foreground/10 bg-background">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Link to="/gafferslab" className="flex shrink-0 flex-col leading-tight">
            <span className="text-lg font-semibold tracking-tight">GaffersLab</span>
            <span className="text-[11px] text-foreground/50">Powered by Everyone Can Light</span>
          </Link>
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            {progress && (
              <div className="w-32 sm:w-56" data-testid="gl-progress">
                <div className="flex items-center justify-between gap-2 text-xs text-foreground/60">
                  <span className="truncate">{progress.label}</span>
                  <span className="font-medium text-foreground">{progress.value}%</span>
                </div>
                <Progress value={progress.value} aria-label={`${progress.label} progress`} className="mt-1 h-2 bg-foreground/15 [&>div]:bg-[hsl(var(--cta))]" />
              </div>
            )}
            {session && (
              <Button variant="ghost" size="sm" onClick={() => void supabase.auth.signOut()} aria-label="Sign out">
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            )}
          </div>
        </div>
      </header>
      {body}
    </div>
  );
};

export default GaffersLabLayout;
