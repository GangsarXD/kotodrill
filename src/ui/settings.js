import { createDefaultState, toggleVacationMode } from "../core/storage.js";
import { ICONS, showToast } from "./utils.js";

export function renderSettings(container, ctx) {
  const { state, actions } = ctx;
  const s = state.settings;

  container.innerHTML = `
    <section class="settings-view">
      <div class="page-head">
        <div>
          <span class="mono-tag">PREFERENSI BELAJAR</span>
          <h1>Pengaturan</h1>
          <p class="muted">Atur ritme harian SRS, tema kertas, dan tipografi Kanji.</p>
        </div>
      </div>

      <div class="settings-grid">

        <div class="paper-panel settings-card">
          <h2>Tampilan &amp; Ritme Belajar</h2>

          <div class="setting-row">
            <div>
              <strong>Tema Kertas</strong>
              <p class="muted">Washi terang untuk siang, Sumi gelap untuk malam.</p>
            </div>
            <select id="set-theme" class="select-input">
              <option value="light" ${s.theme === "light" ? "selected" : ""}>Washi (Terang)</option>
              <option value="dark" ${s.theme === "dark" ? "selected" : ""}>Sumi (Gelap)</option>
            </select>
          </div>

          <div class="setting-row">
            <div>
              <strong>Gaya Huruf Jepang</strong>
              <p class="muted">Pilih tipografi Kanji pada flashcard dan kamus.</p>
            </div>
            <select id="set-font" class="select-input">
              <option value="sans" ${s.fontStyle === "sans" ? "selected" : ""}>Noto Sans JP (Gotik)</option>
              <option value="serif" ${s.fontStyle === "serif" ? "selected" : ""}>Shippori Mincho (Cetak)</option>
            </select>
          </div>

          <div class="setting-row">
            <div>
              <strong>Batas Kartu Baru Harian</strong>
              <p class="muted">Bawaan 10 kata per hari agar beban ulasan tetap stabil.</p>
            </div>
            <select id="set-daily-new" class="select-input">
              ${[5, 10, 15, 20, 30]
                .map(
                  (n) =>
                    `<option value="${n}" ${s.dailyNewLimit === n ? "selected" : ""}>${n} kata / hari</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="setting-row">
            <div>
              <strong>Batas Kartu per Sesi</strong>
              <p class="muted">Pecah antrean besar menjadi sesi singkat 5–10 menit.</p>
            </div>
            <select id="set-batch" class="select-input">
              <option value="10" ${s.batchLimit === 10 ? "selected" : ""}>10 kartu / sesi</option>
              <option value="20" ${s.batchLimit === 20 ? "selected" : ""}>20 kartu / sesi</option>
              <option value="30" ${s.batchLimit === 30 ? "selected" : ""}>30 kartu / sesi</option>
              <option value="0" ${s.batchLimit === 0 ? "selected" : ""}>Tanpa batas</option>
            </select>
          </div>

          <div class="setting-row">
            <div>
              <strong>Tampilkan Bentuk Kamus</strong>
              <p class="muted">Sertakan bentuk kamus kata kerja (misal <span class="jp-text">撮る</span>) di belakang kartu.</p>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-dict-form" ${s.showDictForm ? "checked" : ""} />
              <span class="switch-track"></span>
            </label>
          </div>

          <div class="setting-row">
            <div>
              <strong>Konteks di Depan Kartu</strong>
              <p class="muted">Tampilkan petunjuk konteks seperti <span class="jp-text">[写真を~]</span> sebelum dibalik.</p>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-context-front" ${s.showContextFront ? "checked" : ""} />
              <span class="switch-track"></span>
            </label>
          </div>
        </div>

        <div class="settings-col">
          <div class="paper-panel settings-card">
            <h2>Mode Liburan (Jeda SRS)</h2>
            <p class="muted">
              Jeda jadwal review saat sedang sibuk. Ketika dimatikan kembali, seluruh tanggal jatuh tempo digeser otomatis agar kartu tidak menumpuk.
            </p>
            <div class="vacation-control">
              <button id="toggle-vacation-btn" class="btn ${s.vacationMode ? "btn-vermilion" : "btn-outline"}">
                ${ICONS.pause}
                ${s.vacationMode ? "Matikan Mode Liburan & Lanjutkan SRS" : "Aktifkan Mode Liburan"}
              </button>
            </div>
          </div>

          <div class="paper-panel settings-card danger-card">
            <h2>Reset Progres</h2>
            <p class="muted">Hapus seluruh progres SRS, catatan 30 hari, dan streak di browser ini.</p>
            <button id="reset-progress-btn" class="btn btn-danger">Reset Semua Progres</button>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector("#set-theme").addEventListener("change", (e) => {
    state.settings.theme = e.target.value;
    actions.applyAppearance();
    actions.persistState();
  });

  container.querySelector("#set-font").addEventListener("change", (e) => {
    state.settings.fontStyle = e.target.value;
    actions.applyAppearance();
    actions.persistState();
  });

  container.querySelector("#set-daily-new").addEventListener("change", (e) => {
    state.settings.dailyNewLimit = Number(e.target.value);
    actions.persistState();
    showToast("Batas kartu baru harian diperbarui.", "success");
  });

  container.querySelector("#set-batch").addEventListener("change", (e) => {
    state.settings.batchLimit = Number(e.target.value);
    actions.persistState();
    showToast("Batas kartu per sesi diperbarui.", "success");
  });

  container.querySelector("#set-dict-form").addEventListener("change", (e) => {
    state.settings.showDictForm = e.target.checked;
    actions.persistState();
  });

  container.querySelector("#set-context-front").addEventListener("change", (e) => {
    state.settings.showContextFront = e.target.checked;
    actions.persistState();
  });

  container.querySelector("#toggle-vacation-btn").addEventListener("click", () => {
    const next = !state.settings.vacationMode;
    toggleVacationMode(state, next);
    actions.refreshHeader();
    showToast(
      next
        ? "Mode Liburan aktif. Jadwal SRS dijeda."
        : "Mode Liburan dimatikan. Jadwal SRS telah disesuaikan.",
      "success"
    );
    renderSettings(container, ctx);
  });

  container.querySelector("#reset-progress-btn").addEventListener("click", async () => {
    const confirmed = window.confirm(
      "Hapus seluruh progres belajar, streak, dan riwayat review? Tindakan ini tidak dapat dibatalkan."
    );
    if (!confirmed) return;
    const fresh = createDefaultState();
    fresh.settings = { ...state.settings, vacationMode: false, vacationStartedAt: null };
    fresh.customDeck = state.customDeck;
    await actions.replaceState(fresh);
    showToast("Seluruh progres belajar telah direset.", "info");
    renderSettings(container, ctx);
  });
}
