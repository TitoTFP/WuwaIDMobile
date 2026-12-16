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
  return `<section id="access-setup" class="panel access-panel" tabindex="-1" data-access-method="${d.access.method}" aria-busy="${state.busy}" aria-labelledby="access-title">
    <div class="panel-heading"><h2 id="access-title">Akses game</h2>${icon("shield")}</div>
    <p class="section-intro">Pilih cara WuwaID mengakses file game.</p>
    <div class="access-methods" role="group" tabindex="-1" aria-label="Metode akses">${methods}</div>
    <div class="access-details">
      ${statusBadge(access.label, access.ready ? "good" : checked ? "warning" : d.checks.access.status === "error" ? "danger" : "neutral")}
      ${access.detail ? `<p>${esc(access.detail)}</p>` : ""}
      <div class="actions">${actions}${button("check-access", `${icon("refresh")} Periksa akses`, state.busy, "text-button")}</div>
      <p class="access-note">${methodHelp}</p>
    </div>
  </section>`;
}

export function renderProgress(label: string, progress: Progress | null): string {
  return `<div class="progress-card"><div class="progress-line">${icon("refresh")}<strong role="status">${esc(progress?.label ?? label)}</strong>${progress ? `<span class="progress-percent" aria-hidden="true">${progress.percent}%</span>` : ""}</div>
    ${progress ? `<div class="progress-track" role="progressbar" aria-label="Progres operasi berkas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><span class="progress-fill" style="transform: scaleX(${progress.percent / 100})"></span></div>` : ""}</div>`;
}

export function uidValidation(state: UiState): string {
  const draft = state.uidDraft.trim();
  if (!state.uidDraft.length) return "";
  const error = uidTextError(state.uidDraft);
  if (error) return error === "Masukkan teks UID kustom." ? "Isi teks selain spasi." : error;
  if (draft && draft === (state.dashboard.uid.custom ?? state.dashboard.uid.original)) return "Teks ini sudah aktif di game.";
  return "";
}

