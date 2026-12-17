import { accessReadiness, checkLabel, compatibleGameVersion, readiness, type Progress, type UiState } from "./model";
import { renderAccess, renderProgress } from "./panels";
import { escapeHtml as esc, icon, type StatusTone } from "./ui";

export function renderHome(state: UiState, bootstrapBusy = false, operation: { label: string; progress: Progress | null } | null = null): string {
  const { dashboard: d, busy } = state;
  const status = readiness(d);
  const access = accessReadiness(d);
  const { bootstrap, storage, release } = d.checks;
  const checked = storage.status === "ready";
  const knownRelease = release.status === "ready" && (d.mode === "mock" || !!d.release);
  const gameMismatch = knownRelease && d.game.installed && !compatibleGameVersion(d, d.game.version);
  const fileMismatch = knownRelease && checked && d.resource.ready && !compatibleGameVersion(d, d.resource.version);
  let primary: { action: string; label: string; symbol: string } | null = { action: "install", label: "Pasang terjemahan", symbol: "download" };
  if (bootstrap.status !== "ready") primary = bootstrap.status === "error" ? { action: "bootstrap", label: "Coba muat ulang", symbol: "refresh" } : null;
  else if (!d.platformSupported) primary = null;
  else if (!d.game.installed) primary = { action: "setup-game", label: "Pasang game", symbol: "external" };
  else if (!access.ready) primary = d.checks.access.status === "loading" ? null : { action: "access-setup", label: "Atur akses game", symbol: "shield" };
  else if (!checked) primary = { action: "refresh", label: storage.status === "error" ? "Periksa ulang file game" : "Periksa file game", symbol: "refresh" };
  else if (d.patch.legacyPending || d.patch.recoveryPending) primary = { action: "tools", label: "Buka Perawatan", symbol: "tools" };
  else if (!knownRelease || !d.release) primary = { action: "release", label: "Periksa rilis", symbol: "refresh" };
  else if (gameMismatch) primary = { action: "compatibility", label: "Lihat kompatibilitas", symbol: "info" };
  else if (!d.resource.ready || fileMismatch) primary = { action: "launch_game", label: "Selesaikan unduhan di game", symbol: "external" };
  else if (!status.ready) primary = { action: "tools", label: "Buka Perawatan", symbol: "tools" };
  else if (d.patch.installed) primary = d.mode === "native" && d.release.tag !== d.patch.version
    ? { action: "install", label: "Perbarui terjemahan", symbol: "download" }
    : { action: "launch_game", label: "Buka game", symbol: "external" };

  const rows: { title: string; value: string; symbol: string; tone: StatusTone }[] = [
    { title: "Wuthering Waves", symbol: "game", value: bootstrap.status !== "ready" ? checkLabel(bootstrap)
      : !d.platformSupported ? "Perlu Android" : !d.game.installed ? "Belum terpasang"
        : `${d.game.packageName.includes("samsung") ? "Galaxy Store" : "Global"} / ${d.game.version || "Versi tidak diketahui"}${gameMismatch ? " — tidak didukung" : ""}`,
      tone: bootstrap.status === "error" ? "danger" : bootstrap.status !== "ready" || !d.platformSupported ? "neutral" : d.game.installed && !gameMismatch ? "good" : "warning" },
    { title: "Akses file", symbol: "shield", value: bootstrap.status !== "ready" ? checkLabel(bootstrap)
      : !d.platformSupported ? "Perlu Android" : access.ready ? "Terhubung" : access.label,
      tone: access.ready ? "good" : d.checks.access.status === "error" ? "danger" : d.checks.access.status === "ready" && d.platformSupported ? "warning" : "neutral" },
    { title: "File game", symbol: "box", value: !d.platformSupported && bootstrap.status === "ready" ? "Perlu Android" : !checked ? checkLabel(storage)
      : !d.resource.ready ? "Selesaikan unduhan resource" : fileMismatch ? `Versi ${d.resource.version} tidak cocok` : `Siap / ${d.resource.version}`,
      tone: checked ? d.resource.ready && !fileMismatch ? "good" : "warning" : storage.status === "error" ? "danger" : "neutral" },
  ];
  const primaryDisabled = primary?.action === "bootstrap" ? bootstrapBusy
    : busy || (primary?.action === "release" && release.status === "loading");
  return `<header class="page-heading"><h1>Terjemahan</h1><p>Wuthering Waves dalam Bahasa Indonesia</p></header>
    <section id="translation-board" class="translation-summary" tabindex="-1" aria-labelledby="translation-title">
      ${operation ? `<h2 id="translation-title" class="sr-only">Progres operasi</h2>${renderProgress(operation.label, operation.progress)}` : `
      <div class="translation-state"><span class="state-icon ${status.ready ? "good" : "neutral"}">${icon(status.ready ? "check" : "info")}</span><div><h2 id="translation-title" role="status">${esc(status.label)}</h2>
        ${status.detail ? `<p class="status-detail">${esc(status.detail)}</p>` : ""}
        ${checked && d.patch.installed ? `<p class="installed-version">${esc(d.patch.version)}</p>` : ""}</div></div>`}
      ${primary ? `<button type="button" class="btn btn-primary primary-action" data-action="${primary.action}" ${primaryDisabled ? "disabled" : ""}>${icon(primary.symbol)}${primary.label}</button>` : ""}
    </section>
    <div class="home-list">
      ${renderAccess(state)}
      <details id="readiness-details" class="list-disclosure" tabindex="-1">
        <summary id="readiness-title"><span class="summary-label">${icon("game")}Kesiapan game</span>${icon("chevron")}</summary>
        <div class="disclosure-body"><div class="readiness-list">${rows.map(row => `<div class="readiness-row ${row.tone}"><span class="readiness-icon">${icon(row.symbol)}</span><div><h3>${row.title}</h3><p>${esc(row.value)}</p></div><span class="readiness-result" aria-label="${row.tone === "good" ? "Siap" : row.tone === "neutral" ? "Belum diketahui" : "Perlu perhatian"}">${icon(row.tone === "good" ? "check" : row.tone === "neutral" ? "pending" : "alert")}</span></div>`).join("")}</div>
        ${d.platformSupported && bootstrap.status === "ready" ? `<button class="text-button" type="button" data-action="refresh" ${busy ? "disabled" : ""}>${icon("refresh")}Periksa ulang</button>` : ""}</div>
      </details>
      <details id="release-panel" class="list-disclosure" tabindex="-1">
        <summary id="release-title"><span class="summary-label">${icon("box")}Rilis terjemahan</span><span class="summary-value">${esc(d.release?.tag ?? checkLabel(release))}</span>${icon("chevron")}</summary>
        <div class="disclosure-body"><dl class="info-list">
          <div class="info-row"><dt>Terbaru</dt><dd>${esc(d.release?.tag ?? checkLabel(release))}</dd></div>
          <div class="info-row"><dt>Untuk game</dt><dd>${d.release ? esc(`${d.release.gameVersion.split(".").slice(0, 2).join(".")}.x`) : "Belum diketahui"}</dd></div>
          ${checked && d.patch.installed ? `<div class="info-row"><dt>Terpasang</dt><dd>${esc(d.patch.version)}</dd></div>` : ""}
        </dl>
        ${release.status === "error" ? `<p class="field-error">${esc(release.error ?? "Rilis gagal dimuat.")}</p>` : ""}
        <div class="actions"><button type="button" class="text-button" data-action="release" ${busy || release.status === "loading" ? "disabled" : ""}>${icon("refresh")}Periksa rilis</button>
        ${d.release?.htmlUrl ? d.mode === "native" ? `<button type="button" class="text-button" data-action="release-notes" ${busy || !d.platformSupported ? "disabled" : ""}>Catatan rilis${icon("external")}</button>` : `<a class="text-button" href="${esc(d.release.htmlUrl)}" target="_blank" rel="noopener noreferrer">Catatan rilis${icon("external")}</a>` : ""}</div></div>
      </details>
    </div>`;
}
