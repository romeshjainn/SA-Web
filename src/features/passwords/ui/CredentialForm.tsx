"use client";

import { useState } from "react";
import {
  Button,
  Checkbox,
  EmailField,
  FieldHint,
  FieldLabel,
  FieldRoot,
  Input,
  PasswordInput,
  PhoneField,
  Select,
  Switch,
  Textarea,
} from "@/design-system/primitives";
import { PlusIcon, TrashIcon } from "@/design-system/icons";
import { Sheet, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import {
  CREDENTIAL_TYPE_LABEL,
  FOLDERS,
  savedEmailSuggestions,
  savedPhoneSuggestions,
  serviceGroups,
  type Credential,
  type CredentialType,
} from "@/design-data/passwords";
import { GeneratorPanel } from "./Generator";

const TYPES = Object.keys(CREDENTIAL_TYPE_LABEL) as CredentialType[];

export interface CredentialFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing. */
  item?: Credential;
}

/** Create / edit sheet. Fields follow the item type; the generator opens inline (no modal-on-modal). */
export function CredentialFormSheet({ open, onOpenChange, item }: CredentialFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        {open ? <FormBody key={item?.id ?? "new"} item={item} onDone={() => onOpenChange(false)} /> : null}
      </Sheet.Content>
    </Sheet>
  );
}

