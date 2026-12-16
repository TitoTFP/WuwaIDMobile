# WuwaID Mobile — Solaris

## Arah

Antarmuka utilitas Android untuk pemain Wuthering Waves. Bahasa Indonesia,
navigasi yang familier, dan satu tindakan pemasangan sesuai kondisi perangkat.
Identitas baru dibangun dari resonansi Solaris: biru malam, garis orbit tipis,
dan emas sebagai penanda tindakan utama. Bukan antarmuka game atau gambar resmi.

## Token

| Peran | Terang | Gelap |
| --- | --- | --- |
| Kanvas | #f4f6fb | #101b30 |
| Permukaan | #ffffff | #18263e |
| Teks | #1c2c49 | #edf1fb |
| Teks sekunder | #58657b | #aabbd4 |
| Aksen | #2e4c84 | #b9cdff |
| Garis | #dce3ee | #334563 |

Hero dan pratinjau UID memakai biru #1b3054 dan teks #f4f5fd.
Tindakan hero memakai emas #f0d59a dengan teks #382b13.
Status dibedakan melalui ikon dan teks, tidak hanya warna.

Manrope variabel 200–800 disertakan lokal dengan lisensi SIL OFL di
`src/assets/`; tidak ada permintaan font eksternal. Ukuran isi 13–16 px,
judul halaman 25–32 px, judul hero 30–54 px. Angka status memakai tabular numerals.
Kontrol utama minimal 44 px; radius kontrol 10 px dan panel 16 px.

## Susunan

- **Beranda:** judul halaman, hero terjemahan, daftar kesiapan game/akses/file,
  pemilihan akses, metadata rilis, pintasan studio dan perawatan.
- **Studio UID:** pratinjau draf terpisah dari UID aktif, input dengan penghitung
  dan validasi, terapkan/pulihkan. Pratinjau bukan replika tampilan dalam game.
- **Perawatan:** status pemasangan, pemulihan/migrasi, diagnostik, penghapusan,
  detail teknis, pembaruan aplikasi. Skenario hanya di simulasi browser.
- Ponsel memakai navigasi bawah dengan safe-area; layar lebar memakai header
  horizontal dan konten dua kolom. Semua halaman tetap dapat digulir.
- Tema terang, gelap, dan sistem tersimpan dengan kunci preferensi yang sama.
  Tema dipasang sebelum CSS untuk mencegah kilatan warna yang salah.
  Ikon status/navigation bar Android mengikuti tema aplikasi yang sudah di-resolve,
  termasuk ketika pilihan aplikasi berbeda dari tema Android.
  Inset native Android melengkapi safe area CSS agar navigasi tiga tombol
  tidak menutupi tab aplikasi.
  Perubahan overlay navigasi ditangani tanpa membuat ulang Activity; inset keyboard
  menambah ruang gulir dan menjaga kolom UID yang aktif tetap terlihat otomatis.

## Perilaku

`main.ts` mengelola state dan aksi; `home.ts` dan `panels.ts` merender
tampilan. `model.ts`, IPC, dan backend mempertahankan kontrak sebelumnya.
Status belum diperiksa tidak dianggap belum terpasang. Akses dipilih eksplisit;
permintaan izin tidak berjalan otomatis. Pembaruan, operasi file, dan perubahan
provider saling mengunci. Pemulihan serta penghapusan offline tetap tersedia
sesuai syarat kepemilikan.

Fokus keyboard, live status, reduced motion, kontras dua tema, dan escaping teks
dinamis berlaku di semua tampilan. Tidak ada gambar atau font jarak jauh.
