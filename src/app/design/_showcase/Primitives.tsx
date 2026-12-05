"use client";

import { useState } from "react";
import { ChevronRightIcon, CopyIcon, KeyIcon, PlusIcon, SearchIcon, TrashIcon } from "@/design-system/icons";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  EmailField,
  Field,
  IconButton,
  Input,
  Kbd,
  ListRow,
  Monogram,
  PasswordInput,
  PhoneField,
  RadioGroup,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Tabs,
  Textarea,
} from "@/design-system/primitives";
import { Group, Section, Specimen } from "./layout-parts";

const VARIANTS = ["primary", "secondary", "ghost", "danger"] as const;

export function ActionsSection() {
  return (
    <Section id="actions" title="Actions" intro="One primary action per view. Loading keeps focus on the button; disabled is for actions that can't apply yet.">
      <Group title="Button variants and states">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {VARIANTS.map((variant) => (
            <Specimen key={variant} label={`${variant} · default, disabled, loading`}>
              <Button variant={variant}>Save</Button>
              <Button variant={variant} disabled>
                Save
              </Button>
              <Button variant={variant} loading>
                Saving
              </Button>
            </Specimen>
          ))}
        </div>
      </Group>
      <Group title="Sizes and icons">
        <div className="flex flex-col gap-6">
          <Specimen label="sm · md · lg">
            <Button size="sm" variant="secondary">
              Small
            </Button>
            <Button size="md" variant="secondary">
              Medium
            </Button>
            <Button size="lg" variant="secondary">
              Large
            </Button>
          </Specimen>
          <Specimen label="leading icon · link button">
            <Button leadingIcon={<PlusIcon size={18} />}>Add password</Button>
            <Button href="/" variant="ghost" trailingIcon={<ChevronRightIcon size={18} />}>
              Go home
            </Button>
          </Specimen>
          <Specimen label="IconButton · ghost, secondary, danger, disabled">
            <IconButton label="Copy password" icon={<CopyIcon />} />
            <IconButton label="Search" icon={<SearchIcon />} variant="secondary" />
            <IconButton label="Delete" icon={<TrashIcon />} variant="danger" />
            <IconButton label="Copy (unavailable)" icon={<CopyIcon />} disabled />
          </Specimen>
        </div>
      </Group>
    </Section>
  );
}

const EMAIL_SUGGESTIONS = [
  { value: "asha.rao@example.com", label: "Personal" },
  { value: "asha.rao@example.org", label: "Work" },
];

export function FormsSection() {
  const [notify, setNotify] = useState(true);
  return (
    <Section id="forms" title="Forms" intro="Labels are always visible. Hints and errors are wired to the control; errors never echo the value.">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <Field>
          <Field.Label>Title</Field.Label>
          <Field.Hint>What you&rsquo;ll search for later.</Field.Hint>
          <Input name="title" placeholder="e.g. Netbanking" autoComplete="off" />
        </Field>
        <Field invalid>
          <Field.Label>Account number</Field.Label>
          <Input name="account" inputMode="numeric" defaultValue="12AB" autoComplete="off" />
          <Field.Error>Use digits only.</Field.Error>
        </Field>
        <Field disabled>
          <Field.Label>Bank (disabled)</Field.Label>
          <Input name="bank" defaultValue="Synthetic Bank" />
        </Field>
        <Field>
          <Field.Label>Category</Field.Label>
          <Select name="category" defaultValue="bank">
            <option value="bank">Bank</option>
            <option value="card">Card</option>
            <option value="id">Identity document</option>
          </Select>
        </Field>
        <Field>
          <Field.Label>Password</Field.Label>
          <Field.Hint>Masked by default; hides itself again after 30 seconds.</Field.Hint>
          <PasswordInput name="password" defaultValue="Tr0ub4dor&3-Il1O0" autoComplete="off" />
        </Field>
        <Field>
          <Field.Label>Email</Field.Label>
          <Field.Hint>Type “a” to see suggestions.</Field.Hint>
          <EmailField name="email" suggestions={EMAIL_SUGGESTIONS} />
        </Field>
        <Field>
          <Field.Label>Phone</Field.Label>
          <PhoneField name="phone" placeholder="+91 98765 43210" />
        </Field>
        <Field>
          <Field.Label>Notes</Field.Label>
          <Textarea name="notes" rows={3} placeholder="Anything you'd want to remember." />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Checkbox name="favourite" label="Add to favourites" description="Shows on Home." defaultChecked />
          <Checkbox name="archived" label="Archived (disabled)" disabled />
        </div>
        <div className="flex flex-col gap-2">
          <Switch label="Expiry reminders" description="30 days before." checked={notify} onCheckedChange={setNotify} />
          <Switch label="Sync (disabled)" disabled />
        </div>
        <RadioGroup
          legend="Auto-lock"
          name="autolock"
          defaultValue="5"
          options={[
            { value: "1", label: "After 1 minute" },
            { value: "5", label: "After 5 minutes", description: "Recommended" },
            { value: "never", label: "Never", disabled: true },
          ]}
        />
        <RadioGroup
          legend="Card network (error state)"
          name="network"
          error="Choose a network."
          options={[
            { value: "visa", label: "Visa" },
            { value: "rupay", label: "RuPay" },
          ]}
        />
      </div>
    </Section>
  );
}

