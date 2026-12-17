import { api } from "./ipc";
import { diagnosticExportMessage } from "./diagnostics";
import { appUpdateBusy, handleAppUpdate, initAppUpdates, renderAppUpdate } from "./app-update";
import {
  UID_MAX_LENGTH,
  accessReadiness,
  readiness,
  uidTextError,
  initialDashboard,
  loadCheck,
  type AccessSnapshot,
  type InspectionSnapshot,
  type Operation,
  type Scenario,
  type Section,
  type UiState,
} from "./model";
import { renderCustomize, renderProgress, renderTools, uidValidation } from "./panels";
import { renderHome } from "./home";
import { escapeHtml as esc, icon } from "./ui";

const app = document.querySelector<HTMLDivElement>("#app")!;
const toast = document.querySelector<HTMLDivElement>("#toast")!;
const dialog = document.querySelector<HTMLDialogElement>("#confirm-dialog")!;
let state: UiState = { dashboard: initialDashboard(api.mode), busy: false, progress: null, uidDraft: "" };
let section: Section = "home";
let renderedSection: Section | undefined;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let error = "";
let toastTimer: number;
let busyLabel = "";
let fileProgress = false;
let showBusyProgress = true;
let setupArmed = false;
let setupLeft = false;
let setupRefreshPending = false;
let inspectionRequested = false;

function markSetupLeave() {
  if (setupArmed) setupLeft = true;
}

function markSetupReturn() {
  if (document.visibilityState === "hidden") return;
  if (setupArmed && setupLeft) {
    setupArmed = false;
    setupRefreshPending = true;
  }
  void refreshSetupReturn();
}

function invalidateStorage() {
  const d = state.dashboard;
  d.checks.storage = loadCheck();
  d.storageWritable = false;
  d.blocker = null;
  d.resource = { ready: false, version: "" };
  d.patch = { installed: false, healthy: false, recoveryPending: false, legacyPending: false, version: "" };
  d.uid = { original: "", custom: null };
}

function applyAccess(snapshot: AccessSnapshot, reset = false) {
  if (reset || !snapshot.access.granted || snapshot.access.method !== state.dashboard.access.method)
    invalidateStorage();
  Object.assign(state.dashboard, snapshot);
  state.dashboard.checks.access = loadCheck("ready");
}

function applyInspection(snapshot: InspectionSnapshot) {
  const { inspection, ...data } = snapshot;
  const unchangedDraft = state.uidDraft === (state.dashboard.uid.custom ?? "");
  Object.assign(state.dashboard, data);
  state.dashboard.checks.access = loadCheck("ready");
  state.dashboard.checks.storage = loadCheck(inspection, inspection === "error" ? snapshot.blocker : null);
  if (unchangedDraft) state.uidDraft = snapshot.uid.custom ?? "";
}

async function loadBootstrap() {
  const d = state.dashboard;
  if (d.checks.bootstrap.status === "loading") return;
  d.checks.bootstrap = loadCheck("loading");
  render();
  try {
    const snapshot = await api.bootstrap();
    d.mode = snapshot.mode;
    d.platformSupported = snapshot.platformSupported;
    d.uidAvailable = snapshot.uidAvailable;
    d.game = snapshot.device.game;
    d.access.method = snapshot.device.accessMethod;
    d.checks.bootstrap = loadCheck("ready");
    setupRefreshPending = d.platformSupported;
  } catch (cause) {
    d.checks.bootstrap = loadCheck("error", String(cause));
  } finally {
    render();
    void refreshSetupReturn();
  }
}

async function loadRelease() {
  const d = state.dashboard;
  if (d.checks.release.status === "loading") return;
  d.checks.release = loadCheck("loading");
  render();
  try {
    d.release = await api.release();
    d.checks.release = loadCheck("ready");
  } catch (cause) {
    d.release = null;
    d.checks.release = loadCheck("error", String(cause));
  } finally {
    render();
  }
}

