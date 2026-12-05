"use client";
import { useEffect, useState } from "react";
import { PlusIcon } from "@/design-system/icons";
import { Badge, Button, Field, Input, PasswordInput, Spinner } from "@/design-system/primitives";
import { ConfirmDialog, Dialog, DropdownMenu, useToast } from "@/design-system/overlays";
import { EmptyState } from "@/design-system/states";
import { PASSKEYS, type PasskeyRecord } from "@/design-data/settings";
import { FingerprintIcon } from "./icons";

type AddStep = "auth" | "name" | "prompt" | "done";

export function PasskeysPanel({ initial = PASSKEYS }: { initial?: PasskeyRecord[] }) {
  const [keys, setKeys] = useState(initial);
  const [addOpen, setAddOpen] = useState(false);
  const [step, setStep] = useState<AddStep>("auth");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("This laptop");
  const [renaming, setRenaming] = useState<PasskeyRecord | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [removing, setRemoving] = useState<PasskeyRecord | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (step !== "prompt") return;
    const t = setTimeout(() => setStep("done"), 1800);
    return () => clearTimeout(t);
  }, [step]);

  function startAdd() {
    setStep("auth");
    setPw("");
    setName("This laptop");
    setAddOpen(true);
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button leadingIcon={<PlusIcon size={18} />} onClick={startAdd} aria-haspopup="dialog">
          Add a passkey
        </Button>
      </div>

      {keys.length === 0 ? (
        <EmptyState
          icon={<FingerprintIcon size={20} />}
          title="No passkeys yet"
          description="Add one to unlock with your fingerprint, face or device PIN instead of typing your master password."
          action={<Button onClick={startAdd}>Add a passkey</Button>}
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-raised">
          {keys.map((k) => (
            <li key={k.id} className="flex min-h-14 items-center gap-3 px-4 py-3">
              <span className="text-muted">
                <FingerprintIcon size={20} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-2 text-base text-text">
                  <span className="truncate">{k.name}</span>
                  {k.unlock ? <Badge tone="accent">Unlock and sign in</Badge> : <Badge>Sign in only</Badge>}
                </span>
                <span className="text-sm text-muted tabular">
                  Added {k.created}. Last used {k.lastUsed.toLowerCase()}.{k.synced ? " Synced by your device." : ""}
                </span>
              </span>
              <DropdownMenu>
                <DropdownMenu.Trigger aria-label={`Actions for ${k.name}`} tone="ghost">
                  <span aria-hidden="true">•••</span>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content side="bottom" align="end">
                  <DropdownMenu.Item
                    onSelect={() => {
                      setRenameValue(k.name);
                      setRenaming(k);
                    }}
                  >
                    Rename
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Item tone="danger" onSelect={() => setRemoving(k)}>
                    Remove
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <Dialog.Content size="sm">
          <Dialog.Close />
          <Dialog.Title>{step === "done" ? "Passkey added" : "Add a passkey"}</Dialog.Title>
          {step === "auth" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (pw) setStep("name");
              }}
            >
              <Dialog.Description>Confirm it&rsquo;s you with your master password.</Dialog.Description>
              <div className="mt-4">
                <Field>
                  <Field.Label>Master password</Field.Label>
                  <PasswordInput name="current" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
                </Field>
              </div>
              <Dialog.Footer>
                <Dialog.Close>Cancel</Dialog.Close>
                <Button type="submit" disabled={!pw}>
                  Continue
                </Button>
              </Dialog.Footer>
            </form>
          ) : null}
          {step === "name" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) setStep("prompt");
              }}
            >
              <Dialog.Description>A name helps you tell your passkeys apart later.</Dialog.Description>
              <div className="mt-4">
                <Field>
                  <Field.Label>Passkey name</Field.Label>
                  <Input name="passkey-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
              </div>
              <Dialog.Footer>
                <Dialog.Close>Cancel</Dialog.Close>
                <Button type="submit" disabled={!name.trim()}>
                  Create passkey
                </Button>
              </Dialog.Footer>
            </form>
          ) : null}
          {step === "prompt" ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center" aria-live="polite">
              <Spinner label="Waiting for your device" size="lg" />
              <p className="text-base text-text">Follow your device&rsquo;s prompt</p>
              <p className="text-sm text-muted">Use your fingerprint, face, screen lock or security key.</p>
              <Button variant="ghost" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
            </div>
          ) : null}
          {step === "done" ? (
            <>
              <Dialog.Description>
                You can now unlock on this device with its screen lock. Your master password still works everywhere.
              </Dialog.Description>
              <Dialog.Footer>
                <Button
                  onClick={() => {
                    setKeys((list) => [
                      ...list,
                      { id: `p${list.length + 10}`, name: name.trim(), created: "26 Nov 2026", lastUsed: "Just now", unlock: true, synced: false },
                    ]);
                    setAddOpen(false);
                  }}
                >
                  Done
                </Button>
              </Dialog.Footer>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog>

      <Dialog
        open={renaming !== null}
        onOpenChange={(o) => {
          if (!o) setRenaming(null);
        }}
      >
        <Dialog.Content size="sm">
          <Dialog.Close />
          <Dialog.Title>Rename passkey</Dialog.Title>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target = renaming;
              if (!target || !renameValue.trim()) return;
              setKeys((list) => list.map((k) => (k.id === target.id ? { ...k, name: renameValue.trim() } : k)));
              setRenaming(null);
              toast({ title: "Passkey renamed", tone: "success" });
            }}
          >
            <div className="mt-4">
              <Field>
                <Field.Label>Name</Field.Label>
                <Input name="rename" autoComplete="off" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
              </Field>
            </div>
            <Dialog.Footer>
              <Dialog.Close>Cancel</Dialog.Close>
              <Button type="submit" disabled={!renameValue.trim()}>
                Save name
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => {
          if (!o) setRemoving(null);
        }}
        title={removing ? `Remove “${removing.name}”?` : "Remove passkey?"}
        body="You won't be able to unlock with it any more. Also remove it from your device's passkey list to tidy up."
        confirmLabel="Remove passkey"
        tone="danger"
        onConfirm={() => {
          const target = removing;
          if (target) setKeys((list) => list.filter((k) => k.id !== target.id));
          toast({ title: "Passkey removed", tone: "success" });
        }}
      />
    </>
  );
}
