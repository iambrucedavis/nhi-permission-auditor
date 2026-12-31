"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Terminal, X, Zap } from "lucide-react";

export interface CliCommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
}

const DEFAULT_CLI_LINES = [
  "GLASSBOX v2.4.0 // AI AGENT & MACHINE ACCESS AUDITOR",
  "ENGINE: deterministic-policy-engine-v2.4 · ZERO-API OFFLINE READY",
  "TYPE A CLI COMMAND (help, status, audit, lockdown, kill, tour, admin, changelog, export, clear) OR SELECT BELOW",
];

let persistedCliLines: string[] = DEFAULT_CLI_LINES;

interface CliTerminalDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  commandItems: CliCommandItem[];
  onExecuteCommand: (id: string) => void;
  onRunCliCommand: (
    rawInput: string,
    pushLines: (lines: string[]) => void,
    resetLines: (lines: string[]) => void
  ) => boolean;
}

/**
 * Lazy-loaded GLASSBOX CLI Terminal & Quick Command Palette (⌘K).
 * Isolates high-frequency CLI input and active index state so typing
 * never triggers re-renders in AuditorDashboard.
 */
export const CliTerminalDrawer = memo(function CliTerminalDrawer({
  open,
  onClose,
  returnFocusRef,
  commandItems,
  onExecuteCommand,
  onRunCliCommand,
}: CliTerminalDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState<string>("");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [outputLines, setOutputLines] = useState<string[]>(
    () => persistedCliLines
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commandItems;
    return commandItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [commandItems, query]);

  const safeActiveIdx =
    filteredItems.length > 0 ? Math.min(activeIdx, filteredItems.length - 1) : 0;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (open) {
      if (!dlg.open) {
        dlg.showModal();
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    dlg.setAttribute("closedby", "any");

    const isOutside = (ev: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return (
        ev.clientX < r.left ||
        ev.clientX > r.right ||
        ev.clientY < r.top ||
        ev.clientY > r.bottom
      );
    };
    let pressedOutside = false;
    const onPointerDown = (ev: PointerEvent) => {
      pressedOutside = isOutside(ev);
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (pressedOutside && isOutside(ev)) {
        onClose();
      }
    };
    const onCancel = (ev: Event) => {
      ev.preventDefault();
      onClose();
    };

    dlg.addEventListener("pointerdown", onPointerDown);
    dlg.addEventListener("pointerup", onPointerUp);
    dlg.addEventListener("cancel", onCancel);
    const focusTarget = returnFocusRef;

    return () => {
      dlg.removeEventListener("pointerdown", onPointerDown);
      dlg.removeEventListener("pointerup", onPointerUp);
      dlg.removeEventListener("cancel", onCancel);
      if (dlg.open) dlg.close();
      requestAnimationFrame(() => focusTarget?.current?.focus());
    };
  }, [onClose, returnFocusRef]);

  function pushLines(lines: string[]) {
    setOutputLines((prev) => {
      const next = [...prev, ...lines].slice(-14);
      persistedCliLines = next;
      return next;
    });
  }

  function resetLines(lines: string[]) {
    persistedCliLines = lines;
    setOutputLines(lines);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cmd-palette-title"
      className="cmd-palette-dialog"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Terminal
            className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
            aria-hidden="true"
          />
          <h1 id="cmd-palette-title" className="sr-only">
            GLASSBOX CLI Terminal and Quick Command Palette
          </h1>
          <span
            aria-hidden="true"
            className="shrink-0 font-mono text-xs font-bold text-[var(--ink-secondary)]"
          >
            glassbox $
          </span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) =>
                  filteredItems.length > 0 ? (i + 1) % filteredItems.length : 0
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) =>
                  filteredItems.length > 0
                    ? (i - 1 + filteredItems.length) % filteredItems.length
                    : 0
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (onRunCliCommand(query, pushLines, resetLines)) {
                  setQuery("");
                  setActiveIdx(0);
                  return;
                }
                if (filteredItems[safeActiveIdx]) {
                  onExecuteCommand(filteredItems[safeActiveIdx].id);
                  onClose();
                }
              }
            }}
            placeholder="Run CLI command (help, status, audit, lockdown, kill) or filter..."
            aria-label="Run GLASSBOX CLI command or filter actions"
            className="min-w-0 w-full bg-transparent font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:outline-none sm:text-[13px]"
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close GLASSBOX CLI terminal"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[30px] md:min-w-[30px]"
        >
          <X className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Monospace CLI Output Banner */}
      <div
        aria-live="polite"
        className="max-h-[140px] shrink-0 overflow-y-auto border-b border-[var(--hairline)] bg-[var(--surface-recessed)] px-4 py-2.5 font-mono text-[10.5px] leading-relaxed text-[var(--ink-secondary)]"
      >
        {outputLines.map((line, i) => (
          <div
            key={`${i}-${line.slice(0, 16)}`}
            className={
              line.startsWith("GLASSBOX") || line.startsWith("$ ")
                ? "font-bold text-[var(--ink)]"
                : line.includes("[OK]")
                  ? "font-semibold text-[var(--signal-green)]"
                  : ""
            }
          >
            {line}
          </div>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2.5 md:max-h-[320px]">
        {filteredItems.length === 0 ? (
          <div className="px-3 py-6 text-center font-mono text-xs text-[var(--ink-secondary)]">
            No matching actions for &ldquo;{query}&rdquo; — press Enter to run
            CLI command or type{" "}
            <strong className="text-[var(--ink)]">help</strong>.
          </div>
        ) : (
          <div className="space-y-1">
            {filteredItems.map((item, idx) => {
              const showGroupHeader =
                idx === 0 || filteredItems[idx - 1].group !== item.group;
              const isSelected = idx === safeActiveIdx;
              return (
                <div key={item.id}>
                  {showGroupHeader && (
                    <div className="arch-eyebrow px-2.5 pt-2 pb-1 !text-[9.5px]">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    data-selected={isSelected ? "true" : "false"}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      onExecuteCommand(item.id);
                      onClose();
                    }}
                    className="cmd-palette-item flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-ui text-xs font-semibold text-[var(--ink)] sm:text-sm">
                      <Zap
                        className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                      {item.hint}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--surface-birch)] px-4 py-2.5 font-mono text-[10px] text-[var(--ink-secondary)]">
        <span>↑↓ Navigate · ↵ Run CLI / Action · Esc Close</span>
        <span>GLASSBOX v2.4.0 // CLI · ⌘K</span>
      </div>
    </dialog>
  );
});
