---
name: WuwaID Mobile
description: Pendamping terjemahan Wuthering Waves dengan panorama laut siang dan malam.
colors:
  canvas: "#fbf6e9"
  surface: "#fffdf6"
  ink: "#123b46"
  muted: "#4d676a"
  accent: "#075a5e"
  accent-soft: "#e0eee5"
  on-accent: "#fff8e5"
  metal: "#a85524"
  danger: "#a02a26"
  dark-canvas: "#102338"
  dark-surface: "#19334b"
  dark-ink: "#fff4dc"
  dark-muted: "#bbcdd5"
  dark-accent: "#ffce82"
  dark-accent-soft: "#27445b"
  dark-on-accent: "#102338"
  dark-metal: "#ffc372"
  dark-danger: "#ff9e8d"
typography:
  heading:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "36px"
    fontWeight: 620
    lineHeight: 1.12
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "14.4px"
    fontWeight: 500
    lineHeight: 1.5
  action:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.5
rounded:
  control: "14px"
  action: "18px"
  destination: "20px"
  illustration: "22px"
spacing:
  small: "8px"
  gap: "12px"
  section: "20px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.action}"
    rounded: "{rounded.action}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
---

# WuwaID Mobile

## Beranda

Jinhsi menghadap teluk Jinzhou di tema terang. Di tema gelap, seekor kupu-kupu hinggap di tangan Shorekeeper. Langit di belakang logo bersambung dengan bilah status Android. Di bawah ombak, judul bahasa, status dan tombol utama membentuk satu kolom. Saat operasi berlangsung, progres menggantikan status dan tombol. Persentase hanya muncul dari peristiwa operasi berkas.

Akses, Game dan Rilis berjejer di bawah tombol. Satu detail terbuka selebar kolom; membuka detail lain menutup yang pertama. Pilihan metode dan permintaan izin tetap tindakan terpisah. Status, versi dan pesan kesalahan menggunakan teks, bukan warna saja.

## Navigasi dan halaman tujuan

Dua ilustrasi menggantikan tab bawah. Encore dan Wooly muncul kembali sebagai latar pratinjau Studio UID, Verina sebagai latar status Perawatan. Isi kedua halaman dimulai dengan tautan kembali ke Beranda dan diakhiri dengan pintasan ke halaman lainnya.

- **Studio UID:** pisahkan draf, nilai aktif dan nilai bawaan. Jaga posisi kursor, batas 32 unit UTF-16 dan visibilitas input saat keyboard muncul.
- **Perawatan:** letakkan periksa, perbaiki, migrasi atau pulihkan sesuai kondisi berkas. Penghapusan perlu konfirmasi. Diagnostik dan pembaruan aplikasi berada di bawah tindakan berkas.

## Ilustrasi dan huruf

Empat ilustrasi di `src/assets` digambar ulang sebagai SVG statis untuk aplikasi ini, tanpa gambar raster atau sumber eksternal. Acuan visual karakter Wuthering Waves (Kuro Games): [Jinhsi](https://wutheringwaves.wiki.gg/wiki/Jinhsi), [Shorekeeper](https://wutheringwaves.wiki.gg/wiki/Shorekeeper), [Encore](https://wutheringwaves.wiki.gg/wiki/Encore) dan [Verina](https://wutheringwaves.wiki.gg/wiki/Verina). Terang memakai langit hijau laut, kertas krem dan tinta tua. Gelap mengganti matahari dengan bulan dan memakai aksen emas di atas biru malam. Pilihan Sistem mengikuti perangkat.

Fraunces menandai judul, nama tujuan dan pratinjau. Plus Jakarta Sans dipakai untuk tindakan, status dan isi. Keduanya dibundel sebagai WOFF2 variabel; lisensi SIL OFL ikut dalam build melalui `public/licenses`.

## Ukuran dan gerak

Di ponsel, bentang laut berada di atas konten. Pada lebar mulai 900 px atau lanskap mulai 720 px, panorama tetap di kiri sementara kolom kerja di kanan bergulir. Kontrol mengikuti inset sistem dan keyboard. Animasi pembukaan dan progres mengikuti preferensi pengurangan gerak. Fokus keyboard memakai garis kontras yang tidak mengubah tata letak.
