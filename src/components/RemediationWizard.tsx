"use client";

import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, ArrowRight, SkipForward, X, Wrench } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

export interface WizardStep {
  id: string;
  targetSelector: string;
  eyebrowPlain: string;
  eyebrowEngineer: string;
  titlePlain: string;
  titleEngineer: string;
  bodyPlain: string;
  bodyEngineer: string;
  actionLabelPlain: string;
  actionLabelEngineer: string;
  remediatedNotePlain: string;
  remediatedNoteEngineer: string;
  severityTone: "red" | "amber";
  /** Progressive remediation stage (1..4) applied when this step is remediated */
  stageLevel: 1 | 2 | 3 | 4;
}

interface RemediationWizardProps {
  open: boolean;
  steps: WizardStep[];
  lens: "plain" | "engineer";
  /** Called when a step is applied (via "Apply Fix Now" OR clicking the spotlighted element directly) */
  onApplyStep: (step: WizardStep) => void;
  /** Called when the walkthrough completes all steps */
  onComplete: () => void;
  /** Called when user exits early or presses Escape */
  onClose: () => void;
  /** Trigger element to receive focus cleanly on Escape / close */
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

const SPOTLIGHT_PAD = 8;

export const RemediationWizard = memo(function RemediationWizard({
  open,
  steps,
  lens,
  onApplyStep,
  onComplete,
  onClose,
  returnFocusRef,
}: RemediationWizardProps) {
  const maskId = `wizard-cutout-${useId().replace(/:/g, "")}`;
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [remediating, setRemediating] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>("");

  const overlayRootRef = useRef<HTMLDivElement | null>(null);
  const cutoutRectRef = useRef<SVGRectElement | null>(null);
  const coachmarkRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remediatingRef = useRef<boolean>(false);

  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeIdx] ?? null;

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    clearAdvanceTimer();
    remediatingRef.current = false;
    setRemediating(false);
    setStepIdx(0);
    onClose();
    requestAnimationFrame(() => {
      returnFocusRef?.current?.focus();
    });
  }, [clearAdvanceTimer, onClose, returnFocusRef]);

  const advanceOrFinish = useCallback(
    (fromIndex: number) => {
      remediatingRef.current = false;
      setRemediating(false);
      if (fromIndex + 1 < steps.length) {
        setStepIdx(fromIndex + 1);
      } else {
        setStepIdx(0);
        onComplete();
        requestAnimationFrame(() => {
          returnFocusRef?.current?.focus();
        });
      }
    },
    [steps.length, onComplete, returnFocusRef]
  );

  const triggerStepRemediation = useCallback(
    (step: WizardStep, idx: number, alreadyTriggeredDom: boolean) => {
      if (remediatingRef.current) return;
      remediatingRef.current = true;
      setRemediating(true);
      if (!alreadyTriggeredDom) {
        onApplyStep(step);
      } else {
        onApplyStep(step);
      }
      const confirmCopy =
        lens === "plain" ? step.remediatedNotePlain : step.remediatedNoteEngineer;
      setAnnouncement(`Remediated: ${confirmCopy}`);

      clearAdvanceTimer();
      const delay = prefersReducedMotion() ? 220 : 680;
      advanceTimerRef.current = setTimeout(() => {
        advanceOrFinish(idx);
      }, delay);
    },
    [onApplyStep, lens, clearAdvanceTimer, advanceOrFinish]
  );

  const handleSkip = useCallback(() => {
    if (remediatingRef.current) return;
    clearAdvanceTimer();
    advanceOrFinish(safeIdx);
  }, [clearAdvanceTimer, advanceOrFinish, safeIdx]);

  // Cleanup timer on unmount or when closed
  useEffect(() => {
    if (!open) {
      clearAdvanceTimer();
      remediatingRef.current = false;
    }
    return () => clearAdvanceTimer();
  }, [open, clearAdvanceTimer]);

  // Global Escape key handler to exit cleanly and restore focus
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  // Scroll spotlighted target into center view, track its rect via rAF + CSS custom properties (zero scroll/resize re-renders)
  useEffect(() => {
    if (!open || !currentStep) return;

    const targetEl = document.querySelector<HTMLElement>(
      currentStep.targetSelector
    );

    const measure = () => {
      const root = overlayRootRef.current;
      if (!root) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;

      let cutX = Math.max(4, vw / 2 - 120);
      let cutY = Math.max(4, vh / 2 - 60);
      let cutW = Math.min(240, vw - 8);
      let cutH = Math.min(120, vh - 8);

      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const clampedTop = Math.max(8, Math.min(vh - 48, rect.top));
        const clampedHeight = Math.min(
          rect.height,
          Math.max(44, vh - clampedTop - 16)
        );
        const tLeft = Math.max(8, rect.left);
        const tWidth = Math.min(rect.width, vw - 16);

        cutX = Math.max(4, tLeft - SPOTLIGHT_PAD);
        cutY = Math.max(4, clampedTop - SPOTLIGHT_PAD);
        cutW = Math.max(0, Math.min(vw - cutX - 4, tWidth + SPOTLIGHT_PAD * 2));
        cutH = Math.max(
          0,
          Math.min(vh - cutY - 4, clampedHeight + SPOTLIGHT_PAD * 2)
        );
      }

      const desiredCardW = Math.max(240, isMobile ? vw - 24 : Math.min(372, vw - 24));
      const measuredH = coachmarkRef.current?.getBoundingClientRect().height || 248;
      const estCardH = Math.min(Math.max(220, measuredH), vh - 24);
      const gap = 16;

      let hudLeft = 12;
      let hudTop = vh - estCardH - 12;

      if (isMobile) {
        hudLeft = 12;
        const spaceBelow = vh - (cutY + cutH) - 12;
        const spaceAbove = cutY - 12;
        if (spaceBelow >= estCardH + gap) {
          hudTop = cutY + cutH + gap;
        } else if (spaceAbove >= estCardH + gap) {
          hudTop = cutY - estCardH - gap;
        } else {
          hudTop = Math.max(12, vh - estCardH - 12);
        }
      } else {
        const spaceRight = vw - (cutX + cutW) - 16;
        const spaceLeft = cutX - 16;
        const spaceBelow = vh - (cutY + cutH) - 16;
        const spaceAbove = cutY - 16;

        if (spaceRight >= desiredCardW + gap) {
          hudLeft = cutX + cutW + gap;
          hudTop = cutY;
        } else if (spaceLeft >= desiredCardW + gap) {
          hudLeft = cutX - desiredCardW - gap;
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
      root.style.setProperty("--cut-right", `${Math.min(vw, cutX + cutW).toFixed(1)}px`);
      root.style.setProperty("--cut-bottom", `${Math.min(vh, cutY + cutH).toFixed(1)}px`);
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

    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    }

    // Immediate measure + follow-up measures as smooth scroll settles
    let rafId = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    scheduleMeasure();
    const settle1 = setTimeout(scheduleMeasure, 180);
    const settle2 = setTimeout(scheduleMeasure, 420);
    const settle3 = setTimeout(() => {
      scheduleMeasure();
      primaryBtnRef.current?.focus({ preventScroll: true });
    }, 520);

    const titleText =
      lens === "plain" ? currentStep.titlePlain : currentStep.titleEngineer;
    const annTimer = setTimeout(() => {
      setAnnouncement(
        `Step ${safeIdx + 1} of ${steps.length}: ${titleText}`
      );
    }, 60);

    const ro = new ResizeObserver(scheduleMeasure);
    if (targetEl) ro.observe(targetEl);
    if (coachmarkRef.current) ro.observe(coachmarkRef.current);

    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    // Direct interaction through the SVG cutout automatically advances the wizard
    const onDirectTargetClick = () => {
      if (remediatingRef.current) return;
      triggerStepRemediation(currentStep, safeIdx, true);
    };
    if (targetEl) {
      targetEl.addEventListener("click", onDirectTargetClick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(settle1);
      clearTimeout(settle2);
      clearTimeout(settle3);
      clearTimeout(annTimer);
      ro.disconnect();
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      if (targetEl) {
        targetEl.removeEventListener("click", onDirectTargetClick);
      }
    };
  }, [open, currentStep, safeIdx, steps.length, lens, remediating, triggerStepRemediation]);

  if (!open || !currentStep) return null;

  const progressPct = Math.round(
    ((safeIdx + (remediating ? 1 : 0.25)) / steps.length) * 100
  );
  const reticleColor = remediating
    ? "#16a34a"
    : currentStep.severityTone === "amber"
      ? "#ea580c"
      : "#dc2626";
  const reticleGlow = remediating
    ? "rgba(22, 163, 74, 0.55)"
    : currentStep.severityTone === "amber"
      ? "rgba(234, 88, 12, 0.5)"
      : "rgba(220, 38, 38, 0.5)";

  return (
    <div
      ref={overlayRootRef}
      style={
        {
          "--cut-x": "16px",
          "--cut-y": "16px",
          "--cut-w": "240px",
          "--cut-h": "120px",
          "--cut-right": "256px",
          "--cut-bottom": "136px",
          "--hud-x": "12px",
          "--hud-y": "12px",
          "--hud-w": "min(372px, calc(100vw - 24px))",
        } as React.CSSProperties
      }
    >
      {/* Screen-reader live region for step and remediation announcements */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Dimming Overlay with Dynamic SVG Mask Cutout (pointer-events-none so real UI inside cutout is clickable) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] h-full w-full"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              ref={cutoutRectRef}
              x={16}
              y={16}
              width={240}
              height={120}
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
          fill="rgba(9, 9, 11, 0.72)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* 4 Perimeter Click Shields around the cutout — keeps spotlighted target 100% interactive */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="fixed top-0 right-0 left-0 z-[91]"
        style={{ height: "var(--cut-y)" }}
      />
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="fixed right-0 bottom-0 left-0 z-[91]"
        style={{ top: "var(--cut-bottom)" }}
      />
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="fixed left-0 z-[91]"
        style={{ top: "var(--cut-y)", height: "var(--cut-h)", width: "var(--cut-x)" }}
      />
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="fixed right-0 z-[91]"
        style={{ top: "var(--cut-y)", height: "var(--cut-h)", left: "var(--cut-right)" }}
      />

      {/* 2px Architectural Target Reticle + CAD Corner Registration Ticks */}
      <div
        aria-hidden="true"
        data-remediated={remediating ? "true" : "false"}
        className="wizard-reticle"
        style={
          {
            top: "var(--cut-y)",
            left: "var(--cut-x)",
            width: "var(--cut-w)",
            height: "var(--cut-h)",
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

      {/* Action-Gated Floating Nordic Hardware Coachmark HUD */}
      <div
        ref={coachmarkRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="wizard-step-title"
        aria-describedby="wizard-step-desc"
        className="wizard-coachmark max-h-[calc(100dvh-24px)] overflow-y-auto p-4 sm:p-5"
        style={{
          top: "var(--hud-y)",
          left: "var(--hud-x)",
          width: "var(--hud-w)",
          maxWidth: "calc(100vw - 24px)",
        }}
      >
        {/* Top Eyebrow + Step Counter + Exit (Esc) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)]"
              aria-hidden="true"
            >
              <Wrench className="h-3.5 w-3.5 text-[var(--ink)]" />
            </span>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--ink-secondary)]">
              GLASSBOX · STEP {safeIdx + 1}/{steps.length} ·{" "}
              {lens === "plain"
                ? currentStep.eyebrowPlain
                : currentStep.eyebrowEngineer}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Exit guided remediation wizard (Escape)"
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:min-h-[28px] sm:px-2 sm:py-0.5"
          >
            <span>Esc</span>
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {/* Step Progress Track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--grant-track-bg)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: remediating ? "#16a34a" : reticleColor,
            }}
          />
        </div>

        {/* Dual-Audience Title & Body */}
        <div className="mt-3.5 space-y-1.5">
          <h2
            id="wizard-step-title"
            className="font-heading text-base font-bold leading-snug text-[var(--ink)] sm:text-lg"
          >
            {lens === "plain"
              ? currentStep.titlePlain
              : currentStep.titleEngineer}
          </h2>
          <p
            id="wizard-step-desc"
            className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-[13px]"
          >
            {lens === "plain"
              ? currentStep.bodyPlain
              : currentStep.bodyEngineer}
          </p>
        </div>

        {/* Signal Green Micro-Confirmation OR Action-Gated Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3.5">
          {remediating ? (
            <div className="status-pill-safe status-pill-shimmer w-full justify-center px-3 py-2 text-[11px] uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                ✓ Remediated ·{" "}
                {lens === "plain"
                  ? currentStep.remediatedNotePlain
                  : currentStep.remediatedNoteEngineer}
              </span>
            </div>
          ) : (
            <>
              <button
                ref={primaryBtnRef}
                type="button"
                onClick={() => triggerStepRemediation(currentStep, safeIdx, false)}
                className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 font-ui text-xs font-semibold shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                style={{
                  backgroundColor: "var(--signal-green-btn, #15803d)",
                  color: "#ffffff",
                }}
              >
                <span>
                  {lens === "plain"
                    ? currentStep.actionLabelPlain
                    : currentStep.actionLabelEngineer}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-birch)] px-3 py-2 font-ui text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <span>Skip</span>
                <SkipForward className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});
