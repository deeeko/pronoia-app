"use client";

import * as React from "react";
import {
  addCustomFood,
  addMealEntry,
  deleteCustomFood,
  deleteMealEntry,
  updateCustomFood,
} from "@/app/app/daily/actions";
import { ShowMeHow } from "@/components/guides/show-me-how";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  mealTotals,
  portionNutrition,
  searchFoodCatalog,
  type MealLogEntry,
  type PortionKind,
} from "@/lib/daily";
import {
  FOOD_BY_KEY,
  cleanCustomFoodInput,
  customFoodToFood,
  customPortionUnitLabel,
  type CustomFood,
  type Food,
} from "@/lib/meals";
import { cn } from "@/lib/utils";

/*
 * Meals (UI-BRIEF 5.3): search the owner's own foods and the fixed food list,
 * pick a portion, add it to today, then see today's meals and the day's energy
 * and macronutrient totals. No network and no guessing: a food not in the list
 * says so plainly.
 */
const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";
const EMPTY_CUSTOM_FOODS: readonly CustomFood[] = [];

type FoodFormState = {
  name: string;
  portionLabel: string;
  portionGrams: string;
  kcal: string;
  proteinG: string;
  carbsG: string;
  fatG: string;
};

const EMPTY_FOOD_FORM: FoodFormState = {
  name: "",
  portionLabel: "",
  portionGrams: "",
  kcal: "",
  proteinG: "",
  carbsG: "",
  fatG: "",
};

function portionWord(food: Food, kind: Exclude<PortionKind, "grams">): string {
  const multiplier = kind === "half" ? 0.5 : kind === "one" ? 1 : 2;
  if (food.customId) return customPortionUnitLabel(food, multiplier);
  const count = kind === "half" ? "1/2" : kind === "one" ? "1" : "2";
  const unit = kind === "two" ? food.unit.many : food.unit.one;
  return `${count} ${unit}`;
}

function parseNumberField(value: string): number | null {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : Number.NaN;
}

function macroText(label: string, value: number | null): string {
  return `${label} ${value === null ? "not known" : `${value} g`}`;
}

