"use client";

import { Plus, X } from "lucide-react";
import type { CustomField } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PersonalSuggestions } from "@/components/personal/personal-suggestions";
import { usePersonalDetails } from "@/lib/personal/context";
import { factText, factsFor, matchFactKey } from "@/lib/personal/details";
import { validateCustomField } from "@/lib/validation/text";

type CustomFieldsEditorProps = {
  fields: CustomField[];
  onChange: (fields: CustomField[]) => void;
  invalid?: boolean;
  errorId?: string;
  personal?: boolean;
};

export function CustomFieldsEditor({ fields, onChange, invalid = false, errorId, personal = true }: CustomFieldsEditorProps) {
  const details = usePersonalDetails();

  function update(id: string, patch: Partial<CustomField>) {
    onChange(fields.map((field) => (field.id === id ? { ...field, ...patch } : field)));
  }

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-sm font-semibold">Custom fields</legend>
      <p className="text-xs text-muted-foreground">Add anything else worth remembering, like a policy amount or helpline.</p>

      {fields.length > 0 && (
        <ul className="space-y-2">
          {fields.map((field, index) => {
            const problem = invalid ? validateCustomField(field) : {};
            return (
            <li
              key={field.id}
              className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150"
            >
              <div className="flex items-center gap-2">
                <Input
                  id={`custom-field-${field.id}-name`}
                  aria-invalid={problem.label ? true : undefined}
                  aria-describedby={problem.label ? errorId : undefined}
                  value={field.label}
                  onChange={(event) => update(field.id, { label: event.target.value })}
                  placeholder="Field name"
                  aria-label={`Custom field ${index + 1} name`}
                  className="h-11 w-2/5 md:h-9"
                />
                <Input
                  id={`custom-field-${field.id}-value`}
                  aria-invalid={problem.value ? true : undefined}
                  aria-describedby={problem.value ? errorId : undefined}
                  value={field.value}
                  onChange={(event) => update(field.id, { value: event.target.value })}
                  placeholder="Value"
                  aria-label={`Custom field ${index + 1} value`}
                  className="h-11 flex-1 md:h-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 text-muted-foreground md:size-9"
                  aria-label={`Remove custom field ${index + 1}`}
                  onClick={() => onChange(fields.filter((item) => item.id !== field.id))}
                >
                  <X aria-hidden />
                </Button>
              </div>
              {personal && (
                <PersonalSuggestions
                  facts={factsFor(details, matchFactKey(field.label))}
                  value={field.value}
                  onPick={(fact) => update(field.id, { value: factText(fact) })}
                />
              )}
            </li>
            );
          })}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full border-dashed text-muted-foreground md:h-9"
        onClick={() => onChange([...fields, { id: `cf-${Date.now()}`, label: "", value: "" }])}
      >
        <Plus aria-hidden />
        Add field
      </Button>
    </fieldset>
  );
}
