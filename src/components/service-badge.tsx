import { glyphColor, logoFor } from "@/lib/subscriptions/logos";
import type { Category } from "@/lib/subscriptions/options";

/** Badge colors per category. Full class names so Tailwind keeps them. */
export const CATEGORY_COLORS: Record<Category, string> = {
  streaming: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  gaming:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  food_delivery:
    "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  shopping: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  cloud_storage: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  music:
    "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300",
  sports: "bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-300",
  other: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

/** The first letter or digit of a name, capitalized ("Netflix" → "N"). */
export function initial(name: string): string {
  return (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toLocaleUpperCase();
}

/**
 * A rounded square for a service: its brand logo on the brand color when
 * it's a known service (see logos.ts), otherwise its first letter, colored
 * by category. Decorative: the name is always shown next to it.
 */
export function ServiceBadge({
  name,
  category,
  size = "md",
}: {
  name: string;
  category: Category;
  size?: "sm" | "md";
}) {
  const sizes = {
    sm: "size-9 rounded-xl text-base",
    md: "size-11 rounded-2xl text-xl",
  };
  const logo = logoFor(name);
  if (logo) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center ring-1 ring-black/5 ring-inset dark:ring-white/15 ${sizes[size]}`}
        style={{ backgroundColor: `#${logo.hex}` }}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-[55%]"
          fill={glyphColor(logo.hex)}
        >
          <path d={logo.path} />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center font-extrabold ${sizes[size]} ${CATEGORY_COLORS[category]}`}
    >
      {initial(name)}
    </span>
  );
}
