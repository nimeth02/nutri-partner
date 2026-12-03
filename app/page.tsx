import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { InstallApp } from "@/components/pwa";

// Dummy numbers for the preview card.
const goal = 2100;
const eaten = 1320;
const left = goal - eaten;

const macros = [
  { name: "Carbs", value: 162, goal: 260, bar: "bg-yellow" },
  { name: "Protein", value: 58, goal: 105, bar: "bg-green" },
  { name: "Fat", value: 41, goal: 70, bar: "bg-red" },
];

function PreviewCard() {
  const r = 52;
  const c = 2 * Math.PI * r;
  const progress = Math.min(eaten / goal, 1);

  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-xs rounded-[28px] bg-green p-6 text-on-fill shadow-[0_6px_0_var(--green-deep)]"
    >
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="12"
            className="stroke-white/25"
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            className="stroke-yellow"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-4xl font-extrabold leading-none">
            {left.toLocaleString()}
          </span>
          <span className="text-sm font-bold opacity-90">kcal left</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-surface p-3">
        {macros.map((m) => (
          <div key={m.name}>
            <p className="text-xs font-bold text-muted">{m.name}</p>
            <p className="font-display text-base font-bold text-heading">
              {m.value} g
            </p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunk">
              <div
                className={`h-full rounded-full ${m.bar}`}
                style={{ width: `${(m.value / m.goal) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 pt-6 md:grid-cols-2">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-yellow-soft-line bg-yellow-soft px-3 py-1 text-sm font-extrabold text-yellow-ink dark:text-yellow">
            <Sparkles className="h-4 w-4" />
            Your daily nutrition partner
          </p>

          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.05] text-heading md:text-6xl">
            Eat well.
            <br />
            Track <span className="text-green-deep dark:text-green">simply</span>.
          </h1>

          <p className="mt-5 max-w-md text-lg text-body">
            Log meals in seconds, see calories and macros at a glance, and
            reach your goals without the guesswork.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/today"
              className="squish inline-flex items-center gap-2 rounded-full bg-green px-6 py-3 text-base font-extrabold text-on-fill"
            >
              Get started
              <ArrowRight className="h-5 w-5" strokeWidth={3} />
            </Link>
            <a
              href="#"
              className="squish inline-flex items-center rounded-full border border-line-strong bg-surface px-6 py-3 text-base font-extrabold text-heading [--slab:var(--line-strong)]"
            >
              See how it works
            </a>
          </div>

          <InstallApp />
        </div>

        <PreviewCard />
      </main>
    </>
  );
}
