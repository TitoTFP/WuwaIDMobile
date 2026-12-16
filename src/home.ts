import { ACCESS_LABELS, accessReadiness, checkLabel, compatibleGameVersion, readiness, type UiState } from "./model";
import { renderAccess } from "./panels";
import { escapeHtml as esc, icon, statusBadge, type StatusTone } from "./ui";

// Geometric resonance motif, authored for WuwaID; no remote artwork or requests.
export function resonance(className = ""): string {
  return `<svg class="resonance ${className}" viewBox="0 0 360 360" fill="none" aria-hidden="true"><circle cx="180" cy="180" r="142"/><circle cx="180" cy="180" r="111"/><path d="M180 14v52m0 228v52M14 180h52m228 0h52M62 62l35 35m166 166 35 35M62 298l35-35M263 97l35-35"/><path class="orbit-signal" d="M70 180h54l19-41 25 85 28-125 24 81h70"/><circle class="orbit-core" cx="180" cy="38" r="5"/></svg>`;
}

export function renderHome(state: UiState, bootstrapBusy = false): string {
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
      : !d.platformSupported ? "Perlu Android" : access.ready ? `${ACCESS_LABELS[d.access.method]} terhubung` : access.label,
      tone: access.ready ? "good" : d.checks.access.status === "error" ? "danger" : d.checks.access.status === "ready" && d.platformSupported ? "warning" : "neutral" },
    { title: "File game", symbol: "box", value: !d.platformSupported && bootstrap.status === "ready" ? "Perlu Android" : !checked ? checkLabel(storage)
      : !d.resource.ready ? "Selesaikan unduhan resource" : fileMismatch ? `Versi ${d.resource.version} tidak cocok` : `Siap / ${d.resource.version}`,
      tone: checked ? d.resource.ready && !fileMismatch ? "good" : "warning" : storage.status === "error" ? "danger" : "neutral" },
  ];
  const detail = status.detail && primary?.action !== "access-setup" ? status.detail : "";
  const primaryDisabled = primary?.action === "bootstrap" ? bootstrapBusy
    : busy || (primary?.action === "release" && release.status === "loading");
  return `<header class="page-heading home-heading"><div><h1>Perjalananmu, bahasamu.</h1><p>Teman menjelajah Solaris-3.</p></div><span class="heading-emblem" aria-hidden="true">${icon("game")}</span></header>
    <section id="translation-board" class="translation-hero" tabindex="-1" aria-labelledby="translation-title">
      ${resonance()}
      <div class="hero-copy"><p class="game-name">Wuthering Waves</p><h2 id="translation-title">Cerita yang sama.<br>Lebih terasa dekat.</h2><p class="hero-description">Terjemahan Bahasa Indonesia,<br>langsung di dalam game.</p>
        <div class="hero-action">${primary ? `<button type="button" class="btn btn-primary" data-action="${primary.action}" ${primaryDisabled ? "disabled" : ""}>${icon(primary.symbol)}${primary.label}</button>` : `<span role="status">${esc(status.label)}</span>`}
        ${d.patch.installed && status.ready && primary?.action === "launch_game" ? `<button class="hero-reinstall" type="button" data-action="install" ${busy ? "disabled" : ""}>Pasang ulang</button>` : ""}</div>
      </div>
      <div class="hero-foot"><span class="language-label">${icon("translate")} Bahasa Indonesia</span><span>${esc(checked && d.patch.installed ? d.patch.version : d.release?.tag ?? "Rilis WuwaID")}</span></div>
    </section>
    <div class="home-columns"><div class="home-primary">
      <section class="readiness-section" aria-labelledby="readiness-title"><div class="section-heading"><h2 id="readiness-title">Sebelum bermain</h2>${d.platformSupported && bootstrap.status === "ready" && primary?.action !== "refresh" ? `<button class="text-button" type="button" data-action="refresh" ${busy ? "disabled" : ""}>${icon("refresh")} Periksa ulang</button>` : ""}</div>
        <div class="readiness-list">${rows.map(row => `<div class="readiness-row ${row.tone}"><span class="readiness-icon">${icon(row.symbol)}</span><div><h3>${row.title}</h3><p>${esc(row.value)}</p></div><span class="readiness-result" aria-label="${row.tone === "good" ? "Siap" : row.tone === "neutral" ? "Belum diketahui" : "Perlu perhatian"}">${icon(row.tone === "good" ? "check" : row.tone === "neutral" ? "pending" : "alert")}</span></div>`).join("")}</div>
        <div class="installation-status" role="status">${statusBadge(status.label, status.ready ? "good" : "neutral")}${detail ? `<p>${esc(detail)}</p>` : ""}</div>
      </section>
      ${renderAccess(state)}
    </div><aside class="home-secondary">
      <section id="release-panel" class="release-panel" aria-labelledby="release-title"><div class="section-heading"><h2 id="release-title">Paket terjemahan</h2>${icon("box")}</div><dl class="package-facts"><div><dt>Rilis terbaru</dt><dd>${esc(d.release?.tag ?? checkLabel(release))}</dd></div><div><dt>Versi game</dt><dd>${d.release ? esc(`${d.release.gameVersion.split(".").slice(0, 2).join(".")}.x`) : "Belum diketahui"}</dd></div>${checked && d.patch.installed ? `<div><dt>Terpasang</dt><dd>${esc(d.patch.version)}</dd></div>` : ""}</dl>${release.status === "error" ? `<p class="field-error">${esc(release.error ?? "Rilis gagal dimuat.")}</p>` : ""}<button type="button" class="text-button" data-action="release" ${busy || release.status === "loading" ? "disabled" : ""}>${icon("refresh")} Periksa rilis</button></section>
      <div class="quick-links"><button type="button" data-section="customize">${icon("id")}<span><strong>Buat ciri khasmu</strong><span>Sesuaikan tampilan UID</span></span>${icon("arrow")}</button><button type="button" data-section="tools">${icon("tools")}<span><strong>Butuh perbaikan?</strong><span>Perawatan & diagnostik</span></span>${icon("arrow")}</button></div>
    </aside></div>`;
}