async function refreshSetupReturn() {
  const d = state.dashboard;
  if (!setupRefreshPending || state.busy || appUpdateBusy() ||
    d.checks.bootstrap.status !== "ready" || d.checks.access.status === "loading" ||
    document.visibilityState === "hidden") return;
  setupRefreshPending = false;
  if (!d.platformSupported) return;
  d.checks.access = loadCheck("loading");
  render();
  try {
    applyAccess(await api.accessStatus());
  } catch (cause) {
    d.checks.access = loadCheck("error", String(cause));
    invalidateStorage();
  } finally {
    render();
    void inspectWhenNeeded();
    if (setupRefreshPending) void refreshSetupReturn();
  }
}

async function inspectStorage() {
  inspectionRequested = false;
  await execute(async () => {
    state.dashboard.checks.storage = loadCheck("loading");
    render();
    try {
      applyInspection(await api.inspect());
    } catch (cause) {
      state.dashboard.checks.storage = loadCheck("error", cause instanceof Error ? cause.message : String(cause));
      throw cause;
    }
  }, "Memeriksa file game…", { showProgress: false });
}

async function inspectWhenNeeded() {
  if (state.dashboard.checks.storage.status !== "not_checked") inspectionRequested = false;
  if (!inspectionRequested || state.busy || appUpdateBusy() || !accessReadiness(state.dashboard).ready) return;
  await inspectStorage();
}

window.addEventListener("blur", markSetupLeave);
window.addEventListener("focus", markSetupReturn);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") markSetupLeave();
  else markSetupReturn();
});
type ThemePreference = "light" | "dark" | "system";
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let themePreference = document.documentElement.dataset.themePreference as ThemePreference;
const themeOptions: { id: ThemePreference; label: string; icon: string }[] = [
  { id: "light", label: "Terang", icon: "sun" },
  { id: "dark", label: "Gelap", icon: "moon" },
  { id: "system", label: "Sistem", icon: "system" },
];

function applyTheme() {
  const theme = themePreference === "system"
    ? (systemTheme.matches ? "dark" : "light")
    : themePreference;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePreference = themePreference;
  void api.setTheme(theme).catch(() => {
    // Window chrome failure must not block the chosen WebView theme or game UI.
  });
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content =
    theme === "dark" ? "#102338" : "#fbf6e9";
  app.querySelectorAll<HTMLButtonElement>("[data-theme-choice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === themePreference));
  });
}
systemTheme.addEventListener("change", () => {
  if (themePreference === "system") applyTheme();
});

// Older Android WebViews do not shrink visualViewport when the IME opens.
// Native insets supply the actual visible edge; scroll only if typing is hidden.
window.addEventListener("wuwa-insets", (event) => {
  const { keyboardHeight, visibleHeight } = (event as CustomEvent<{
    keyboardHeight: number; visibleHeight: number;
  }>).detail;
  const input = app.querySelector<HTMLInputElement>("#uid-input");
  if (!keyboardHeight || !input || document.activeElement !== input) return;
  const bottom = Math.min(visibleHeight, window.visualViewport?.height ?? window.innerHeight);
  const overlap = input.getBoundingClientRect().bottom - bottom + 20;
  if (overlap > 0) window.scrollBy(0, overlap);
});

function renderThemeControl() {
  return `<details class="appearance">
    <summary aria-label="Tema tampilan" title="Tema tampilan">${icon("sun")}${icon("moon")}</summary>
    <div class="theme-control" role="group" aria-label="Pilih tema">
      ${themeOptions.map(option => `<button type="button" data-theme-choice="${option.id}" aria-pressed="${themePreference === option.id}">
        ${icon(option.icon)}${option.label}
      </button>`).join("")}
    </div>
  </details>`;
}

function closeAppearance(restoreFocus = false) {
  const menu = app.querySelector<HTMLDetailsElement>(".appearance[open]");
  if (!menu) return;
  menu.open = false;
  if (restoreFocus) menu.querySelector("summary")!.focus({ preventScroll: true });
}

function dismissAppearance(event: Event) {
  if (event.target instanceof Element && !event.target.closest(".appearance")) closeAppearance();
}

document.addEventListener("click", dismissAppearance);
document.addEventListener("focusin", dismissAppearance);
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeAppearance(true);
});

function notify(message: string) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 5500);
}

