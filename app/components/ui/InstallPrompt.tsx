"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker if supported
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("PWA Service Worker registered with scope:", reg.scope);
        })
        .catch((err) => {
          console.warn("PWA Service Worker registration failed:", err);
        });
    }

    // 2. Check if already installed / standalone
    const isStandaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandaloneMode) {
      queueMicrotask(() => setIsStandalone(true));
      return;
    }

    // 3. Detect iOS Safari
    const ua = window.navigator.userAgent;
    const isIPadOrIPhone = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua);
    const isIosSafari = isIPadOrIPhone && isSafari;
    queueMicrotask(() => setIsIOS(isIosSafari));

    // 4. Check if dismissed recently (7 days snooze)
    const DISMISS_KEY = "fitlog_pwa_dismissed_at";
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    const isDismissedRecently =
      dismissedAt && Date.now() - parseInt(dismissedAt, 10) < 7 * 24 * 60 * 60 * 1000;

    // 5. Intercept beforeinstallprompt for Android/Chrome/Edge/Desktop
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);

      if (!isDismissedRecently) {
        // Subtle delay for natural UX
        const timer = setTimeout(() => {
          setShowPrompt(true);
        }, 3000);
        return () => clearTimeout(timer);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 6. If iOS Safari and not dismissed recently, show iOS install banner after delay
    if (isIosSafari && !isDismissedRecently) {
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 4000);
      return () => clearTimeout(timer);
    }

    // 7. Listen for successful installation
    const handleAppInstalled = () => {
      setIsStandalone(true);
      setShowPrompt(false);
      setInstalledSuccess(true);
      setTimeout(() => setInstalledSuccess(false), 4000);
    };

    window.addEventListener("appinstalled", handleAppInstalled);

    // 8. Listen for manual trigger from Settings / Navbar
    const handleManualTrigger = () => {
      if (isStandaloneMode) {
        alert("Fitlog is already installed on this device!");
        return;
      }
      setShowPrompt(true);
      if (isIosSafari) {
        setShowIOSGuide(true);
      }
    };

    window.addEventListener("fitlog-trigger-install-prompt", handleManualTrigger);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("fitlog-trigger-install-prompt", handleManualTrigger);
    };
  }, []);

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIOSGuide(false);
    localStorage.setItem("fitlog_pwa_dismissed_at", Date.now().toString());
  };

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    if (!deferredPrompt) {
      // Fallback instructions if beforeinstallprompt not available
      setShowIOSGuide(true);
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        setShowPrompt(false);
      } else {
        handleDismiss();
      }
      setDeferredPrompt(null);
    } catch (err) {
      console.error("Error during installation prompt:", err);
      handleDismiss();
    }
  };

  if (isStandalone) return null;

  return (
    <>
      {/* Success Notification Banner */}
      {installedSuccess && (
        <div className="pwa-success-toast">
          <span className="pwa-success-icon">⚡</span>
          <span>Fitlog App installed successfully! Access it from your home screen.</span>
        </div>
      )}

      {/* Main Install Pop-up / Bottom Sheet */}
      {showPrompt && (
        <div className="pwa-install-overlay" onClick={handleDismiss}>
          <div
            className="pwa-install-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Install Fitlog App"
          >
            {/* Close button */}
            <button
              type="button"
              className="pwa-close-btn"
              onClick={handleDismiss}
              aria-label="Close install prompt"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            {/* App Icon + Glow Header */}
            <div className="pwa-modal-header">
              <div className="pwa-icon-wrapper">
                <Image
                  src="/icon-192.png"
                  alt="Fitlog App Icon"
                  width={64}
                  height={64}
                  className="pwa-app-icon"
                  priority
                />
                <span className="pwa-pro-badge">PRO</span>
              </div>

              <div className="pwa-header-text">
                <div className="pwa-tagline">ATHLETIC OS</div>
                <h3 className="pwa-title">Install Fitlog Web App</h3>
                <p className="pwa-desc">
                  Add Fitlog to your home screen for full-screen athletic workouts, instant launch & offline logging.
                </p>
              </div>
            </div>

            {/* Feature Perks Pills */}
            <div className="pwa-perks-row">
              <div className="pwa-perk-pill">
                <span className="pwa-perk-bullet">⚡</span> Fast Native Feel
              </div>
              <div className="pwa-perk-pill">
                <span className="pwa-perk-bullet">📱</span> Full Screen
              </div>
              <div className="pwa-perk-pill">
                <span className="pwa-perk-bullet">🔥</span> 1-Tap Logging
              </div>
            </div>

            {/* iOS Step-by-Step Instructions if on iOS or when guide requested */}
            {(isIOS || showIOSGuide) ? (
              <div className="pwa-ios-guide">
                <div className="pwa-ios-guide-title">
                  <span>How to install on your iPhone / iPad:</span>
                </div>
                <ol className="pwa-ios-steps">
                  <li className="pwa-ios-step">
                    <span className="pwa-step-num">1</span>
                    <span>
                      Tap the <strong>Share</strong> button{" "}
                      <span className="pwa-inline-icon">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                          <polyline points="16 6 12 2 8 6" />
                          <line x1="12" y1="2" x2="12" y2="15" />
                        </svg>
                      </span>{" "}
                      in Safari toolbar
                    </span>
                  </li>
                  <li className="pwa-ios-step">
                    <span className="pwa-step-num">2</span>
                    <span>
                      Scroll down and tap <strong>Add to Home Screen</strong>{" "}
                      <span className="pwa-inline-icon">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <line x1="12" y1="8" x2="12" y2="16" />
                          <line x1="8" y1="12" x2="16" y2="12" />
                        </svg>
                      </span>
                    </span>
                  </li>
                  <li className="pwa-ios-step">
                    <span className="pwa-step-num">3</span>
                    <span>
                      Tap <strong>Add</strong> at top-right to launch Fitlog from home screen
                    </span>
                  </li>
                </ol>
                <div className="pwa-modal-actions" style={{ marginTop: "16px" }}>
                  <button type="button" className="btn btn-lime btn-block" onClick={handleDismiss}>
                    Got It
                  </button>
                </div>
              </div>
            ) : (
              /* Android / Desktop Action Buttons */
              <div className="pwa-modal-actions">
                <button
                  type="button"
                  className="btn btn-lime btn-block pwa-install-btn"
                  onClick={handleInstallClick}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Install Fitlog App</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-block pwa-dismiss-btn"
                  onClick={handleDismiss}
                >
                  Not Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
