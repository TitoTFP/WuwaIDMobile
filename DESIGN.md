---
name: WuwaID Mobile
description: Utilitas terjemahan Indonesia yang ringkas dan berfokus pada tindakan.
colors:
  canvas: "#ffffff"
  surface-soft: "#f4f5f7"
  ink: "#202124"
  muted: "#64676d"
  line: "#e6e7eb"
  accent: "#365fc5"
  accent-soft: "#edf1fc"
  good: "#27704d"
  warning: "#825b17"
  danger: "#b0323f"
  dark-canvas: "#18191b"
  dark-surface-soft: "#24262a"
  dark-ink: "#f2f2f3"
  dark-muted: "#b3b5bb"
  dark-line: "#36383e"
  dark-accent: "#a9bfff"
  dark-accent-soft: "#29334e"
  dark-on-accent: "#172449"
typography:
  heading:
    fontFamily: "Manrope, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  section:
    fontFamily: "Manrope, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.45
  supporting:
    fontFamily: "Manrope, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.55
  metadata:
    fontFamily: "Manrope, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.6
  brand:
    fontFamily: "Manrope, sans-serif"
    fontSize: "21px"
    fontWeight: 750
    letterSpacing: "-0.03em"
  compact-brand:
    fontFamily: "Manrope, sans-serif"
    fontSize: "19px"
    fontWeight: 750
    letterSpacing: "-0.03em"
  status:
    fontFamily: "Manrope, sans-serif"
    fontSize: "22px"
    fontWeight: 650
    lineHeight: 1.4
  mobile-status:
    fontFamily: "Manrope, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.4
rounded:
  control: "8px"
  inset: "12px"
  dialog: "16px"
spacing:
  tight: "8px"
  control: "12px"
  inset: "16px"
  mobile-edge: "20px"
  group: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "48px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px"
---

# Design System: WuwaID Mobile

## Overview

Utilitas Android, bukan dashboard promosi atau replika antarmuka game.
Arah yang disetujui: daftar Material Files, fokus tugas LocalSend, hierarki
Linear Mobile, serta detail rilis terpisah seperti Obtainium. Solaris ditolak.
Konten rata kiri, teks langsung, permukaan datar, tanpa orbit atau kartu bertumpuk.

## Colors

Biru hanya menandai tindakan, fokus, dan pilihan aktif. Putih/grafit menjaga
daftar tenang. Tema terang, gelap, dan sistem memakai semantik yang sama.
Token CSS di `src/styles.css` adalah nilai runtime; frontmatter mencatat palet inti.
Status memakai ikon dan teks selain hijau/kuning/merah, bukan warna saja.

## Typography

Manrope variabel 200–800 disertakan lokal dengan SIL OFL; tidak ada font eksternal.
Isi 14 px, pendukung 12–13 px, metadata 11–12 px. Judul halaman 24 px desktop /
22 px ponsel; status utama 22 / 20 px. Input 16 px, pratinjau UID 24 px.
Label sentence case, bobot 600–650. Versi/persentase memakai angka tabular.

## Layout

Satu kolom: workspace maksimum 744 px termasuk padding horizontal 28 px
(konten 688 px). Pada lebar ≤640 px, padding 20 px, navigasi bawah berlabel,
dan tombol utama selebar konten. Pada ≤350 px, padding 16 px. Header horizontal
di layar lebih lebar. Baris disclosure minimal 64 px; target kontrol minimal 48 px.

Beranda memuat satu status dan satu tindakan sesuai hambatan pertama; progres
operasi menggantikan status. Akses, kesiapan, dan rilis menjadi tiga disclosure.
UID dan Perawatan tetap halaman tersendiri. Rincian jarang dipakai tidak
bersaing dengan aksi utama. Disclosure yang terbuka tetap terbuka saat refresh.

Inset native Android melengkapi safe area CSS. Navigasi tiga tombol tidak
menutupi tab, termasuk setelah perubahan mode live. Inset IME menambah ruang
gulir; kolom UID aktif terlihat otomatis tanpa gulir manual.

## Elevation & Depth

Tidak memakai shadow atau gradien. Garis 1 px memisahkan daftar. Permukaan
abu lembut menandai pratinjau, bukan setiap bagian. Dialog memakai backdrop
hitam 50%; toast memakai tinta/kanvas terbalik. Fokus memiliki outline 2 px.

## Shapes

Radius kontrol 8 px; pratinjau/error 12 px; dialog 16 px. Tidak ada ornamen
resonansi, bidang miring, atau hero berwarna. Ikon SVG garis konsisten 16–21 px.

## Components

- **Tombol:** minimal 48 px; biru solid untuk utama, outline untuk sekunder,
  teks biru untuk tambahan, outline merah untuk hapus. Hover merespons pointer;
  fokus terlihat dan disabled tetap dapat dibedakan.
- **Disclosure:** label, nilai ringkas opsional, chevron. Summary dapat dioperasikan
  dengan keyboard; aksi yang memerlukan akses membuka bagian yang tepat.
  Catatan rilis Android dibuka di browser sistem, bukan menggantikan WebView aplikasi.
- **Progres:** satu label, persentase aktual, track 4 px. Menunggu izin tidak
  menampilkan persentase palsu. Reduced motion menonaktifkan transisi.
- **UID:** input, penghitung, validasi, pratinjau, nilai aktif/bawaan,
  terapkan/pulihkan. Draf tidak mengubah UID aktif; hanya teks tampilan yang diubah.
- **Perawatan:** daftar perbaikan/migrasi/pemulihan, pasang ulang, diagnostik,
  hapus dengan konfirmasi, detail teknis. Skenario hanya tersedia di browser.
- **Pembaruan app:** satu baris pemberitahuan di Beranda; rincian dan kontrol
  di Perawatan. Progres serta kegagalan tetap ditampilkan saat relevan.

## Do's and Don'ts

- Do gunakan kata kerja langsung; tampilkan alasan kegagalan dan langkah berikutnya.
- Do pertahankan pilihan provider eksplisit, redaksi UID, konfirmasi hapus,
  pemeriksaan kepemilikan, serta kunci operasi; desain tidak mengubah kontraknya.
- Do bedakan belum diperiksa dari belum terpasang, dan draf dari data aktif.
- Don't tumpuk kartu, mengulang status, atau menambah tagline dekoratif.
- Don't menyembunyikan syarat izin, penyebab error, atau konsekuensi penghapusan.