function renderShell() {
  app.innerHTML = `<header class="masthead">
    <a class="brand" href="#main-content" aria-label="WuwaID Mobile, Beranda">
      <svg viewBox="0 0 40 40" width="36" height="36" fill="currentColor" aria-hidden="true">
        <path d="M1 22C9 26 11 4 25 7C38 10 33 24 26 20C31 20 31 14 26 14C18 14 17 39 1 22Z"/>
        <path d="M4 27C23 39 17 12 28 24Q32 27 39 17C39 35 24 27 22 31Q12 37 4 27M11 4Q11 10 16 10Q11 10 11 16Q11 10 6 10Q11 10 11 4"/>
      </svg>WuwaID
    </a>
    ${state.dashboard.mode === "mock" ? '<span class="simulation">Simulasi</span>' : ""}
    ${renderThemeControl()}
  </header>
  <div class="workspace">
    <main id="main-content" tabindex="-1"></main>
    <nav class="app-nav" aria-label="Navigasi utama">
      <button type="button" data-section="home">${icon("arrow")}Beranda</button>
      <button type="button" data-section="customize">Studio UID${icon("arrow")}</button>
      <button type="button" data-section="tools">Perawatan${icon("arrow")}</button>
    </nav>
    <footer>${state.dashboard.mode === "mock" ? "Simulasi tidak mengubah file game.<br>" : ""}Proyek komunitas, tidak berafiliasi dengan Kuro Games.</footer>
  </div>`;
}

function render() {
  const content = app.querySelector<HTMLElement>("#main-content")!;
  const sameSection = renderedSection === section;
  const active = document.activeElement as HTMLElement | null;
  const focused = sameSection && content.contains(active) ? active : null;
  const focusAction = focused?.dataset.action;
  const scopeId = focused?.closest("section[id], details[id]")?.id;
  const accessSelectorFocused = focused?.classList.contains("access-methods");
  const uidSelection = focused instanceof HTMLInputElement && focused.id === "uid-input"
    ? { start: focused.selectionStart, end: focused.selectionEnd, direction: focused.selectionDirection }
    : null;
  const openDetails = sameSection ? [...content.querySelectorAll<HTMLDetailsElement>("details[open][id]")].map(details => details.id) : [];
  const previousMethod = content.querySelector<HTMLElement>("#access-setup")?.dataset.accessMethod;
  const nextMethod = state.dashboard.access.method;
  if (!sameSection) {
    app.dataset.page = section;
    app.querySelector(".app-nav [aria-current]")?.removeAttribute("aria-current");
    app.querySelector(`.app-nav [data-section="${section}"]`)?.setAttribute("aria-current", "page");
  }
  const panelState = appUpdateBusy() || state.dashboard.checks.bootstrap.status !== "ready" ||
    state.dashboard.checks.access.status === "loading" ? { ...state, busy: true } : state;
  content.innerHTML = `
    ${error ? `<div class="error-banner" role="alert">${icon("alert")}<div><strong>Operasi tidak selesai</strong><p>${esc(error)}</p></div><button type="button" class="icon-btn" data-action="dismiss-error" aria-label="Tutup pesan">${icon("close")}</button></div>` : ""}
    ${section !== "home" && state.dashboard.checks.bootstrap.status === "error" ? `<div class="error-banner" role="alert">${icon("alert")}<div><strong>Gagal memuat perangkat</strong><p>${esc(state.dashboard.checks.bootstrap.error ?? "")}</p></div><button type="button" class="btn btn-secondary" data-action="bootstrap">Coba lagi</button></div>` : ""}
    ${section !== "home" && state.busy && showBusyProgress ? renderProgress(busyLabel, fileProgress ? state.progress : null) : ""}
    ${section === "home" ? renderHome(panelState, state.busy || appUpdateBusy(), state.busy && showBusyProgress ? { label: busyLabel, progress: fileProgress ? state.progress : null } : null) : section === "customize" ? renderCustomize(panelState) : renderTools(panelState)}
    ${renderAppUpdate(panelState.busy, section === "tools")}`;
  renderedSection = section;
  const nextAccess = content.querySelector<HTMLElement>("#access-setup");
  if (sameSection && previousMethod && previousMethod !== nextMethod)
    nextAccess?.classList.add("access-changed");
  for (const id of openDetails) {
    const details = document.getElementById(id) as HTMLDetailsElement | null;
    if (details) details.open = true;
  }

  if (focusAction) {
    const scope = (scopeId ? document.getElementById(scopeId) : null) ?? content;
    const target = scope.querySelector<HTMLElement>(`[data-action="${focusAction}"]`);
    if (focusAction.startsWith("use_") && target instanceof HTMLButtonElement && target.disabled)
      nextAccess?.querySelector<HTMLElement>(".access-methods")?.focus({ preventScroll: true });
    else if (target && !target.matches(":disabled")) target.focus({ preventScroll: true });
    else (scope instanceof HTMLElement && scope.tabIndex === -1 ? scope : content).focus({ preventScroll: true });
  } else if (accessSelectorFocused) {
    nextAccess?.querySelector<HTMLElement>(".access-methods")?.focus({ preventScroll: true });
  } else if (focused?.id) {
    document.getElementById(focused.id)?.focus({ preventScroll: true });
  }
  if (uidSelection)
    content.querySelector<HTMLInputElement>("#uid-input")?.setSelectionRange(uidSelection.start, uidSelection.end, uidSelection.direction ?? "none");
}

