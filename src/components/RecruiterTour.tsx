"use client";

import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Play,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

export type TourStepNumber = 1 | 2 | 3 | 4 | 5;
type TourStage = TourStepNumber | "summary";

interface RecruiterTourProps {
  open: boolean;
  onClose: () => void;
  onPrintBrief: () => void;
  onEnterStep: (step: TourStepNumber) => void;
  onTriggerLockdown: () => void;
  onFinishToSummary: () => void;
  lens: "plain" | "engineer";
  lockdownTriggered: boolean;
  auditEventCount: number;
  latestAuditLabel?: string;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

const SPOTLIGHT_PAD = 8;

const STEP_SELECTORS: Record<TourStepNumber, string> = {
  1: '[data-tour-target="tour-scenarios"]',
  2: '[data-tour-target="tour-lens-switcher"]',
  3: '[data-tour-target="tour-fig1"]',
  4: '[data-tour-target="tour-kill-lockdown"]',
  5: '[data-tour-target="tour-admin-console"]',
};

export const RecruiterTour = memo(function RecruiterTour({
  open,
  onClose,
  onPrintBrief,
  onEnterStep,
  onTriggerLockdown,
  onFinishToSummary,
  lens,
  lockdownTriggered,
  auditEventCount,
  latestAuditLabel,
  returnFocusRef,
}: RecruiterTourProps) {
  const maskId = `recruiter-cutout-${useId().replace(/:/g, "")}`;
  const [stage, setStage] = useState<TourStage>(1);
  const [announcement, setAnnouncement] = useState<string>("");

  const overlayRootRef = useRef<HTMLDivElement | null>(null);
  const cutoutRectRef = useRef<SVGRectElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevOpenRef = useRef<boolean>(false);

  const handleClose = useCallback(() => {
    setStage(1);
    onClose();
    requestAnimationFrame(() => {
      returnFocusRef?.current?.focus();
    });
  }, [onClose, returnFocusRef]);

  const goToStep = useCallback(
    (next: TourStepNumber) => {
      setStage(next);
      onEnterStep(next);
    },
    [onEnterStep]
  );

  // Trigger Step 1 setup once whenever the tour transitions from closed -> open
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      prevOpenRef.current = true;
      onEnterStep(1);
    } else if (!open && prevOpenRef.current) {
      prevOpenRef.current = false;
    }
  }, [open, onEnterStep]);

  // Global Escape key + Tab focus trap inside the tour HUD / summary card
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key === "Tab" && hudRef.current) {
        const focusables = Array.from(
          hudRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !hudRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  // Update spotlight cutout & floating HUD coordinates via rAF + CSS custom properties (zero React re-renders on scroll/resize)
  useEffect(() => {
    if (!open) return;

    if (stage === "summary") {
      const t = setTimeout(() => {
        setAnnouncement(
          "Tour complete. Review the project summary, explore freely, or print an executive brief."
        );
        primaryBtnRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => clearTimeout(t);
    }

    const selector = STEP_SELECTORS[stage];

    const measure = () => {
      const root = overlayRootRef.current;
      if (!root) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;
      const targetEl = document.querySelector<HTMLElement>(selector);

      let cutX = Math.max(4, vw / 2 - 140);
      let cutY = Math.max(4, vh / 2 - 80);
      let cutW = Math.min(280, vw - 8);
      let cutH = Math.min(160, vh - 8);

      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const clampedTop = Math.max(8, Math.min(vh - 56, rect.top));
        const maxH =
          stage === 5
            ? vh - clampedTop - 8
            : Math.min(rect.height, Math.max(52, vh - clampedTop - 16));
        const tLeft = Math.max(8, rect.left);
        const tWidth = Math.min(rect.width, vw - 16);
        const tHeight = Math.max(44, maxH);

        cutX = Math.max(4, tLeft - SPOTLIGHT_PAD);
        cutY = Math.max(4, clampedTop - SPOTLIGHT_PAD);
        cutW = Math.max(0, Math.min(vw - cutX - 4, tWidth + SPOTLIGHT_PAD * 2));
        cutH = Math.max(0, Math.min(vh - cutY - 4, tHeight + SPOTLIGHT_PAD * 2));
      }

      const desiredCardW = Math.max(240, isMobile ? vw - 24 : Math.min(400, vw - 24));
      const measuredH = hudRef.current?.getBoundingClientRect().height || 268;
      const estCardH = Math.min(Math.max(220, measuredH), vh - 24);
      const gap = 16;

      let hudLeft = 12;
      let hudTop = vh - estCardH - 12;

      if (isMobile) {
        hudLeft = 12;
        if (stage === 5) {
          hudTop = Math.max(12, vh - estCardH - 12);
        } else {
          const spaceBelow = vh - (cutY + cutH) - 12;
          const spaceAbove = cutY - 12;
          if (spaceBelow >= estCardH + gap) {
            hudTop = cutY + cutH + gap;
          } else if (spaceAbove >= estCardH + gap) {
            hudTop = cutY - estCardH - gap;
          } else {
            hudTop = Math.max(12, vh - estCardH - 12);
          }
        }
      } else if (stage === 5) {
        hudLeft = Math.max(16, cutX - desiredCardW - 20);
        hudTop = Math.max(72, Math.min(vh - estCardH - 24, 120));
      } else {
        const spaceLeft = cutX - 16;
        const spaceRight = vw - (cutX + cutW) - 16;
        const spaceBelow = vh - (cutY + cutH) - 16;
        const spaceAbove = cutY - 16;

        if (spaceBelow >= estCardH + gap && stage <= 2) {
          hudLeft = Math.max(16, cutX);
          hudTop = cutY + cutH + gap;
        } else if (spaceLeft >= desiredCardW + gap) {
          hudLeft = cutX - desiredCardW - gap;
          hudTop = cutY;
        } else if (spaceRight >= desiredCardW + gap) {
          hudLeft = cutX + cutW + gap;
          hudTop = cutY;
        } else if (spaceBelow >= estCardH + gap) {
          hudLeft = cutX;
          hudTop = cutY + cutH + gap;
        } else if (spaceAbove >= estCardH + gap) {
          hudLeft = cutX;
          hudTop = cutY - estCardH - gap;
        } else {
          hudLeft = vw - desiredCardW - 16;
          hudTop = vh - estCardH - 16;
        }
      }

      hudLeft = Math.max(12, Math.min(vw - desiredCardW - 12, hudLeft));
      hudTop = Math.max(12, Math.min(vh - estCardH - 12, hudTop));

      root.style.setProperty("--cut-x", `${cutX.toFixed(1)}px`);
      root.style.setProperty("--cut-y", `${cutY.toFixed(1)}px`);
      root.style.setProperty("--cut-w", `${cutW.toFixed(1)}px`);
      root.style.setProperty("--cut-h", `${cutH.toFixed(1)}px`);
      root.style.setProperty("--hud-x", `${hudLeft.toFixed(1)}px`);
      root.style.setProperty("--hud-y", `${hudTop.toFixed(1)}px`);
      root.style.setProperty("--hud-w", `${desiredCardW.toFixed(1)}px`);

      if (cutoutRectRef.current) {
        cutoutRectRef.current.setAttribute("x", cutX.toFixed(1));
        cutoutRectRef.current.setAttribute("y", cutY.toFixed(1));
        cutoutRectRef.current.setAttribute("width", cutW.toFixed(1));
        cutoutRectRef.current.setAttribute("height", cutH.toFixed(1));
      }
    };

    const initialTarget = document.querySelector<HTMLElement>(selector);
    if (initialTarget && stage !== 5 && stage !== 2) {
      initialTarget.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: stage === 1 ? "start" : "center",
      });
    } else if (stage === 2) {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }

    let rafId = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    scheduleMeasure();
    const s1 = setTimeout(scheduleMeasure, 120);
    const s2 = setTimeout(scheduleMeasure, 340);
    const s3 = setTimeout(() => {
      scheduleMeasure();
      primaryBtnRef.current?.focus({ preventScroll: true });
    }, 460);

    const annTimer = setTimeout(() => {
      setAnnouncement(`Recruiter Tour Step ${stage} of 5.`);
    }, 80);

    const ro = new ResizeObserver(scheduleMeasure);
    if (initialTarget) ro.observe(initialTarget);
    if (hudRef.current) ro.observe(hudRef.current);

    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(s1);
      clearTimeout(s2);
      clearTimeout(s3);
      clearTimeout(annTimer);
      ro.disconnect();
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [open, stage, lockdownTriggered, lens]);

  if (!open) return null;

  // FINAL SIGN-OFF SUMMARY CARD
  if (stage === "summary") {
    return (
      <>
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
        <div
          aria-hidden="true"
          onClick={handleClose}
          className="fixed inset-0 z-[194] bg-black/65 backdrop-blur-xs"
        />
        <div className="fixed inset-0 z-[198] flex items-center justify-center p-4">
          <div
            ref={hudRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-summary-title"
            className="recruiter-tour-summary w-full max-w-[540px] max-h-[90dvh] overflow-y-auto p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "#15803d",
                    color: "#ffffff",
                  }}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="arch-eyebrow block !text-[10px]">
                    TOUR COMPLETE · 5 OF 5 STEPS
                  </span>
                  <h2
                    id="tour-summary-title"
                    className="font-heading text-lg font-bold leading-snug text-[var(--ink)] sm:text-xl"
                  >
                    Enterprise AI Bot Security, Made Visible
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close tour summary (Escape)"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              In under 60 seconds, you saw how GLASSBOX spots over-broad bot permissions, replays real attacks in 3D X-RAY view, shuts down leaked keys in 140ms, and writes an audit-ready log.
            </p>

            {/* Architecture Proof Points */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-3">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  HYBRID IAM COVERAGE
                </div>
                <div className="mt-1 font-heading text-xs font-bold text-[var(--ink)]">
                  Entra ID, CyberArk, AD &amp; Oracle
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                  Audits real enterprise bots plus custom JSON or MCP files.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-3">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  LIVE 3D &amp; LOCKDOWN
                </div>
                <div className="mt-1 font-heading text-xs font-bold text-[var(--ink)]">
                  X-RAY Maps &amp; 140ms Kill Switch
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                  Cuts extra keys down to least privilege and raises safety to 94/100.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-3">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                  GRC &amp; SIEM READY
                </div>
                <div className="mt-1 font-heading text-xs font-bold text-[var(--ink)]">
                  OWASP, NIST, RBAC &amp; JSONL
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                  Maps controls automatically and exports tamper-proof logs.
                </p>
              </div>
            </div>

            {/* Final CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--hairline)] pt-4">
              <button
                type="button"
                onClick={() => goToStep(5)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-birch)] px-3.5 py-2 font-ui text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    setTimeout(() => onPrintBrief(), 120);
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 py-2 font-ui text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Print Executive Brief</span>
                </button>

                <button
                  ref={primaryBtnRef}
                  type="button"
                  onClick={handleClose}
                  className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2 font-ui text-xs font-bold shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                  style={{
                    backgroundColor: "var(--ink)",
                    color: "var(--surface)",
                  }}
                >
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Explore Freely</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // STEPS 1–5 SPOTLIGHT + DOCKED FLOATING HUD (positioned via CSS custom properties in rAF)
  const progressPct = Math.round((stage / 5) * 100);
  const isGreenAccent = (stage === 4 && lockdownTriggered) || stage === 5;
  const reticleColor = isGreenAccent ? "#16a34a" : "#0369a1";
  const reticleGlow = isGreenAccent
    ? "rgba(22, 163, 74, 0.48)"
    : "rgba(3, 105, 161, 0.46)";

  // Zero-jargon step copy & automated primary action
  const stepMeta: {
    eyebrow: string;
    title: string;
    body: string;
    statusPill?: { tone: "green" | "blue" | "red"; text: string };
    primaryLabel: string;
    onPrimary: () => void;
  } =
    stage === 1
      ? {
          eyebrow: "THE PROBLEM",
          title: "AI bots often get dangerous \"master keys\"",
          body: "Companies connect AI helpers to tools like Entra ID, CyberArk, Active Directory, and Oracle. Too often, those bots get wide-open master keys instead of the single key they actually need.",
          primaryLabel: "Show Me How It Works",
          onPrimary: () => goToStep(2),
        }
      : stage === 2
        ? {
            eyebrow: "TWO VIEWS",
            title: "One tool that speaks two languages",
            body: "Watch the top switch flip live between Plain English for leadership and exact technical specs for engineers. Everyone sees the same risk story without getting lost in jargon.",
            statusPill: {
              tone: lens === "engineer" ? "blue" : "green",
              text:
                lens === "engineer"
                  ? "Flipping live to Security Engineer Spec..."
                  : "✓ Translated live · Plain English active",
            },
            primaryLabel: "Show Me the 3D Attack Map",
            onPrimary: () => goToStep(3),
          }
        : stage === 3
          ? {
              eyebrow: "3D ATTACK MAP",
              title: "Watch a simulated leak unfold in 3D X-RAY",
              body: "We turned on X-RAY mode to look inside this bot's keys and sent a simulated trick email. Watch the red signal travel from an inbox straight toward an outside leak.",
              statusPill: {
                tone: "red",
                text: "X-RAY ON · Live attack replay running",
              },
              primaryLabel: "Next: Instant Kill Switch",
              onPrimary: () => goToStep(4),
            }
          : stage === 4
            ? lockdownTriggered
              ? {
                  eyebrow: "KILL SWITCH",
                  title: "Leaked keys cut off in 140 milliseconds",
                  body: "Every extra master key is now revoked, the 3D shields snapped Signal Green, and this bot's safety score jumped to 94/100.",
                  statusPill: {
                    tone: "green",
                    text: "✓ 3D Shields Signal Green · Safety Score 94/100",
                  },
                  primaryLabel: "See Enterprise Audit Logs",
                  onPrimary: () => goToStep(5),
                }
              : {
                  eyebrow: "KILL SWITCH",
                  title: "Stop a runaway bot with one click",
                  body: "Right now this bot's safety score is just 11/100 and its 3D shields are open. Click below to trigger the Kill Switch and lock down its permissions automatically.",
                  statusPill: {
                    tone: "red",
                    text: "Exposed · Safety Score 11/100",
                  },
                  primaryLabel: "Show Me Lockdown",
                  onPrimary: () => {
                    onTriggerLockdown();
                    setAnnouncement(
                      "Lockdown triggered! 3D shields turned Signal Green and safety score jumped to 94 out of 100."
                    );
                  },
                }
            : {
                eyebrow: "AUDIT LOGS",
                title: "Every click creates a tamper-proof record",
                body: "The Admin & Logs console just saved your simulated attack and lockdown automatically. Security teams get instant proof of who stopped a risk and when.",
                statusPill: {
                  tone: "green",
                  text: `${auditEventCount} live events logged${latestAuditLabel ? ` · ${latestAuditLabel}` : ""}`,
                },
                primaryLabel: "View Project Summary",
                onPrimary: () => {
                  onFinishToSummary();
                  setStage("summary");
                },
              };

  return (
    <div
      ref={overlayRootRef}
      style={
        {
          "--cut-x": "16px",
          "--cut-y": "16px",
          "--cut-w": "280px",
          "--cut-h": "160px",
          "--hud-x": "12px",
          "--hud-y": "12px",
          "--hud-w": "min(392px, calc(100vw - 24px))",
        } as React.CSSProperties
      }
    >
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Dimming Overlay with Dynamic SVG Spotlight Cutout */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[190] h-full w-full"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              ref={cutoutRectRef}
              x={16}
              y={16}
              width={280}
              height={160}
              rx={16}
              ry={16}
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(9, 9, 11, 0.7)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Architectural Target Reticle around spotlighted area */}
      <div
        aria-hidden="true"
        data-remediated={isGreenAccent ? "true" : "false"}
        className="wizard-reticle"
        style={
          {
            top: "var(--cut-y)",
            left: "var(--cut-x)",
            width: "var(--cut-w)",
            height: "var(--cut-h)",
            zIndex: 194,
            "--reticle-color": reticleColor,
            "--reticle-glow": reticleGlow,
          } as React.CSSProperties
        }
      >
        <span className="wizard-reticle-tick wizard-reticle-tl" />
        <span className="wizard-reticle-tick wizard-reticle-tr" />
        <span className="wizard-reticle-tick wizard-reticle-bl" />
        <span className="wizard-reticle-tick wizard-reticle-br" />
      </div>

      {/* Docked Floating Zero-Jargon Showcase HUD */}
      <div
        ref={hudRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recruiter-tour-title"
        aria-describedby="recruiter-tour-body"
        className="wizard-coachmark max-h-[calc(100dvh-24px)] overflow-y-auto p-4 sm:p-5"
        style={{
          top: "var(--hud-y)",
          left: "var(--hud-x)",
          width: "var(--hud-w)",
          maxWidth: "calc(100vw - 24px)",
          zIndex: 198,
        }}
      >
        {/* Top Bar: Step Counter + Exit (Esc) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--ink)",
                color: "var(--surface)",
              }}
              aria-hidden="true"
            >
              <Play className="h-3 w-3 fill-current" />
            </span>
            <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--ink-secondary)]">
              STEP {stage} OF 5 · {stepMeta.eyebrow}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Exit 60-second recruiter tour (Escape)"
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:min-h-[28px] sm:px-2 sm:py-0.5"
          >
            <span>Esc</span>
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {/* 5-Step Progress Track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--grant-track-bg)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: reticleColor,
            }}
          />
        </div>

        {/* Plain-Language Copy */}
        <div className="mt-3.5 space-y-1.5">
          <h2
            id="recruiter-tour-title"
            className="font-heading text-base font-bold leading-snug text-[var(--ink)] sm:text-lg"
          >
            {stepMeta.title}
          </h2>
          <p
            id="recruiter-tour-body"
            className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-[13.5px]"
          >
            {stepMeta.body}
          </p>
        </div>

        {/* Live Action Feedback Pill */}
        {stepMeta.statusPill && (
          <div
            className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold"
            style={
              stepMeta.statusPill.tone === "green"
                ? {
                    backgroundColor: "var(--signal-green-bg)",
                    borderColor: "var(--signal-green-border)",
                    color: "var(--signal-green)",
                  }
                : stepMeta.statusPill.tone === "red"
                  ? {
                      backgroundColor: "var(--signal-red-bg)",
                      borderColor: "var(--signal-red-border)",
                      color: "var(--signal-red-text)",
                    }
                  : {
                      backgroundColor: "var(--xray-bg-active)",
                      borderColor: "var(--xray-border-active)",
                      color: "var(--ink)",
                    }
            }
          >
            {stepMeta.statusPill.tone === "green" ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{stepMeta.statusPill.text}</span>
          </div>
        )}

        {/* Controls: Back + Single Large Primary "Show Me" Button */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3.5">
          {stage > 1 ? (
            <button
              type="button"
              onClick={() => goToStep((stage - 1) as TourStepNumber)}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-birch)] px-3.5 py-2 font-ui text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-3 py-2 font-ui text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
            >
              Exit
            </button>
          )}

          <button
            ref={primaryBtnRef}
            type="button"
            onClick={stepMeta.onPrimary}
            className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 font-ui text-xs font-bold shadow-xs transition-opacity hover:opacity-92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:text-[13px]"
            style={{
              backgroundColor:
                stage === 4 && !lockdownTriggered
                  ? "#15803d"
                  : isGreenAccent
                    ? "#15803d"
                    : "var(--ink)",
              color:
                stage === 4 || isGreenAccent ? "#ffffff" : "var(--surface)",
            }}
          >
            <span>{stepMeta.primaryLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
});