function FormBody({ item, onDone }: { item?: Credential; onDone: () => void }) {
  const { toast } = useToast();
  const [type, setType] = useState<CredentialType>(item?.type ?? "login");
  const [secret, setSecret] = useState(item?.secret ?? "");
  const [genOpen, setGenOpen] = useState(false);
  const [email, setEmail] = useState(item?.email ?? "");
  const [phone, setPhone] = useState(item?.phone ?? "");
  const [fields, setFields] = useState(item?.customFields ?? []);
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const editing = Boolean(item);
  const newEmail = email !== "" && !savedEmailSuggestions.some((s) => s.value === email);
  const newPhone = phone !== "" && !savedPhoneSuggestions.some((s) => s.value === phone);
  const secretLabel = type === "pin" ? "PIN" : type === "api-key" ? "Key" : type === "wifi" ? "Wi-Fi password" : "Password";

  return (
    <form
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        toast({ title: editing ? "Changes saved" : "Password added", tone: "success" });
        onDone();
      }}
    >
      <Sheet.Title>{editing ? `Edit ${item?.title}` : "Add password"}</Sheet.Title>
      <Sheet.Description>Encrypted on this device before it's saved.</Sheet.Description>

      <div className="mt-6 flex flex-col gap-5 pb-6">
        {!editing ? (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-text">Type</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                  className={cx(
                    "min-h-touch rounded-pill border px-4 text-sm transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                    type === t ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-text",
                  )}
                >
                  {CREDENTIAL_TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        <FieldRoot required>
          <FieldLabel>Title</FieldLabel>
          <Input defaultValue={item?.title} placeholder={type === "wifi" ? "Home Wi-Fi" : "Service name"} />
        </FieldRoot>

        {type === "login" || type === "api-key" || type === "pin" ? (
          <FieldRoot>
            <FieldLabel>Service group</FieldLabel>
            <Select defaultValue={item?.groupId ?? ""}>
              <option value="">No group</option>
              {serviceGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              <option value="__new">New group…</option>
            </Select>
            <FieldHint>Keep several accounts for the same service together.</FieldHint>
          </FieldRoot>
        ) : null}

        {type === "login" ? (
          <>
            <FieldRoot>
              <FieldLabel>Website</FieldLabel>
              <Input type="url" inputMode="url" defaultValue={item?.url} placeholder="https://" className="font-mono" />
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Username</FieldLabel>
              <Input defaultValue={item?.username} autoComplete="off" spellCheck={false} autoCapitalize="none" />
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Email</FieldLabel>
              <EmailField suggestions={savedEmailSuggestions} value={email} onValueChange={setEmail} />
              {newEmail ? <Checkbox label="Save for suggestions" description="Offer this email in other forms." /> : null}
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Phone</FieldLabel>
              <PhoneField suggestions={savedPhoneSuggestions} value={phone} onValueChange={setPhone} />
              {newPhone ? <Checkbox label="Save for suggestions" description="Offer this number in other forms." /> : null}
            </FieldRoot>
          </>
        ) : null}

        {type === "wifi" ? (
          <>
            <FieldRoot required>
              <FieldLabel>Network name</FieldLabel>
              <Input defaultValue={item?.wifi?.ssid} className="font-mono" spellCheck={false} />
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Security</FieldLabel>
              <Select defaultValue={item?.wifi?.security ?? "WPA3"}>
                <option>WPA3</option><option>WPA2</option><option>WEP</option><option>Open</option>
              </Select>
            </FieldRoot>
            <Switch label="Hidden network" description="The network doesn't broadcast its name." defaultChecked={item?.wifi?.hidden} />
          </>
        ) : null}

        {type === "api-key" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldRoot>
              <FieldLabel>Environment</FieldLabel>
              <Select defaultValue={item?.apiKey?.environment ?? "Production"}>
                <option>Production</option><option>Staging</option><option>Development</option>
              </Select>
            </FieldRoot>
            <FieldRoot>
              <FieldLabel>Expires on</FieldLabel>
              <Input type="date" defaultValue={item?.apiKey?.expiresOn} />
            </FieldRoot>
          </div>
        ) : null}

        {type === "pin" ? (
          <FieldRoot>
            <FieldLabel>Used for</FieldLabel>
            <Input defaultValue={item?.pinFor} placeholder="Debit card ending 0002" />
          </FieldRoot>
        ) : null}

        {type !== "note" ? (
          <div>
            <FieldRoot>
              <FieldLabel>{secretLabel}</FieldLabel>
              <PasswordInput
                autoComplete="new-password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                inputMode={type === "pin" ? "numeric" : undefined}
              />
            </FieldRoot>
            {type !== "api-key" ? (
              <div className="mt-2">
                <Button type="button" size="sm" variant="ghost" aria-expanded={genOpen} onClick={() => setGenOpen((o) => !o)}>
                  {genOpen ? "Close generator" : "Generate"}
                </Button>
                {genOpen ? (
                  <div className="mt-3 rounded-md border border-border bg-sunken p-4">
                    <GeneratorPanel
                      useLabel={`Use this ${secretLabel.toLowerCase()}`}
                      onUse={(v) => {
                        setSecret(v);
                        setGenOpen(false);
                        toast({ title: `${secretLabel} filled in`, tone: "success" });
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <FieldRoot>
          <FieldLabel>{type === "note" ? "Note" : "Notes"}</FieldLabel>
          <Textarea rows={type === "note" ? 8 : 3} defaultValue={item?.notes} />
        </FieldRoot>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-medium text-text">Custom fields</legend>
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <FieldRoot>
                <FieldLabel className="sr-only">Field name</FieldLabel>
                <Input defaultValue={f.label} placeholder="Name" aria-label={`Custom field ${i + 1} name`} />
              </FieldRoot>
              {f.secret ? (
                <PasswordInput defaultValue={f.value} aria-label={`Custom field ${i + 1} value`} />
              ) : (
                <Input defaultValue={f.value} placeholder="Value" aria-label={`Custom field ${i + 1} value`} />
              )}
              <Button type="button" variant="ghost" aria-label={`Remove custom field ${i + 1}`} onClick={() => setFields(fields.filter((x) => x.id !== f.id))}>
                <TrashIcon size={18} />
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="secondary" leadingIcon={<PlusIcon size={16} />} onClick={() => setFields([...fields, { id: `n${fields.length}`, label: "", value: "", secret: false }])}>
              Text field
            </Button>
            <Button type="button" size="sm" variant="secondary" leadingIcon={<PlusIcon size={16} />} onClick={() => setFields([...fields, { id: `n${fields.length}`, label: "", value: "", secret: true }])}>
              Hidden field
            </Button>
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <FieldRoot>
            <FieldLabel>Folder</FieldLabel>
            <Select defaultValue={item?.folder ?? "Personal"}>
              {FOLDERS.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </FieldRoot>
          <FieldRoot>
            <FieldLabel>Add a tag</FieldLabel>
            <Input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && tagDraft.trim()) {
                  e.preventDefault();
                  setTags([...tags, tagDraft.trim()]);
                  setTagDraft("");
                }
              }}
            />
            <FieldHint>Press Enter to add.</FieldHint>
          </FieldRoot>
        </div>
        {tags.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Tags">
            {tags.map((t) => (
              <li key={t}>
                <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} className="inline-flex min-h-9 items-center gap-1 rounded-pill bg-sunken px-3 text-sm text-text hover:bg-border" aria-label={`Remove tag ${t}`}>
                  {t} <span aria-hidden="true" className="text-muted">×</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <Switch label="Favourite" defaultChecked={item?.favorite} />
        <Switch
          label="Ask for master password to reveal"
          description="Use for bank logins, PINs and anything you'd rather not show by accident."
          defaultChecked={item?.requireReauth}
        />
      </div>

      <Sheet.Footer>
        <Sheet.Close>Cancel</Sheet.Close>
        <Button type="submit">{editing ? "Save changes" : "Add password"}</Button>
      </Sheet.Footer>
    </form>
  );
}