function navigate(next: Section) {
  if (next === section) {
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  section = next;
  inspectionRequested = section !== "home" && state.dashboard.checks.storage.status === "not_checked";
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  app.querySelector<HTMLElement>("#main-content")?.focus({ preventScroll: true });
  void inspectWhenNeeded();
}

async function execute(work: () => Promise<void>, label = "Memeriksa status…",
  options: { fileProgress?: boolean; showProgress?: boolean } = {}) {
  if (state.busy || appUpdateBusy() || state.dashboard.checks.bootstrap.status !== "ready" ||
    state.dashboard.checks.access.status === "loading") return;
  const busyTrace = api.beginBusy();
  state.busy = true;
  state.progress = null;
  busyLabel = label;
  fileProgress = options.fileProgress ?? false;
  showBusyProgress = options.showProgress ?? true;
  error = "";
  render();
  try {
    await busyTrace;
    await work();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : String(cause);
  } finally {
    try {
      await api.endBusy();
    } finally {
      state.busy = false;
      state.progress = null;
      render();
      void refreshSetupReturn();
      void inspectWhenNeeded();
    }
  }
}

async function operate(operation: Operation, uidText?: string) {
  const labels: Record<Operation, string> = {
    install: "Menyiapkan pemasangan…",
    repair: "Menyiapkan pemulihan…",
    uninstall: "Menyiapkan penghapusan…",
    apply_uid: "Menyiapkan UID kustom…",
    restore_uid: "Memulihkan UID bawaan…",
    launch_game: "Membuka game…",
    request_permission: "Menunggu izin Shizuku…",
    request_root: "Menghubungkan root…",
    request_axmanager: "Menghubungkan AxManager…",
    use_root: "Memilih Root…",
    use_shizuku: "Memilih Shizuku…",
    use_axmanager: "Memilih AxManager…",
  };
  await execute(async () => {
    let result;
    try {
      result = await api.run(operation, uidText);
    } catch (cause) {
      invalidateStorage();
      inspectionRequested = false;
      setupRefreshPending = true;
      throw cause;
    }
    if (result.kind === "access") {
      applyAccess(result.snapshot, operation !== "launch_game");
    } else {
      applyInspection(result.snapshot);
      if (result.release) {
        state.dashboard.release = result.release;
        state.dashboard.checks.release = loadCheck("ready");
      }
    }
    if (operation === "use_root" || operation === "use_shizuku" || operation === "use_axmanager") return;
    if (
      operation === "apply_uid" ||
      operation === "restore_uid" ||
      operation === "uninstall"
    )
      state.uidDraft = state.dashboard.uid.custom ?? "";
    const messages: Record<Exclude<Operation, "use_root" | "use_shizuku" | "use_axmanager">, string> = {
      install: `Terjemahan ${state.dashboard.patch.version} terpasang.`,
      repair: state.dashboard.patch.installed
        ? "Pemasangan dipulihkan."
        : "Transaksi dipulihkan. Terjemahan belum terpasang.",
      uninstall: state.dashboard.mode === "mock"
        ? "Terjemahan dihapus. Tampilan UID direset."
        : "Terjemahan dihapus.",
      apply_uid: "UID kustom diterapkan.",
      restore_uid: "UID bawaan dipulihkan.",
      launch_game: state.dashboard.mode === "mock"
        ? "Simulasi buka game selesai."
        : "Game dibuka.",
      request_permission: "Izin Shizuku diberikan.",
      request_root: "Akses root aktif.",
      request_axmanager: "AxManager terhubung.",
    };
    notify(messages[operation]);
  }, labels[operation], {
    fileProgress: ["install", "repair", "uninstall", "apply_uid", "restore_uid"].includes(operation),
    showProgress: operation !== "use_root" && operation !== "use_shizuku" && operation !== "use_axmanager",
  });
}

function closeOtherPanels(panel: HTMLDetailsElement) {
  app.querySelectorAll<HTMLDetailsElement>(".ledger details[open]").forEach(item => {
    if (item !== panel) item.open = false;
  });
}

function reveal(panel: HTMLDetailsElement) {
  panel.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "nearest" });
}

