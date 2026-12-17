import {
  ACCESS_LABELS, UID_MAX_LENGTH, compatibleGameVersion, installationPrerequisites,
  accessReadiness, readiness, checkLabel, uidTextError, type Scenario, type Progress, type UiState,
} from "./model";
import { escapeHtml as esc, icon, statusBadge } from "./ui";

const scenarios: Array<{ id: Scenario; label: string }> = [
  { id: "ready", label: "Semua siap" }, { id: "installed", label: "Terjemahan terpasang" },
  { id: "game_missing", label: "Game belum terpasang" }, { id: "unsupported", label: "Versi tidak didukung" },
  { id: "resource_missing", label: "File game belum siap" }, { id: "shizuku_missing", label: "Shizuku belum terpasang" },
  { id: "shizuku_off", label: "Shizuku belum aktif" }, { id: "permission", label: "Perlu izin Shizuku" },
  { id: "root_permission", label: "Perlu izin root" }, { id: "root_ready", label: "Root siap" },
  { id: "axmanager_missing", label: "AxManager belum terpasang" }, { id: "axmanager_off", label: "AxManager belum aktif" },
  { id: "axmanager_permission", label: "Perlu izin AxManager" }, { id: "axmanager_ready", label: "AxManager siap" },
  { id: "recovery", label: "Perlu pemulihan" }, { id: "legacy", label: "Pemasangan versi lama" },
];

function button(action: string, label: string, disabled: boolean, className = "btn btn-secondary"): string {
  return `<button type="button" class="${className}" data-action="${action}"${disabled ? " disabled" : ""}>${label}</button>`;
}

export function renderAccess(state: UiState): string {
  const d = state.dashboard;
  if (d.checks.bootstrap.status !== "ready" || !d.platformSupported) return "";
  const access = accessReadiness(d);
  const checked = d.checks.access.status === "ready";
  let actions = "";
  if (checked && d.access.method === "axmanager") {
    actions = button("setup-axmanager", `${icon("external")} ${d.axmanager.installed ? "Buka" : "Unduh"} AxManager`, state.busy);
    if (!access.ready) actions += button("request_axmanager", "Hubungkan", state.busy || !d.axmanager.installed || !d.axmanager.supported, "btn btn-primary");
  } else if (checked && d.access.method === "shizuku") {
    actions = button("setup-shizuku", `${icon("external")} ${d.shizuku.installed ? "Buka" : "Unduh"} Shizuku`, state.busy);
    if (!access.ready) actions += button("request_permission", d.shizuku.granted ? "Hubungkan Shizuku" : "Izinkan Shizuku", state.busy || !d.shizuku.installed || !d.shizuku.running, "btn btn-primary");
  } else if (checked && !access.ready) {
    actions = button("request_root", "Izinkan root", state.busy, "btn btn-primary");
  }
  const methods = (["axmanager", "shizuku", "root"] as const).map(method =>
    `<button type="button" data-action="use_${method}" aria-pressed="${d.access.method === method}" ${state.busy || d.access.method === method ? "disabled" : ""}>${ACCESS_LABELS[method]}</button>`).join("");
  const methodHelp = d.access.method === "axmanager"
    ? "Android 8+ di profil utama. Perlu aplikasi dan server AxManager 3.0.0+. Hubungkan ulang setiap aplikasi dibuka."
    : d.access.method === "shizuku" ? "Aktifkan layanan Shizuku, lalu berikan izin untuk WuwaID Mobile."
      : "Hanya untuk perangkat yang sudah di-root. Izin diminta melalui pengelola root.";
  return `<details id="access-setup" tabindex="-1" data-access-method="${d.access.method}" aria-busy="${state.busy}">
    <summary id="access-title">${icon("shield")}<span>Akses${icon("chevron")}</span>
      <small>${ACCESS_LABELS[d.access.method]}</small>
    </summary>
    <div class="disclosure-body">
      <div class="access-methods" role="group" tabindex="-1" aria-label="Metode akses">${methods}</div>
      <div class="access-details">
        ${statusBadge(access.label, access.ready ? "good" : checked ? "warning" : d.checks.access.status === "error" ? "danger" : "neutral")}
        ${access.detail ? `<p>${esc(access.detail)}</p>` : ""}
        <p class="muted">${methodHelp}</p>
        <div class="actions">${actions}${button("check-access", `${icon("refresh")} Periksa akses`, state.busy, "text-button")}</div>
      </div>
    </div>
  </details>`;
}

export function renderProgress(label: string, progress: Progress | null): string {
  return `<div class="progress-card"><div class="progress-line">${icon("refresh")}<strong role="status">${esc(progress?.label ?? label)}</strong>${progress ? `<span class="progress-percent" aria-hidden="true">${progress.percent}%</span>` : ""}</div>
    ${progress ? `<div class="progress-track" role="progressbar" aria-label="Progres operasi berkas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><span class="progress-fill" style="transform: scaleX(${progress.percent / 100})"></span></div>` : ""}</div>`;
}