export function renderCustomize(state: UiState): string {
  const d = state.dashboard;
  const heading = `<header class="page-heading"><div><h1>Studio UID</h1><p>Detail kecil. Identitas yang lebih personal.</p></div><span class="heading-emblem">${icon("id")}</span></header>`;
  if (d.checks.bootstrap.status !== "ready") return `${heading}<p class="muted">${esc(checkLabel(d.checks.bootstrap))}</p>`;
  if (!d.uidAvailable) return `${heading}<section class="panel"><h2>Studio ini tersedia di Android</h2><p class="muted">Buka aplikasi Android untuk menyesuaikan tampilan UID.</p><button type="button" class="text-button" data-section="home">Kembali ke Beranda</button></section>`;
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
    ${!status.ready ? `<div class="uid-notice">${icon("info")}<div><strong>${esc(status.label)}</strong>${status.detail ? `<p class="muted uid-gate">${esc(status.detail)}</p>` : ""}</div>${next}</div>` : ""}
    <div class="uid-grid">
      <section class="uid-ticket" aria-labelledby="uid-title">
        <div class="panel-heading"><h2 id="uid-title">Pratinjau tampilan</h2>${icon("id")}</div>
        <p class="uid-display-label">Wuthering Waves / UID</p>
        <p class="uid-display" id="uid-preview">${esc(draft || current)}</p>
        <p class="uid-preview-note">Pratinjau teks, bukan tampilan persis dalam game.</p>
        <dl class="uid-info"><div><dt>Aktif di game</dt><dd id="uid-active">${esc(current)}</dd></div><div><dt>Bawaan</dt><dd>${esc(original)}</dd></div></dl>
      </section>
      <section class="panel uid-editor" aria-labelledby="uid-edit-title">
        <div class="panel-heading"><h2 id="uid-edit-title">Tulis versimu</h2></div>
        <form id="uid-form">
          <label class="field-label" for="uid-input">Teks pengganti UID</label>
          <input class="uid-input" id="uid-input" name="customUid" type="text" maxlength="${UID_MAX_LENGTH}" value="${esc(state.uidDraft)}" placeholder="Rover Indonesia" autocomplete="off" spellcheck="false" aria-invalid="${!!validation}" aria-describedby="uid-help uid-validation" ${state.busy ? "disabled" : ""}/>
          <div class="uid-input-meta"><span id="uid-help">Maksimal ${UID_MAX_LENGTH} karakter</span><span id="uid-count">${state.uidDraft.length}/${UID_MAX_LENGTH}</span></div>
          <p class="uid-validation" id="uid-validation" aria-live="polite">${esc(validation)}</p>
          <div class="actions"><button class="btn btn-primary" id="apply-uid" type="submit" ${canApply ? "" : "disabled"}>${icon("check")} Terapkan UID</button>${button("restore-uid", "Pulihkan bawaan", !canCustomize || d.uid.custom === null, "text-button")}</div>
        </form>
        <p class="editor-note">Hanya mengubah teks yang ditampilkan. UID akun dan data permainanmu tidak berubah.</p>
      </section>
    </div>`;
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
  return `<header class="page-heading"><div><h1>Perawatan</h1><p>Jaga terjemahan tetap siap untuk perjalanan berikutnya.</p></div><span class="heading-emblem">${icon("tools")}</span></header>
    <section class="health-banner" aria-labelledby="health-title">${icon(status.ready ? "shield" : "info")}<div><h2 id="health-title">${esc(status.label)}</h2>${status.detail ? `<p class="muted">${esc(status.detail)}</p>` : ""}</div>${statusAction}</section>
    <div class="tools-grid">
      <section class="panel maintenance-panel" aria-label="Pengelolaan terjemahan">
        <div class="tool-row"><span class="tool-icon">${icon("shield")}</span><div class="tool-copy"><h2>${migrating ? "Migrasi versi lama" : "Perbaiki pemasangan"}</h2><p class="muted">${d.patch.recoveryPending ? "Lanjutkan pemulihan transaksi yang tertunda." : migrating ? "Gunakan kembali berkas terverifikasi tanpa mengunduh ulang." : "Periksa dan pulihkan paket terjemahan yang bermasalah."}</p></div><div class="actions">${button("repair", migrating ? "Migrasikan" : "Perbaiki", !canRepair)}</div></div>
        <div class="tool-row"><span class="tool-icon">${icon("download")}</span><div class="tool-copy"><h2>Laporan diagnostik</h2><p class="muted">Simpan atau bagikan laporan saat meminta bantuan. UID disamarkan otomatis.</p></div><div class="actions">${button("save-diagnostics", "Simpan laporan", state.busy)}${button("share-diagnostics", "Bagikan", state.busy, "text-button")}</div></div>
        <div class="tool-row tool-destructive"><span class="tool-icon">${icon("trash")}</span><div class="tool-copy"><h2>Hapus terjemahan</h2><p class="muted">Hanya berkas kelolaan WuwaID yang dihapus. File asli game tetap utuh.</p></div><div class="actions">${button("uninstall", "Hapus terjemahan", state.busy || !d.patch.installed || !canUninstall, "btn btn-danger")}</div></div>
      </section>
      <aside class="tools-aside">
        <details class="panel technical-details"><summary id="technical-summary"><span>${icon("info")} Detail teknis</span>${icon("chevron")}</summary><dl class="info-list">${entries.map(([name, value]) => `<div class="info-row"><dt>${name}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></details>
        ${d.mode === "mock" ? `<section class="panel scenario-panel"><label class="field-label" for="scenario-select">Skenario simulasi</label><p>Coba berbagai kondisi tanpa mengubah file game.</p><select class="select" id="scenario-select" ${state.busy ? "disabled" : ""}><option value="" disabled ${selected === null ? "selected" : ""}>Pilih skenario</option>${scenarios.map(scenario => `<option value="${scenario.id}" ${selected === scenario.id ? "selected" : ""}>${scenario.label}</option>`).join("")}</select></section>` : ""}
      </aside>
    </div>`;
}