app.addEventListener("click", async (event) => {
  const themeButton = (event.target as Element).closest<HTMLButtonElement>("[data-theme-choice]");
  if (themeButton) {
    themePreference = themeButton.dataset.themeChoice as ThemePreference;
    try {
      localStorage.setItem("wuwaidmobile.theme", themePreference);
    } catch {
      notify("Tema hanya berlaku untuk sesi ini; gagal menyimpan preferensi.");
    }
    applyTheme();
    closeAppearance(true);
    return;
  }
  const summary = (event.target as Element).closest(".ledger summary");
  if (summary) {
    const panel = summary.closest("details")!;
    if (!panel.open) {
      closeOtherPanels(panel);
      requestAnimationFrame(() => {
        if (panel.isConnected && panel.open) reveal(panel);
      });
    }
    return;
  }
  const button = (event.target as Element).closest<HTMLElement>(
    "[data-section], [data-action], .brand",
  );
  if (!button || button.hasAttribute("disabled")) return;
  if (button.dataset.section || button.classList.contains("brand")) {
    event.preventDefault();
    navigate((button.dataset.section as Section) || "home");
    return;
  }
  const action = button.dataset.action;
  if (await handleAppUpdate(action, state.busy || state.dashboard.checks.bootstrap.status !== "ready" ||
    state.dashboard.checks.access.status === "loading")) {
    void refreshSetupReturn();
    void inspectWhenNeeded();
    return;
  }
  if (action === "dismiss-error") {
    error = "";
    render();
  } else if (action === "access-setup") {
    if (section !== "home") {
      navigate("home");
    }
    const setup = app.querySelector<HTMLDetailsElement>("#access-setup");
    if (setup) {
      closeOtherPanels(setup);
      setup.open = true;
      reveal(setup);
      setup.focus({ preventScroll: true });
    }
  } else if (action === "tools") {
    navigate("tools");
  } else if (action === "compatibility") {
    navigate("tools");
    const summary = app.querySelector<HTMLElement>("#technical-summary");
    const details = summary?.closest("details");
    if (details) {
      details.open = true;
      details.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "nearest" });
      summary?.focus({ preventScroll: true });
    }
  } else if (action === "bootstrap") {
    void loadBootstrap();
  } else if (action === "release-notes") {
    await execute(() => api.openSetup("release"), "Membuka catatan rilis…", { showProgress: false });
  } else if (action === "release") {
    if (!state.busy && !appUpdateBusy()) void loadRelease();
  } else if (action === "check-access") {
    setupRefreshPending = true;
    void refreshSetupReturn();
  } else if (action === "refresh") {
    await inspectStorage();
  } else if (action === "restore-uid") {
    await operate("restore_uid");
  } else if (action === "uninstall") {
    dialog.querySelector("p")!.textContent = state.dashboard.mode === "mock"
      ? "Terjemahan simulasi dihapus dan tampilan UID kembali ke bawaan. File game tidak diubah."
      : "Berkas terjemahan yang dipasang WuwaID Mobile dihapus. File asli game tetap utuh.";
    dialog.showModal();
  } else if (action === "save-diagnostics" || action === "share-diagnostics") {
    await execute(async () => {
      const result = await api.exportDiagnostics(action === "save-diagnostics" ? "save" : "share");
      const message = diagnosticExportMessage(result);
      if (result.status === "failed") throw new Error(message);
      notify(message);
    }, "Menyiapkan laporan diagnostik…");
  } else if (action === "setup-game" || action === "setup-shizuku" || action === "setup-axmanager") {
    if (state.dashboard.mode === "native") {
      await execute(async () => {
        setupArmed = true;
        setupLeft = false;
        try {
          await api.openSetup(action === "setup-game" ? "game" : action === "setup-axmanager" ? "axmanager" : "shizuku");
        } catch (cause) {
          setupArmed = false;
          setupRefreshPending = false;
          throw cause;
        }
        notify("Kembali ke sini setelah pengaturan selesai.");
      }, "Membuka pengaturan…");
    } else {
      navigate("tools");
      notify("Pilih kondisi di Skenario simulasi.");
    }
  } else if (
    action &&
    ["install", "repair", "launch_game", "request_permission", "request_root", "request_axmanager", "use_root", "use_shizuku", "use_axmanager"].includes(action)
  )
    await operate(action as Operation);
});