export function DisplaySection() {
  return (
    <Section id="display" title="Display">
      <Group title="Badges" note="Text carries the meaning; colour only supports it.">
        <div className="flex flex-wrap gap-2">
          <Badge>Draft</Badge>
          <Badge tone="accent">Shared</Badge>
          <Badge tone="success">Synced</Badge>
          <Badge tone="warning">Expires soon</Badge>
          <Badge tone="danger">Expired</Badge>
        </div>
      </Group>
      <Group title="Card">
        <Card as="article" className="max-w-md">
          <Card.Header>
            <Card.Title as="h4">Passport</Card.Title>
          </Card.Header>
          <Card.Body>
            <p className="text-sm text-muted">Renew before 14 March 2027. Scans are stored encrypted.</p>
          </Card.Body>
          <Card.Footer>
            <Button size="sm" variant="secondary">
              Open
            </Button>
          </Card.Footer>
        </Card>
      </Group>
      <Group title="List rows" note="Link, button and static rows; at least 56px tall.">
        <ul className="max-w-md divide-y divide-border overflow-hidden rounded-lg border border-border bg-raised">
          <li>
            <ListRow href="/" leading={<KeyIcon />} title="Netbanking" subtitle="Synthetic Bank · asha.rao" meta="2d" trailing={<ChevronRightIcon size={18} />} />
          </li>
          <li>
            <ListRow onClick={() => {}} leading={<Monogram name="Asha Rao" decorative size="sm" />} title="Asha Rao" subtitle="Button row" />
          </li>
          <li>
            <ListRow title="A very long static title that truncates rather than wrapping onto a second line" subtitle="Static row" meta="₹1,200" />
          </li>
        </ul>
      </Group>
      <Group title="Tabs" note="Arrow keys move focus; Enter or Space selects.">
        <Tabs defaultValue="details">
          <Tabs.List aria-label="Record sections">
            <Tabs.Tab value="details">Details</Tabs.Tab>
            <Tabs.Tab value="files">Files</Tabs.Tab>
            <Tabs.Tab value="history">History</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="details" className="pt-4 text-sm text-muted">
            Account details for this record.
          </Tabs.Panel>
          <Tabs.Panel value="files" className="pt-4 text-sm text-muted">
            Attached files.
          </Tabs.Panel>
          <Tabs.Panel value="history" className="pt-4 text-sm text-muted">
            Changes over time.
          </Tabs.Panel>
        </Tabs>
      </Group>
      <Group title="Loading">
        <div className="flex flex-wrap items-center gap-8">
          <Spinner />
          <Spinner label="Unlocking…" size="lg" />
          <div className="flex w-56 items-center gap-3" aria-hidden="true">
            <Skeleton shape="circle" className="size-10" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton />
              <Skeleton className="w-2/3" />
            </div>
          </div>
        </div>
      </Group>
      <Group title="Avatar, keys, dividers">
        <div className="flex flex-wrap items-center gap-4">
          <Monogram name="Asha Rao" />
          <Monogram name="Vikram Iyer" size="lg" />
          <Avatar name="Meera Das" size="sm" />
          <Divider orientation="vertical" className="h-8" />
          <span className="flex items-center gap-1 text-sm text-muted">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </div>
        <Divider className="mt-6" />
      </Group>
    </Section>
  );
}
