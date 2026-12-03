"use client";

import { useId, useImperativeHandle, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { categories, type CategoryId, type Food } from "@/lib/foods";

export type FoodPickerHandle = { open: () => void };

const row =
  "flex w-full items-center gap-2 rounded-xl px-2 text-left hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-heading";

/**
 * Field for choosing one saved food. Opens a dialog with a search box and the
 * foods as a tree: each category expands to show its foods.
 */
export function FoodPicker({
  ref,
  foods,
  loading,
  value,
  onChange,
}: Readonly<{
  ref?: React.Ref<FoodPickerHandle>;
  foods: Food[];
  loading: boolean;
  value: Food | null;
  onChange: (food: Food) => void;
}>) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<ReadonlySet<CategoryId>>(new Set());

  // While searching, every category with a match is shown open.
  const search = query.trim().toLowerCase();
  const groups = categories
    .map((category) => ({
      category,
      list: foods
        .filter(
          (f) =>
            f.category === category.id && f.name.toLowerCase().includes(search),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((group) => group.list.length > 0);
  const matches = groups.reduce((count, group) => count + group.list.length, 0);

  function open() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    if (value) setExpanded((prev) => new Set(prev).add(value.category));
    dialog.showModal();
    // With a mouse, typing can start straight away. On a touch screen the
    // keyboard would cover the list, so the search box waits for a tap.
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    // Once the tree has drawn, bring the current choice into view.
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector('[aria-current="true"]')
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  useImperativeHandle(ref, () => ({ open }));

  function toggle(category: CategoryId) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(category)) next.add(category);
      return next;
    });
  }

  function pick(food: Food) {
    onChange(food);
    dialogRef.current?.close();
  }

  function searchKeys(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key !== "ArrowDown" && e.key !== "Enter") return;
    // Enter must not submit the form this field sits in.
    e.preventDefault();
    listRef.current?.querySelector("button")?.focus();
  }

  // Arrow keys walk the tree; left and right close and open a category.
  function listKeys(e: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(listRef.current?.querySelectorAll("button") ?? []);
    const at = items.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    const category = items[at].dataset.category as CategoryId | undefined;
    switch (e.key) {
      case "ArrowDown":
        items[at + 1]?.focus();
        break;
      case "ArrowUp":
        (items[at - 1] ?? inputRef.current)?.focus();
        break;
      case "Home":
        items[0].focus();
        break;
      case "End":
        items[items.length - 1].focus();
        break;
      case "ArrowRight":
      case "ArrowLeft":
        if (!category) return;
        if (expanded.has(category) !== (e.key === "ArrowRight")) toggle(category);
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  return (
    <div className="min-w-0">
      <span id={`${id}-label`} className="text-xs font-bold text-muted">
        Food
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={open}
        className="mt-1 flex w-full items-center gap-2 rounded-xl border border-line-strong bg-canvas px-3 py-2.5 text-left text-base text-heading focus:border-green focus:outline-none"
      >
        <span id={`${id}-value`} className="min-w-0 flex-1 truncate">
          {value
            ? `${value.name} · ${value.portion} · ${value.kcal} kcal`
            : "Choose a saved meal"}
        </span>
        <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-muted" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        onClose={() => setQuery("")}
        // A press that starts and ends on the backdrop closes the dialog.
        onPointerDown={(e) => {
          pressedBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (pressedBackdrop.current && e.target === e.currentTarget)
            e.currentTarget.close();
        }}
        className="card mx-auto mt-[8vh] w-[calc(100%-1.5rem)] max-w-md overflow-hidden text-body backdrop:bg-black/50"
      >
        <div className="flex max-h-[80dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-2">
            <h2
              id={`${id}-title`}
              className="font-display text-xl font-extrabold text-heading"
            >
              Choose a saved meal
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sunk hover:text-heading"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <label className="relative m-3 block">
            <span className="sr-only">Search saved meals</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={searchKeys}
              type="search"
              autoComplete="off"
              placeholder="Search saved meals"
              className="w-full rounded-full border border-line-strong bg-canvas py-2.5 pl-11 pr-4 text-base text-heading placeholder:text-muted focus:border-green focus:outline-none"
            />
          </label>
          <p role="status" className="sr-only">
            {search && `${matches} ${matches === 1 ? "meal matches" : "meals match"}`}
          </p>

          <div
            ref={listRef}
            onKeyDown={listKeys}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3"
          >
            {groups.length === 0 ? (
              <p className="px-2 py-3 text-muted">
                {loading
                  ? "Loading..."
                  : foods.length === 0
                    ? "No meals saved yet."
                    : "No meals match."}
              </p>
            ) : (
              <ul>
                {groups.map(({ category, list }) => {
                  const isOpen = Boolean(search) || expanded.has(category.id);
                  const title = (
                    <>
                      <span aria-hidden="true">{category.emoji}</span>
                      <span className="min-w-0 flex-1 truncate">
                        {category.label}
                      </span>
                      <span className="pr-1 text-xs font-bold tabular-nums text-muted">
                        {list.length}
                        <span className="sr-only">
                          {list.length === 1 ? " meal" : " meals"}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={category.id}>
                      {search ? (
                        <div className="flex items-center gap-2 px-2 py-2.5 font-extrabold text-heading">
                          {title}
                        </div>
                      ) : (
                        <button
                          type="button"
                          data-category={category.id}
                          aria-expanded={isOpen}
                          onClick={() => toggle(category.id)}
                          className={`${row} py-2.5 font-extrabold text-heading`}
                        >
                          <ChevronRight
                            aria-hidden="true"
                            strokeWidth={3}
                            className={`h-4 w-4 shrink-0 text-muted transition-transform motion-reduce:transition-none ${
                              isOpen ? "rotate-90" : ""
                            }`}
                          />
                          {title}
                        </button>
                      )}

                      {isOpen && (
                        <ul className="mb-1 ml-[15px] border-l-2 border-line pl-2">
                          {list.map((food) => {
                            const chosen = food.id === value?.id;
                            return (
                              <li key={food.id}>
                                <button
                                  type="button"
                                  aria-current={chosen ? "true" : undefined}
                                  onClick={() => pick(food)}
                                  className={`${row} py-2 ${
                                    chosen ? "bg-green-soft" : ""
                                  }`}
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate font-bold text-heading">
                                      {food.name}
                                    </span>
                                    <span className="block truncate text-xs text-muted">
                                      {food.portion} · {food.kcal} kcal
                                    </span>
                                  </span>
                                  {chosen && (
                                    <Check
                                      aria-hidden="true"
                                      strokeWidth={3}
                                      className="h-5 w-5 shrink-0 text-green-deep dark:text-green"
                                    />
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