app.addEventListener("input", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id !== "uid-input") return;
  state.uidDraft = input.value;
  const draft = state.uidDraft.trim();
  const d = state.dashboard;
  app.querySelector<HTMLElement>("#uid-count")!.textContent =
    `${state.uidDraft.length}/${UID_MAX_LENGTH}`;
  app.querySelector<HTMLElement>("#uid-preview")!.textContent =
    draft || (d.checks.storage.status === "ready" ? d.uid.custom ?? d.uid.original : "Belum diperiksa");
  const validation = uidValidation(state);
  input.setAttribute("aria-invalid", String(validation.invalid));
  app.querySelector<HTMLElement>("#uid-validation")!.textContent = validation.message;
  app.querySelector<HTMLButtonElement>("#apply-uid")!.disabled =
    state.busy ||
    !d.uidAvailable ||
    !readiness(d).ready ||
    !!uidTextError(state.uidDraft) ||
    draft === (d.uid.custom ?? d.uid.original);
});

app.addEventListener("submit", async (event) => {
  if ((event.target as HTMLFormElement).id !== "uid-form") return;
  event.preventDefault();
  if (app.querySelector<HTMLButtonElement>("#apply-uid")!.disabled) return;
  await operate("apply_uid", state.uidDraft);
});

app.addEventListener("change", async (event) => {
  const target = event.target as HTMLSelectElement;
  if (target.id === "scenario-select")
    await execute(async () => {
      state.dashboard = await api.setScenario(target.value as Scenario);
      state.uidDraft = state.dashboard.uid.custom ?? "";
      notify("Skenario diubah.");
    });
});

document
  .querySelector("#cancel-uninstall")!
  .addEventListener("click", () => dialog.close());
document
  .querySelector("#confirm-uninstall")!
  .addEventListener("click", async () => {
    dialog.close();
    await operate("uninstall");
  });

api.subscribeProgress((progress) => {
  if (state?.busy && fileProgress) {
    state.progress = progress;
    // Progress must not replace navigation, theme controls, or focused inputs.
    const card = app.querySelector<HTMLElement>("#main-content .progress-card");
    if (!card) return;
    const track = card.querySelector<HTMLElement>(".progress-track");
    if (!track) {
      card.outerHTML = renderProgress(busyLabel, progress);
      return;
    }
    const label = card.querySelector("strong")!;
    if (label.textContent !== progress.label) label.textContent = progress.label;
    card.querySelector(".progress-percent")!.textContent = `${progress.percent}%`;
    track.setAttribute("aria-valuenow", String(progress.percent));
    track.querySelector<HTMLElement>(".progress-fill")!.style.transform = `scaleX(${progress.percent / 100})`;
  }
});

function start() {
  renderShell();
  applyTheme();
  render();
  void loadBootstrap();
  void loadRelease();
  void initAppUpdates(() => {
    render();
    void refreshSetupReturn();
    void inspectWhenNeeded();
  });
}
start();
