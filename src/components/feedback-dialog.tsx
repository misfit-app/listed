import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";

type FeedbackType = "bug" | "feature_request" | "other";

const schema = z.object({
  message: z.string().trim().min(1).max(5000),
  email: z.string().trim().email().max(255).optional(),
});

export function FeedbackLink({ className = "" }: { className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>("bug");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [pageContext, setPageContext] = useState<string | null>(null);

  const routerPath = useRouterState({ select: (state) => state.location.href });

  useEffect(() => {
    if (!open) return;
    setPageContext(routerPath);
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, [open, routerPath]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse({
      message,
      email: userId ? undefined : email.trim() === "" ? undefined : email,
    });
    if (!parsed.success) {
      toast.error(t("feedback.errors.invalid"));
      return;
    }

    setPending(true);
    const { error } = await supabase.from("feedback").insert({
      user_id: userId,
      email: userId ? null : (parsed.data.email ?? null),
      type,
      message: parsed.data.message,
      page_context: pageContext,
    });
    setPending(false);

    if (error) {
      toast.error(t("feedback.errors.failed"));
      return;
    }

    toast.success(t("feedback.thanks"));
    setMessage("");
    setEmail("");
    setType("bug");
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`label-caps text-muted-foreground transition-colors hover:text-foreground ${className}`}
      >
        {t("feedback.link")}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{t("feedback.title")}</DialogTitle>
            <DialogDescription>{t("feedback.subtitle")}</DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="feedback-type" className="label-caps text-muted-foreground">
                {t("feedback.typeLabel")}
              </label>
              <select
                id="feedback-type"
                value={type}
                onChange={(event) => setType(event.target.value as FeedbackType)}
                className="mt-2 w-full border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              >
                <option value="bug">{t("feedback.types.bug")}</option>
                <option value="feature_request">{t("feedback.types.feature")}</option>
                <option value="other">{t("feedback.types.other")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="feedback-message" className="label-caps text-muted-foreground">
                {t("feedback.messageLabel")}
              </label>
              <textarea
                id="feedback-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                maxLength={5000}
                required
                placeholder={t("feedback.messagePlaceholder")}
                className="mt-2 w-full border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
              />
            </div>

            {userId ? null : (
              <div>
                <label htmlFor="feedback-email" className="label-caps text-muted-foreground">
                  {t("feedback.emailLabel")}
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={255}
                  placeholder={t("feedback.emailPlaceholder")}
                  className="mt-2 w-full border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-4 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="label-caps text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={pending}
                className="label-caps border border-foreground px-4 py-2 transition-colors hover:bg-foreground hover:text-background disabled:opacity-50"
              >
                {pending ? t("feedback.sending") : t("feedback.submit")}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