export function MealsScreen({
  initialMeals,
  initialCustomFoods = EMPTY_CUSTOM_FOODS,
  initialQuery = "",
  initialFoodFormOpen = false,
  sample = false,
}: {
  initialMeals: MealLogEntry[];
  initialCustomFoods?: readonly CustomFood[];
  initialQuery?: string;
  initialFoodFormOpen?: boolean;
  sample?: boolean;
}) {
  const [rows, setRows] = React.useState(initialMeals);
  const [customFoods, setCustomFoods] = React.useState<CustomFood[]>([...initialCustomFoods]);
  const [query, setQuery] = React.useState(initialQuery);
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null);
  const [portion, setPortion] = React.useState<PortionKind>("one");
  const [grams, setGrams] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ kind: "saved" | "error"; message: string } | null>(
    null,
  );

  const [foodForm, setFoodForm] = React.useState<FoodFormState>({ ...EMPTY_FOOD_FORM });
  const [foodFormOpen, setFoodFormOpen] = React.useState(Boolean(initialFoodFormOpen));
  const [editingFoodId, setEditingFoodId] = React.useState<string | null>(null);
  const [foodBusy, setFoodBusy] = React.useState(false);
  const [deletingFoodId, setDeletingFoodId] = React.useState<string | null>(null);
  const [foodNotice, setFoodNotice] = React.useState<{
    kind: "saved" | "error";
    message: string;
  } | null>(null);
  const kcalInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setRows(initialMeals);
  }, [initialMeals]);

  React.useEffect(() => {
    setCustomFoods([...initialCustomFoods]);
  }, [initialCustomFoods]);

  const searchTerm = query.trim();
  const results = React.useMemo(() => searchFoodCatalog(query, customFoods), [query, customFoods]);
  const selectedFood = React.useMemo(() => {
    if (!selectedKey) return null;
    return (
      customFoods.map(customFoodToFood).find((food) => food.key === selectedKey) ??
      FOOD_BY_KEY.get(selectedKey) ??
      null
    );
  }, [selectedKey, customFoods]);
  const gramsValue = grams.trim() === "" ? null : Number(grams.trim().replace(",", "."));
  const preview = selectedFood
    ? portionNutrition(selectedFood, portion, portion === "grams" ? gramsValue : null)
    : null;
  const totals = mealTotals(rows);

  React.useEffect(() => {
    if (portion === "grams" && selectedFood && !(selectedFood.grams > 0)) {
      setPortion("one");
      setGrams("");
    }
  }, [portion, selectedFood]);

  const chooseFood = (food: Food) => {
    setSelectedKey(food.key);
    setPortion("one");
    setGrams("");
    setNotice(null);
  };

  const resetPicker = () => {
    setQuery("");
    setSelectedKey(null);
    setPortion("one");
    setGrams("");
  };

  const handleAdd = async () => {
    setNotice(null);
    if (!selectedFood) {
      setNotice({ kind: "error", message: "Choose a food first." });
      return;
    }
    if (!preview) {
      setNotice({ kind: "error", message: "Enter an amount above 0." });
      return;
    }

    if (sample) {
      const entry: MealLogEntry = {
        id: `sample-${Date.now()}`,
        description: preview.description,
        kcal: preview.kcal,
        proteinG: preview.proteinG,
        carbsG: preview.carbsG,
        fatG: preview.fatG,
        createdAt: new Date().toISOString(),
      };
      setRows((prev) => [entry, ...prev]);
      resetPicker();
      setNotice({ kind: "saved", message: "Added to today." });
      return;
    }

    setBusy(true);
    try {
      const result = await addMealEntry({
        ...(selectedFood.customId
          ? { customFoodId: selectedFood.customId }
          : { foodKey: selectedFood.key }),
        portion,
        grams: portion === "grams" ? gramsValue : null,
      });
      if (!result.ok) {
        setNotice({ kind: "error", message: result.error });
        return;
      }
      setRows((prev) => [result.entry, ...prev]);
      resetPicker();
      setNotice({ kind: "saved", message: "Added to today." });
    } catch {
      setNotice({
        kind: "error",
        message: "That meal wasn't saved. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setNotice(null);
    if (sample) {
      setRows((prev) => prev.filter((row) => row.id !== id));
      setDeletingId(null);
      return;
    }
    setBusy(true);
    try {
      const result = await deleteMealEntry(id);
      if (!result.ok) {
        setNotice({ kind: "error", message: result.error });
        return;
      }
      setRows((prev) => prev.filter((row) => row.id !== id));
      setDeletingId(null);
    } catch {
      setNotice({
        kind: "error",
        message: "That meal wasn't deleted. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const resetFoodForm = () => {
    setFoodForm({ ...EMPTY_FOOD_FORM });
    setEditingFoodId(null);
    setFoodFormOpen(false);
  };

  const openAddFood = () => {
    setEditingFoodId(null);
    setFoodForm({ ...EMPTY_FOOD_FORM });
    setFoodFormOpen(true);
    setFoodNotice(null);
  };

  const startAddFromSearch = (name: string) => {
    setEditingFoodId(null);
    setFoodForm({ ...EMPTY_FOOD_FORM, name: name.trim() });
    setFoodFormOpen(true);
    setFoodNotice(null);
    setSelectedKey(null);
    setNotice(null);
    window.setTimeout(() => kcalInputRef.current?.focus(), 0);
  };

  const openEditFood = (food: CustomFood) => {
    setEditingFoodId(food.id);
    setFoodForm({
      name: food.name,
      portionLabel: food.portionLabel ?? "",
      portionGrams: food.portionGrams === null ? "" : String(food.portionGrams),
      kcal: String(food.kcal),
      proteinG: food.proteinG === null ? "" : String(food.proteinG),
      carbsG: food.carbsG === null ? "" : String(food.carbsG),
      fatG: food.fatG === null ? "" : String(food.fatG),
    });
    setFoodFormOpen(true);
    setFoodNotice(null);
  };

  const handleSaveFood = async () => {
    setFoodNotice(null);
    const input = {
      name: foodForm.name,
      portionLabel: foodForm.portionLabel,
      portionGrams: parseNumberField(foodForm.portionGrams),
      kcal: parseNumberField(foodForm.kcal),
      proteinG: parseNumberField(foodForm.proteinG),
      carbsG: parseNumberField(foodForm.carbsG),
      fatG: parseNumberField(foodForm.fatG),
    };
    const clean = cleanCustomFoodInput(input);
    if (!clean.ok) {
      setFoodNotice({ kind: "error", message: clean.error });
      return;
    }

    if (sample) {
      const now = new Date().toISOString();
      if (editingFoodId) {
        setCustomFoods((prev) =>
          prev.map((food) =>
            food.id === editingFoodId ? { ...food, ...clean.value, updatedAt: now } : food,
          ),
        );
        setFoodNotice({ kind: "saved", message: "Food changed." });
      } else {
        const id = `sample-custom-${Date.now()}`;
        setCustomFoods((prev) => [
          { id, ...clean.value, createdAt: now, updatedAt: now },
          ...prev,
        ]);
        setFoodNotice({ kind: "saved", message: "Food added." });
      }
      resetFoodForm();
      return;
    }

    setFoodBusy(true);
    try {
      const result = editingFoodId
        ? await updateCustomFood(editingFoodId, input)
        : await addCustomFood(input);
      if (!result.ok) {
        setFoodNotice({ kind: "error", message: result.error });
        return;
      }
      if (editingFoodId) {
        setCustomFoods((prev) =>
          prev.map((food) => (food.id === result.food.id ? result.food : food)),
        );
        setFoodNotice({ kind: "saved", message: "Food changed." });
      } else {
        setCustomFoods((prev) => [result.food, ...prev]);
        setFoodNotice({ kind: "saved", message: "Food added." });
      }
      resetFoodForm();
    } catch {
      setFoodNotice({
        kind: "error",
        message: "That food wasn't saved. Check your connection and try again.",
      });
    } finally {
      setFoodBusy(false);
    }
  };

  const handleDeleteFood = async (id: string) => {
    setFoodNotice(null);
    if (sample) {
      setCustomFoods((prev) => prev.filter((food) => food.id !== id));
      if (selectedKey === `custom:${id}`) resetPicker();
      if (editingFoodId === id) resetFoodForm();
      setDeletingFoodId(null);
      setFoodNotice({ kind: "saved", message: "Food removed." });
      return;
    }

    setFoodBusy(true);
    try {
      const result = await deleteCustomFood(id);
      if (!result.ok) {
        setFoodNotice({ kind: "error", message: result.error });
        return;
      }
      setCustomFoods((prev) => prev.filter((food) => food.id !== id));
      if (selectedKey === `custom:${id}`) resetPicker();
      if (editingFoodId === id) resetFoodForm();
      setDeletingFoodId(null);
      setFoodNotice({ kind: "saved", message: "Food removed." });
    } catch {
      setFoodNotice({
        kind: "error",
        message: "That food wasn't deleted. Check your connection and try again.",
      });
    } finally {
      setFoodBusy(false);
    }
  };

  return (
    <section
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5"
      aria-labelledby="mealsH"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="mealsH" className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
          Meals
        </h2>
        <div className="flex items-center gap-2">
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
          <Tag tone="daily">Today</Tag>
        </div>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="foodSearch" className={LABEL}>
          Find a food
        </label>
        <Input
          id="foodSearch"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelectedKey(null);
            setPortion("one");
            setGrams("");
            setNotice(null);
          }}
          placeholder="Type a food name"
          autoComplete="off"
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={openAddFood} disabled={foodBusy}>
          Add your own food
        </Button>
      </div>

      {foodFormOpen ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSaveFood();
          }}
          className="mt-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3.5"
        >
          <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
            {editingFoodId ? "Edit your food" : "Add your own food"}
          </h3>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5 sm:col-span-2">
              <label htmlFor="customFoodName" className={LABEL}>
                Name
              </label>
              <Input
                id="customFoodName"
                value={foodForm.name}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, name: event.target.value }))
                }
                maxLength={80}
                placeholder="For example, Mum's stew"
                required
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodPortion" className={HINT}>
                Portion label (optional)
              </label>
              <Input
                id="customFoodPortion"
                value={foodForm.portionLabel}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, portionLabel: event.target.value }))
                }
                maxLength={80}
                placeholder="1 bowl"
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodGrams" className={HINT}>
                Grams in that portion (optional)
              </label>
              <Input
                id="customFoodGrams"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={foodForm.portionGrams}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, portionGrams: event.target.value }))
                }
                placeholder="250"
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodKcal" className={LABEL}>
                Calories (kcal)
              </label>
              <Input
                ref={kcalInputRef}
                id="customFoodKcal"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={foodForm.kcal}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, kcal: event.target.value }))
                }
                required
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodProtein" className={HINT}>
                Protein (g, optional)
              </label>
              <Input
                id="customFoodProtein"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={foodForm.proteinG}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, proteinG: event.target.value }))
                }
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodCarbs" className={HINT}>
                Carbs (g, optional)
              </label>
              <Input
                id="customFoodCarbs"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={foodForm.carbsG}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, carbsG: event.target.value }))
                }
              />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="customFoodFat" className={HINT}>
                Fat (g, optional)
              </label>
              <Input
                id="customFoodFat"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={foodForm.fatG}
                onChange={(event) =>
                  setFoodForm((prev) => ({ ...prev, fatG: event.target.value }))
                }
              />
            </div>
          </div>

          <p className={cn("mt-2", HINT)}>
            Leave macros blank if you do not know them. They will show as not known.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={foodBusy}>
              {foodBusy ? "Saving..." : editingFoodId ? "Save changes" : "Add food"}
            </Button>
            <Button type="button" variant="quiet" onClick={resetFoodForm} disabled={foodBusy}>
              Cancel
            </Button>
          </div>

          {foodNotice ? (
            <Notice
              kind={foodNotice.kind}
              className="mt-3"
              role={foodNotice.kind === "error" ? "alert" : "status"}
            >
              {foodNotice.message}
            </Notice>
          ) : null}
        </form>
      ) : foodNotice ? (
        <Notice
          kind={foodNotice.kind}
          className="mt-3"
          role={foodNotice.kind === "error" ? "alert" : "status"}
        >
          {foodNotice.message}
        </Notice>
      ) : null}

      {query.trim() === "" ? (
        <>
          <p className={cn("mt-2", HINT)}>
            Type part of a name, for example &quot;rice&quot; or &quot;egg&quot;.
          </p>
          {customFoods.length > 0 ? (
            <div className="mt-3">
              <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                Your foods
              </h3>
              <ul className="mt-1">
                {customFoods.map((food) => {
                  const item = customFoodToFood(food);
                  const defaultPortion = portionNutrition(item, "one");
                  return (
                    <li
                      key={food.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--border)] py-3 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <b className="block font-[family-name:var(--fh)] font-extrabold">
                          {food.name}
                        </b>
                        <span className={cn("block", HINT)}>
                          {defaultPortion?.description} · {food.kcal} kcal
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {deletingFoodId === food.id ? (
                          <>
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              onClick={() => void handleDeleteFood(food.id)}
                              disabled={foodBusy}
                            >
                              Delete
                            </Button>
                            <Button
                              type="button"
                              variant="quiet"
                              size="xs"
                              onClick={() => setDeletingFoodId(null)}
                              disabled={foodBusy}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="quiet"
                              size="xs"
                              onClick={() => openEditFood(food)}
                              disabled={foodBusy}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="quiet"
                              size="xs"
                              onClick={() => setDeletingFoodId(food.id)}
                              disabled={foodBusy}
                            >
                              Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </>
      ) : results.length === 0 ? (
        <div className="mt-2">
          <p role="status" className="font-bold text-[var(--primary)]">
            That food is not in the list yet.
          </p>
          {searchTerm ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => startAddFromSearch(searchTerm)}
            >
              {`Add '${searchTerm}' as your own food`}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <ul className="mt-2 grid gap-1.5">
            {results.map(({ food, custom }) => {
            const defaultPortion = portionNutrition(food, "one");
            const selected = selectedKey === food.key;
            return (
              <li key={food.key}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => chooseFood(food)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--r-btn)] border-[1.5px] px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                    selected
                      ? "border-[var(--text)] bg-[var(--leaf-tint)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--input)]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <b className="font-[family-name:var(--fh)] font-extrabold">{food.name}</b>
                      {custom ? <Tag tone="daily">Yours</Tag> : null}
                    </span>
                    <span className="block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                      {defaultPortion?.description}
                    </span>
                  </span>
                  <span className="num shrink-0 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                    {food.kcal} kcal
                  </span>
                </button>
              </li>
            );
            })}
          </ul>
          {searchTerm && results.every((item) => !item.custom) ? (
            <div className="mt-2">
              <Button
                type="button"
                variant="quiet"
                size="xs"
                onClick={() => startAddFromSearch(searchTerm)}
              >
                {`Add '${searchTerm}' as your own food`}
              </Button>
            </div>
          ) : null}
        </>
      )}

      {selectedFood ? (
        <div className="mt-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              {selectedFood.name}
            </p>
            {selectedFood.customId ? <Tag tone="daily">Yours</Tag> : null}
          </div>

          {selectedFood.customId ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {deletingFoodId === selectedFood.customId ? (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    size="xs"
                    onClick={() => void handleDeleteFood(selectedFood.customId as string)}
                    disabled={foodBusy}
                  >
                    Delete food
                  </Button>
                  <Button
                    type="button"
                    variant="quiet"
                    size="xs"
                    onClick={() => setDeletingFoodId(null)}
                    disabled={foodBusy}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="quiet"
                    size="xs"
                    onClick={() => {
                      const food = customFoods.find((item) => item.id === selectedFood.customId);
                      if (food) openEditFood(food);
                    }}
                    disabled={foodBusy}
                  >
                    Edit food
                  </Button>
                  <Button
                    type="button"
                    variant="quiet"
                    size="xs"
                    onClick={() => setDeletingFoodId(selectedFood.customId ?? null)}
                    disabled={foodBusy}
                  >
                    Delete food
                  </Button>
                </>
              )}
            </div>
          ) : null}

          <fieldset className="mt-2">
            <legend className={LABEL}>Portion</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["half", "one", "two"] as const).map((kind) => {
                const pressed = portion === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setPortion(kind)}
                    className={cn(
                      "min-h-11 rounded-[var(--r-btn)] border-[1.5px] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                      pressed
                        ? "border-[var(--text)] bg-[var(--leaf-tint)] text-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:border-[var(--input)]",
                    )}
                  >
                    {portionWord(selectedFood, kind)}
                  </button>
                );
              })}
            </div>

            {selectedFood.grams > 0 ? (
              <div className="mt-3 grid gap-1.5">
                <label htmlFor="foodGrams" className={HINT}>
                  Or grams
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    id="foodGrams"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={grams}
                    onChange={(event) => {
                      setGrams(event.target.value);
                      setPortion("grams");
                    }}
                    placeholder={String(selectedFood.grams)}
                    className="max-w-[160px]"
                  />
                  <span className={HINT}>g</span>
                </div>
              </div>
            ) : null}
          </fieldset>

          {preview ? (
            <p className="mt-3 text-[length:var(--t-small)]">
              <b className="font-[family-name:var(--fh)] font-extrabold">{preview.description}</b>
              <span className="num text-[var(--muted-foreground)]">
                {" "}
                · {preview.kcal} kcal · {macroText("P", preview.proteinG)} ·{" "}
                {macroText("C", preview.carbsG)} · {macroText("F", preview.fatG)}
              </span>
            </p>
          ) : portion === "grams" ? (
            <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Enter grams above 0.
            </p>
          ) : null}

          <Button
            type="button"
            className="mt-3"
            onClick={() => void handleAdd()}
            disabled={busy || !preview}
          >
            {busy ? "Saving..." : "Add to today"}
          </Button>
        </div>
      ) : null}

      {notice ? (
        <Notice kind={notice.kind} className="mt-3" role={notice.kind === "error" ? "alert" : "status"}>
          {notice.message}
        </Notice>
      ) : null}

      <div className="mt-5">
        <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          Today&apos;s meals
        </h3>
        {rows.length === 0 ? (
          <div className="mt-2">
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No meals logged today yet. Search for a food above to add one.
            </p>
            <ShowMeHow href="/app/guides/how-the-quick-log-reads-a-sentence" />
          </div>
        ) : (
          <>
            <ul className="mt-1">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--border)] py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <b className="block font-[family-name:var(--fh)] font-extrabold">
                      {row.description}
                    </b>
                    {row.kcal !== null ? (
                      <span className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                        {row.kcal} kcal
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {deletingId === row.id ? (
                      <>
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => void handleDelete(row.id)}
                          disabled={busy}
                        >
                          Delete
                        </Button>
                        <Button
                          type="button"
                          variant="quiet"
                          size="xs"
                          onClick={() => setDeletingId(null)}
                          disabled={busy}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="quiet"
                        size="xs"
                        onClick={() => setDeletingId(row.id)}
                        disabled={busy}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3.5 sm:grid-cols-4">
              <div>
                <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">
                  {totals.kcal}
                </b>
                <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  kcal
                </span>
              </div>
              <div>
                <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">
                  {totals.proteinG === null ? "Not known" : `${totals.proteinG} g`}
                </b>
                <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  protein
                </span>
              </div>
              <div>
                <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">
                  {totals.carbsG === null ? "Not known" : `${totals.carbsG} g`}
                </b>
                <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  carbs
                </span>
              </div>
              <div>
                <b className="num block text-[length:var(--t-card)] leading-[1.1] font-medium">
                  {totals.fatG === null ? "Not known" : `${totals.fatG} g`}
                </b>
                <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  fat
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
