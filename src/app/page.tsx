"use client";

import { useEffect, useMemo, useState } from "react";
import cronstrue from "cronstrue";
import { CronExpressionParser } from "cron-parser";

type Preset = { label: string; value: string };

const PRESETS: Preset[] = [
  { label: "Setiap menit", value: "* * * * *" },
  { label: "Setiap jam", value: "0 * * * *" },
  { label: "Tiap hari jam 9", value: "0 9 * * *" },
  { label: "Hari kerja jam 9", value: "0 9 * * 1-5" },
  { label: "Senin jam 8", value: "0 8 * * 1" },
  { label: "Setiap 15 menit", value: "*/15 * * * *" },
];

const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function formatRelative(target: Date, base: Date): string {
  const diffMs = target.getTime() - base.getTime();
  const future = diffMs >= 0;
  const abs = Math.abs(diffMs);
  const sec = Math.round(abs / 1000);
  const min = Math.round(sec / 60);
  const hr = Math.round(min / 60);
  const day = Math.round(hr / 24);

  let body: string;
  if (sec < 60) body = `${sec} detik`;
  else if (min < 60) body = `${min} menit`;
  else if (hr < 48) body = `${hr} jam`;
  else body = `${day} hari`;

  return future ? `dalam ${body}` : `${body} lalu`;
}

function formatDate(d: Date): string {
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

type ParseResult =
  | { ok: true; description: string; nextDates: Date[]; grid: boolean[][] }
  | { ok: false; error: string };

function parseCron(expr: string): ParseResult {
  const trimmed = expr.trim();
  if (!trimmed) return { ok: false, error: "Masukkan cron expression." };
  try {
    const description = cronstrue.toString(trimmed);
    const iter = CronExpressionParser.parse(trimmed);
    const nextDates: Date[] = [];
    for (let i = 0; i < 5; i++) {
      nextDates.push(iter.next().toDate());
    }

    const calIter = CronExpressionParser.parse(trimmed);
    const grid: boolean[][] = Array.from({ length: 7 }, () => Array(24).fill(false));
    const horizon = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    for (let i = 0; i < 5000; i++) {
      const d = calIter.next().toDate();
      if (d > horizon) break;
      const jsDay = d.getDay();
      const row = jsDay === 0 ? 6 : jsDay - 1;
      grid[row][d.getHours()] = true;
    }

    return { ok: true, description, nextDates, grid };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Cron tidak valid." };
  }
}

export default function Home() {
  const [input, setInput] = useState("0 9 * * 1-5");
  const [expr, setExpr] = useState("0 9 * * 1-5");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setExpr(input), 200);
    return () => clearTimeout(t);
  }, [input]);

  const result = useMemo(() => parseCron(expr), [expr]);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
        <header className="mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Kapan Jalan?
          </h1>
          <p className="mt-2 text-lg text-zinc-600 dark:text-zinc-400">
            Cron expression yang gak bikin pusing
          </p>
        </header>

        <section className="mb-5">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setInput(p.value)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  input.trim() === p.value
                    ? "border-indigo-500 bg-indigo-500 text-white dark:border-indigo-400 dark:bg-indigo-400 dark:text-zinc-950"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <label
            htmlFor="cron-input"
            className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Cron expression
          </label>
          <input
            id="cron-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 font-mono text-lg tracking-wider text-zinc-900 placeholder:text-zinc-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600"
            placeholder="* * * * *"
          />
        </section>

        {!result.ok ? (
          <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <div className="font-medium">Cron tidak valid</div>
            <div className="mt-1 font-mono text-sm">{result.error}</div>
          </div>
        ) : (
          <>
            <section className="mb-12">
              <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Artinya
              </h2>
              <p className="text-2xl font-semibold leading-snug sm:text-3xl">
                {result.description}
              </p>
            </section>

            <section className="mb-12">
              <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                5 jadwal berikutnya
              </h2>
              <ul className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                {result.nextDates.map((d, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 last:border-b-0 dark:border-zinc-800"
                  >
                    <span className="font-mono text-sm sm:text-base">
                      {formatDate(d)}
                    </span>
                    {now && (
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">
                        {formatRelative(d, now)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Kalender mingguan
              </h2>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white p-3 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="min-w-[640px]">
                  <div className="flex gap-1 pl-10">
                    {Array.from({ length: 24 }).map((_, h) => (
                      <div
                        key={h}
                        className="flex-1 text-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500"
                      >
                        {h}
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex flex-col gap-1">
                    {result.grid.map((row, ri) => (
                      <div key={ri} className="flex items-center gap-1">
                        <div className="w-10 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          {DAY_LABELS[ri]}
                        </div>
                        {row.map((on, ci) => (
                          <div
                            key={ci}
                            title={`${DAY_LABELS[ri]} ${ci.toString().padStart(2, "0")}:00`}
                            className={`aspect-square flex-1 rounded ${
                              on
                                ? "bg-indigo-500 dark:bg-indigo-400"
                                : "bg-zinc-100 dark:bg-zinc-800"
                            }`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                Sel yang menyala = cron akan jalan minimal sekali di jam itu
                (jendela 14 hari ke depan).
              </p>
            </section>
          </>
        )}

        <footer className="mt-16 border-t border-zinc-200 pt-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-500">
          Format:{" "}
          <code className="font-mono">menit jam tanggal bulan hari</code>
        </footer>
      </main>
    </div>
  );
}
