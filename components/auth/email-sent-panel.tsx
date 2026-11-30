import { MailCheck } from "lucide-react";

type EmailSentPanelProps = {
  email?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
};

export function EmailSentPanel({ email, children, action }: EmailSentPanelProps) {
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-success/10 text-success">
        <MailCheck className="size-5" aria-hidden />
      </span>
      <p className="mt-4 text-base font-semibold">Check your email</p>
      {email && <p className="mt-1 max-w-full truncate font-mono text-sm text-foreground">{email}</p>}
      <p className="mt-3 text-sm text-pretty text-muted-foreground">{children}</p>
      {action && <div className="mt-6 w-full">{action}</div>}
    </div>
  );
}
