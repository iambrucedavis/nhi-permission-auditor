"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Play, Lock, X } from "lucide-react";

interface ManifestSandboxDrawerProps {
  open: boolean;
  initialText: string;
  mcpTemplateJson: string;
  customSpnTemplateJson: string;
  activeWorkloadJson: string;
  isAuditing: boolean;
  canAuditCustomPayload: boolean;
  roleLabel: string;
  roleShortLabel: string;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onAuditPayload: (rawText: string) => void;
}

function validateJson(raw: string): { valid: boolean; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, error: "Manifest cannot be empty." };
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, error: "Root JSON value must be an object." };
    }
    return { valid: true, error: null };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax.",
    };
  }
}

/**
 * Lazy-loaded Slide-Over Custom JSON / MCP Manifest Sandbox Drawer.
 * Isolates textarea typing state from AuditorDashboard and adapts into a
 * full-width responsive sheet on mobile viewports.
 */
export const ManifestSandboxDrawer = memo(function ManifestSandboxDrawer({
  open,
  initialText,
  mcpTemplateJson,
  customSpnTemplateJson,
  activeWorkloadJson,
  isAuditing,
  canAuditCustomPayload,
  roleLabel,
  roleShortLabel,
  returnFocusRef,
  onClose,
  onAuditPayload,
}: ManifestSandboxDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [text, setText] = useState<string>(initialText);

  const jsonCheck = useMemo(() => validateJson(text), [text]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
      requestAnimationFrame(() => textareaRef.current?.focus());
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
      if (pressedOutside && isOutside(ev)) onClose();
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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="manifest-drawer-title"
      className="manifest-drawer-dialog"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <span className="arch-eyebrow block !text-[10px]">
            SANDBOX // CUSTOM PAYLOAD AUDITOR
          </span>
          <h2
            id="manifest-drawer-title"
            className="font-heading text-lg font-bold tracking-tight text-[var(--ink)]"
          >
            Custom JSON / MCP Manifest
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close custom manifest drawer"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[32px] md:min-w-[32px]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto p-4 sm:p-5">
        <p className="font-ui text-xs leading-relaxed text-[var(--ink-secondary)]">
          Paste any Entra Service Principal, GCP/Oracle IAM binding, CyberArk
          vault profile, or MCP server JSON payload to evaluate least-privilege
          risk without cluttering the main canvas.
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setText(mcpTemplateJson)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[32px]"
          >
            Load MCP Template
          </button>
          <button
            type="button"
            onClick={() => setText(customSpnTemplateJson)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[32px]"
          >
            Load Custom SPN
          </button>
          <button
            type="button"
            onClick={() => setText(activeWorkloadJson)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[32px]"
          >
            Copy Active Workload
          </button>
          <button
            type="button"
            disabled={!jsonCheck.valid}
            onClick={() =>
              jsonCheck.valid && setText(JSON.stringify(JSON.parse(text), null, 2))
            }
            className="ml-auto min-h-[40px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-40 md:min-h-[32px]"
          >
            Format JSON
          </button>
        </div>

        <div className="cad-input-frame flex-1">
          <span aria-hidden="true" className="cad-reg-tick cad-reg-tl" />
          <span aria-hidden="true" className="cad-reg-tick cad-reg-tr" />
          <span aria-hidden="true" className="cad-reg-tick cad-reg-bl" />
          <span aria-hidden="true" className="cad-reg-tick cad-reg-br" />
          <div className="cad-input-well h-full">
            <label htmlFor="custom-manifest-drawer-editor" className="sr-only">
              Custom JSON or MCP Manifest Payload
            </label>
            <textarea
              ref={textareaRef}
              id="custom-manifest-drawer-editor"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  onAuditPayload(text);
                }
              }}
              spellCheck={false}
              rows={16}
              aria-invalid={!jsonCheck.valid}
              aria-describedby="drawer-json-status"
              className="cad-textarea-flat min-h-[260px] resize-y p-3.5 font-mono text-xs leading-relaxed sm:min-h-[300px]"
            />
          </div>
        </div>

        <div
          id="drawer-json-status"
          className="flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          {jsonCheck.valid ? (
            <span
              className="inline-flex items-center gap-1.5 font-ui font-medium"
              style={{ color: "var(--signal-green)" }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Valid JSON payload ready
            </span>
          ) : (
            <span
              role="alert"
              className="inline-flex items-start gap-1.5 font-ui font-medium"
              style={{ color: "var(--signal-red-text)" }}
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              {jsonCheck.error}
            </span>
          )}
          <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
            Cmd/Ctrl + Enter to Audit
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--surface-birch)] px-4 py-3.5 sm:px-5">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] cursor-pointer rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] md:min-h-[36px]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!jsonCheck.valid || isAuditing || !canAuditCustomPayload}
          title={
            canAuditCustomPayload
              ? "Audit pasted JSON payload"
              : `RBAC enforced (${roleLabel}): requires IAM Security Admin`
          }
          onClick={() => onAuditPayload(text)}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 py-2 font-ui text-xs font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 md:min-h-[38px]"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
          }}
        >
          {!canAuditCustomPayload ? (
            <>
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Locked ({roleShortLabel})
            </>
          ) : isAuditing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Auditing Payload...
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              Audit Custom Payload
            </>
          )}
        </button>
      </div>
    </dialog>
  );
});
