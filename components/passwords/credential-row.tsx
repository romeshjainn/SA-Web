"use client";

import { KeyRound, Star, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Credential } from "@/lib/types";
import type { CredentialHealth } from "@/lib/password-health";
import { hostOf, lastUsedLabel } from "@/lib/credentials";
import { SiteMark } from "@/components/passwords/site-mark";
import { HealthIndicator } from "@/components/passwords/health-indicator";
import { QuickCopyButton } from "@/components/passwords/quick-copy-button";

type CredentialRowProps = {
  credential: Credential;
  health?: CredentialHealth;
  onOpen: () => void;
  onPasswordCopied: () => void;
  menu: React.ReactNode;
  variant?: "default" | "account";
};

export function CredentialRow({ credential, health, onOpen, onPasswordCopied, menu, variant = "default" }: CredentialRowProps) {
  const account = variant === "account";
  const host = hostOf(credential.url);
  const secondary = account ? credential.name : credential.username;

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 px-3 py-2.5 transition-colors duration-150 hover:bg-muted/50 md:px-4",
        account ? "min-h-14 pl-16 md:pl-17" : "min-h-16"
      )}
    >
      {!account && <SiteMark credential={credential} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpen}
            className="truncate text-left text-sm font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {account ? credential.username || "No username" : credential.name}
          </button>
          {credential.favorite && <Star className="size-3.5 shrink-0 fill-warning text-warning" role="img" aria-label="Pinned" />}
          <HealthIndicator health={health} display="dots" className="md:hidden" />
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {secondary || host || "No username"}
          {secondary && host && <span className="hidden sm:inline"> · {host}</span>}
        </p>
      </div>

      <div className="hidden w-36 shrink-0 md:block">
        <p className="font-mono text-sm tracking-wider text-muted-foreground" aria-label="Password hidden">
          ••••••••••
        </p>
        <HealthIndicator health={health} display="text" />
      </div>

      <p className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums lg:block">
        {lastUsedLabel(credential.lastUsedAt)}
      </p>

      <div className="relative z-10 flex shrink-0 items-center gap-0.5">
        {credential.username ? (
          <QuickCopyButton
            label="username"
            itemName={credential.name}
            value={credential.username}
            icon={User}
            className="hidden md:inline-flex md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
          />
        ) : (
          <span className="hidden size-8 md:block" aria-hidden />
        )}
        <QuickCopyButton label="password" itemName={credential.name} value={credential.password} icon={KeyRound} onCopied={onPasswordCopied} />
        {menu}
      </div>
    </li>
  );
}