export function uidValidation(state: UiState) {
  const error = state.uidDraft.length ? uidTextError(state.uidDraft) : "";
  const draft = state.uidDraft.trim();
  const unchanged = draft && draft === (state.dashboard.uid.custom ?? state.dashboard.uid.original);
  const message = error === "Masukkan teks UID kustom." ? "Isi teks selain spasi."
    : error || (unchanged ? "Teks ini sudah aktif di game." : "");
  return { message, invalid: !!error };
}

export function renderCustomize(state: UiState): string {
  const d = state.dashboard;
  const heading = `<header class="page-heading"><h1>Studio UID</h1>
    <p>Ubah teks yang tampil di game, bukan UID akun.</p></header>`;
  if (d.checks.bootstrap.status !== "ready") return `${heading}<p class="muted">${esc(checkLabel(d.checks.bootstrap))}</p>`;
  if (!d.uidAvailable) return `${heading}<p>Buka aplikasi Android untuk mengatur tampilan UID.</p>`;
  const status = readiness(d);
  const checked = d.checks.storage.status === "ready";
  const original = checked ? d.uid.original || "UID asli game" : checkLabel(d.checks.storage);
  const current = checked ? d.uid.custom ?? original : original;
  const canCustomize = !state.busy && status.ready;
  const draft = state.uidDraft.trim();
  const canApply = canCustomize && !uidTextError(state.uidDraft) && draft !== (d.uid.custom ?? d.uid.original);
  const next = !d.game.installed ? button("setup-game", "Pasang game", state.busy)
    : !accessReadiness(d).ready ? button("access-setup", "Atur akses game", state.busy)
      : !checked ? button("refresh", "Periksa file game", state.busy)
        : d.patch.legacyPending || d.patch.recoveryPending || (d.patch.installed && !d.patch.healthy) ? button("tools", "Buka Perawatan", state.busy)
          : d.checks.release.status === "error" ? button("release", "Periksa rilis", state.busy) : "";
  const validation = uidValidation(state);
  return `${heading}
    <section class="identity" aria-labelledby="uid-title">
      <h2 id="uid-title">Pratinjau</h2>
      <p id="uid-preview">${esc(draft || current)}</p>
    </section>
    <form id="uid-form">
      <div class="field-header">
        <label for="uid-input">Teks UID</label>
        <span id="uid-count">${state.uidDraft.length}/${UID_MAX_LENGTH}</span>
      </div>
      <input id="uid-input" name="customUid" type="text" maxlength="${UID_MAX_LENGTH}" value="${esc(state.uidDraft)}"
        placeholder="Rover Indonesia" autocomplete="off" spellcheck="false" aria-invalid="${validation.invalid}"
        aria-describedby="uid-count uid-validation" ${state.busy ? "disabled" : ""}/>
      <p class="field-error" id="uid-validation" aria-live="polite">${esc(validation.message)}</p>
      ${!status.ready ? `<div class="notice"><strong>${esc(status.label)}</strong>
        ${status.detail ? `<p class="uid-gate">${esc(status.detail)}</p>` : ""}${next}</div>` : ""}
      <button class="btn btn-primary" id="apply-uid" type="submit" ${canApply ? "" : "disabled"}>${icon("check")}Terapkan UID</button>
    </form>
    <dl class="uid-info">
      <div class="info-row"><dt>Aktif di game</dt><dd id="uid-active">${esc(current)}</dd></div>
      <div class="info-row"><dt>Bawaan</dt><dd>${esc(original)}</dd></div>
    </dl>
    ${button("restore-uid", `${icon("refresh")} Pulihkan bawaan`, !canCustomize || d.uid.custom === null, "text-button")}`;
}

function currentScenario(state: UiState): Scenario | null {
  const d = state.dashboard;
  if (d.checks.storage.status !== "ready") return null;
  if (!d.game.installed) return "game_missing";
  if (!compatibleGameVersion(d, d.game.version)) return "unsupported";
  if (d.access.method === "root" && !d.access.granted) return "root_permission";
  if (d.access.method === "shizuku" && !d.shizuku.installed) return "shizuku_missing";
  if (d.access.method === "shizuku" && !d.shizuku.running) return "shizuku_off";
  if (d.access.method === "axmanager" && !d.axmanager.installed) return "axmanager_missing";
  if (d.access.method === "axmanager" && !d.axmanager.running) return "axmanager_off";
  if (!d.access.granted) return d.access.method === "axmanager" ? "axmanager_permission" : "permission";
  if (!d.resource.ready) return "resource_missing";
  if (d.patch.recoveryPending) return "recovery";
  if (d.patch.legacyPending) return "legacy";
  if (d.patch.installed) return "installed";
  return d.access.method === "root" ? "root_ready" : d.access.method === "axmanager" ? "axmanager_ready" : "ready";
}

