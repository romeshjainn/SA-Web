"use client";

import { ArrowDownUp, ListChecks, Plus, Search, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentTypeId } from "@/lib/types";
import { documentSortLabels, documentTypes, type DocumentSort } from "@/lib/document-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type DocumentFilter = DocumentTypeId | "all" | "favorites" | "expired" | "attention" | "incomplete";

export const ALL_TAGS = "__all";

type DocumentToolbarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  filter: DocumentFilter;
  onFilterChange: (filter: DocumentFilter) => void;
  counts: Record<DocumentFilter, number>;
  sort: DocumentSort;
  onSortChange: (sort: DocumentSort) => void;
  tags: string[];
  tag: string;
  onTagChange: (tag: string) => void;
  onAdd: () => void;
  selecting: boolean;
  onSelectingChange: (selecting: boolean) => void;
};

const smartFilters: { id: DocumentFilter; label: string }[] = [
  { id: "attention", label: "Due soon" },
  { id: "expired", label: "Expired" },
  { id: "favorites", label: "Favorites" },
  { id: "incomplete", label: "Missing info" },
];

const controlClass = "h-11! w-auto min-w-0 gap-1.5 bg-card text-sm md:h-8!";

export function DocumentToolbar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  counts,
  sort,
  onSortChange,
  tags,
  tag,
  onTagChange,
  onAdd,
  selecting,
  onSelectingChange,
}: DocumentToolbarProps) {
  const chips = [
    { id: "all" as const, label: "All" },
    ...smartFilters.filter((chip) => counts[chip.id] > 0 || filter === chip.id),
    ...documentTypes.filter((type) => counts[type.id] > 0 || filter === type.id).map((type) => ({ id: type.id, label: type.label })),
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search documents…"
            aria-label="Search documents"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-11 bg-card pr-11 pl-9 md:pr-9 md:h-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-0 size-11 -translate-y-1/2 text-muted-foreground md:right-1 md:size-7"
            >
              <X aria-hidden />
            </Button>
          )}
        </div>

        <Button
          variant="outline"
          onClick={() => onSelectingChange(!selecting)}
          aria-pressed={selecting}
          aria-label={selecting ? "Done selecting" : "Select documents"}
          className={cn("h-11 bg-card px-3 md:h-9", selecting && "border-primary text-primary hover:text-primary")}
        >
          <ListChecks aria-hidden />
          <span>{selecting ? "Done" : "Select"}</span>
        </Button>

        <Button onClick={onAdd} className="max-md:hidden h-11 px-3 md:h-9" aria-label="Add document">
          <Plus aria-hidden />
          <span className="hidden sm:inline">Add document</span>
        </Button>
      </div>

      <div
        role="group"
        aria-label="Filter documents"
        className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
      >
        {chips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(chip.id)}
              className={cn(
                "flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm whitespace-nowrap outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {chip.label}
              <span className={cn("font-mono text-xs tabular-nums", active ? "text-background/70" : "text-muted-foreground/80")}>
                {counts[chip.id]}
              </span>
            </button>
          );
        })}
      </div>

      {counts.all > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <Select value={sort} onValueChange={(value) => onSortChange(value as DocumentSort)}>
            <SelectTrigger aria-label={`Sort by ${documentSortLabels[sort].toLowerCase()}`} size="sm" className={controlClass}>
              <ArrowDownUp className="text-muted-foreground" aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              {(Object.keys(documentSortLabels) as DocumentSort[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {documentSortLabels[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {tags.length > 0 && (
            <Select value={tag} onValueChange={onTagChange}>
              <SelectTrigger aria-label={tag === ALL_TAGS ? "Filter by tag" : `Filtered by tag ${tag}`} size="sm" className={cn(controlClass, tag !== ALL_TAGS && "border-primary text-primary")}>
                <Tag className={tag !== ALL_TAGS ? "text-primary" : "text-muted-foreground"} aria-hidden />
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                <SelectItem value={ALL_TAGS}>All tags</SelectItem>
                {tags.map((item) => (
                  <SelectItem key={item} value={item}>
                    #{item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}
    </div>
  );
}