export function renderTools(state: UiState): string {
  const d = state.dashboard;
  const status = readiness(d);
  const access = accessReadiness(d);
  const checked = d.checks.storage.status === "ready";
  // Keep offline recovery and owned-file removal independent from release availability.
  const ownedAccess = d.platformSupported && checked && access.ready && d.storageWritable && d.game.installed && d.access.granted && d.resource.ready;
  const canUninstall = ownedAccess && !d.patch.recoveryPending;
  const canRecover = ownedAccess && (d.patch.recoveryPending || d.patch.legacyPending);
  const canRepair = !state.busy && (canRecover || (installationPrerequisites(d) && d.patch.installed));
  const migrating = d.patch.legacyPending && !d.patch.recoveryPending;
  const statusAction = d.checks.bootstrap.status !== "ready" || !d.platformSupported ? ""
    : !d.game.installed ? button("setup-game", "Pasang game", state.busy)
      : !access.ready ? button("access-setup", "Atur akses game", state.busy)
        : button("refresh", `${icon("refresh")} Periksa file game`, state.busy);
  const entries: [string, string][] = [
    ["Game", d.checks.bootstrap.status !== "ready" ? checkLabel(d.checks.bootstrap) : d.game.installed ? d.game.version || "Versi tidak diketahui" : "Belum terpasang"],
    ["Paket game", d.game.packageName || "—"],
    ["Akses terpilih", `${ACCESS_LABELS[d.access.method]} / ${access.ready ? "Terhubung" : "Belum terhubung"}`],
    ["Shizuku", d.checks.access.status !== "ready" ? checkLabel(d.checks.access) : !d.shizuku.installed ? "Belum terpasang" : `${d.shizuku.running ? "Aktif" : "Tidak aktif"} / ${d.shizuku.granted ? "Diizinkan" : "Belum diizinkan"}`],
    ["AxManager", d.checks.access.status !== "ready" ? checkLabel(d.checks.access) : !d.axmanager.installed ? "Tidak tersedia / AX-Stealth" : `${d.axmanager.version} / ${!d.axmanager.supported ? "Belum didukung" : d.access.method !== "axmanager" ? "Tidak dipilih" : d.axmanager.running ? "Akses server tersedia" : "Belum terhubung"}`],
    ["File game", !checked ? checkLabel(d.checks.storage) : d.resource.ready ? `Siap / ${d.resource.version}` : "Belum siap"],
    ["Terjemahan", !checked ? checkLabel(d.checks.storage) : d.patch.recoveryPending ? "Pemulihan tertunda" : d.patch.legacyPending ? "Versi lama" : d.patch.installed ? `${d.patch.version} / ${d.patch.healthy ? "Terpasang" : "Perlu perbaikan"}` : "Belum terpasang"],
    ["Rilis terbaru", d.release?.tag ?? checkLabel(d.checks.release)],
    ["Untuk versi game", d.release ? `${d.release.gameVersion.split(".").slice(0, 2).join(".")}.x` : "Belum diketahui"],
    ["Diperiksa", d.lastChecked ? new Date(d.lastChecked).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "—"],
  ];
  if (d.uidAvailable && checked) entries.push(["Tampilan UID", d.uid.custom ?? d.uid.original]);
  if (d.patch.message) entries.push(["Pemasangan", d.patch.message]);
  const selected = currentScenario(state);
  const repair = migrating ? "Migrasikan" : d.patch.recoveryPending ? "Pulihkan" : "Perbaiki";
  return `<header class="page-heading"><h1>Perawatan</h1></header>
    <section class="maintenance" aria-label="Pengelolaan terjemahan">
      <div class="health">
        <h2>${esc(status.label)}</h2>
        ${checked && d.patch.installed ? `<p>${esc(d.patch.version)}</p>` : ""}
        ${statusAction}
      </div>
      ${status.detail ? `<p class="guidance">${esc(status.detail)}</p>` : ""}
      <div class="actions">
        ${button("repair", `${icon("tools")} ${repair}`, !canRepair, canRecover ? "btn btn-primary" : "btn btn-secondary")}
        ${d.patch.installed && status.ready ? button("install", `${icon("download")} Pasang ulang`, state.busy) : ""}
        ${button("uninstall", `${icon("trash")} Hapus terjemahan`, state.busy || !d.patch.installed || !canUninstall, "text-button danger")}
      </div>
    </section>
    <section class="utility" aria-labelledby="diagnostics-title">
      <h2 id="diagnostics-title">${icon("report")}Diagnostik</h2>
      <p class="muted">UID disamarkan dalam laporan.</p>
      <div class="actions">
        ${button("save-diagnostics", `${icon("download")} Simpan laporan`, state.busy)}
        ${button("share-diagnostics", `${icon("share")} Bagikan`, state.busy, "text-button")}
      </div>
      <details id="technical-details" class="technical-details">
        <summary id="technical-summary">Detail teknis${icon("chevron")}</summary>
        <dl>${entries.map(([name, value]) => `<div class="info-row"><dt>${name}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
      </details>
    </section>
    ${d.mode === "mock" ? `<section class="utility scenario-panel">
      <label for="scenario-select">Skenario simulasi</label>
      <select id="scenario-select" ${state.busy ? "disabled" : ""}>
        <option value="" disabled ${selected === null ? "selected" : ""}>Pilih skenario</option>
        ${scenarios.map(scenario => `<option value="${scenario.id}" ${selected === scenario.id ? "selected" : ""}>${scenario.label}</option>`).join("")}
      </select>
    </section>` : ""}`;
}
