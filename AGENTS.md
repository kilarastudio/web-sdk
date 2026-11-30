# Preview Storybook melalui Tailscale

Saat pekerjaan mengubah tampilan atau animasi yang dapat diperiksa di Storybook, siapkan preview agar pengguna dapat mengujinya dari perangkat lain melalui Tailscale. Buat atau perbarui story yang relevan jika diperlukan, lalu sertakan tautan langsung ke story dalam jawaban. Jika story memiliki tombol **Action**, jelaskan cara memakainya.

- Periksa alamat saat ini dengan `tailscale ip -4`; jangan mengandalkan alamat IP lama.
- Gunakan server Storybook yang sudah berjalan jika story yang tepat dapat diakses melalui alamat Tailscale. Jika server hanya mendengarkan `localhost`, jalankan server lain pada port yang tersedia tanpa menghentikan proses yang tidak terkait.
- Untuk Pratala, jalankan dari `apps/pratala`:

  ```sh
  PUBLIC_CHROMATIC=true pnpm exec storybook dev --host 0.0.0.0 -p 6108 --ci --no-open --disable-telemetry
  ```

  Jika port 6108 dipakai oleh layanan lain, pilih port kosong dan gunakan port itu dalam tautan. Server yang mendengarkan `0.0.0.0` juga dapat diakses melalui jaringan lokal, bukan hanya Tailscale.
- Pastikan server siap dan uji story melalui alamat Tailscale, termasuk **Action** jika ada. Berikan tautan berbentuk `http://<tailscale-ip>:<port>/?path=/story/<story-id>`, bukan tautan `localhost`.
- Biarkan server berjalan untuk preview, dan jelaskan bahwa preview tersedia selama proses Storybook dan koneksi Tailscale aktif. Jika Tailscale atau server tidak tersedia, sebutkan hambatannya dan hasil pemeriksaan yang berhasil.

# Sudut UI: tanpa border radius

UI Kilara memakai sudut siku. Jangan memakai `border-radius` (CSS), `roundRect`, atau radius lain pada panel, dock, tombol ikon, field, menu, modal, kartu, scrollbar, maupun persegi Pixi.

Pengecualian per game: **Keno Chain** (`apps/keno-chain`) memakai sudut membulat sejak 30 November 2026, atas permintaan pengguna ("buat menjadi smooth supaya cocok dengan tema laut"). Shell bersama mendapat radius lewat variabel `--ui-radius` yang bawaannya 0, sehingga game lain tetap siku.

Di luar itu, satu-satunya pengecualian adalah bentuk lingkaran utuh, yaitu `border-radius: 50%` pada tombol bulat (hanya spin/stop; buy bonus kotak), titik Kilau, dan kenop switch, serta potongan atau gambar lingkaran seperti notch dock dan `Circle`. Bentuk pil (`999px`) tidak termasuk pengecualian.

# Logo Kilara: dikunci

Logo "Tegas" sudah final (dikunci 10 November 2026). Jangan menggambar ulang, mengganti font, mengubah warna, atau menambah efek (kilap, glow, gradien) tanpa permintaan eksplisit dari pengguna.

- Bentuk logo ada di `packages/components-ui-html/src/components/kilaraLogo.ts`. File ini dibuat oleh `brand/logo/source/kilara_logo.py` di workspace stake-engine. Jangan mengedit `kilaraLogo.ts` dengan tangan; ubah generatornya, lalu jalankan ulang.
- `UiLogo` (HUD) dan `StudioIntro` (intro studio) memakai data yang sama.
- Animasi intro: huruf naik dari garis dasar, titik Kilau jatuh dan memantul, lalu STUDIO muncul. Tanpa kilap atau cahaya.

# Simbol reel: harus bisa dibedakan sekilas

Berlaku untuk setiap slot Kilara sejak 30 November 2026. Aturan lengkapnya ada di `docs/kilara/style-kilara.md` (bagian "Reel symbols"); baca juga `docs/kilara/game-workflow.md` sebelum membuat game baru.

- Sebelum simbol digambar atau di-generate, tulis tabel simbol di `apps/<game>/docs/style.md`: hue, kecerahan, dan siluet tiap simbol. Model gambar mengikuti tabel itu dan tidak memilih palet sendiri.
- Simbol tinggi berjauhan dalam hue dan kecerahan, dan tidak ada dua yang satu keluarga hue. Simbol rendah juga berbeda bentuk, bukan hanya warna. Simbol spesial (wild, scatter, multiplier) berbeda bentuk dan kecerahan dari semua simbol bayar.
- Background dan board lebih kalem daripada simbol. Detail tidak boleh menjadi penentu simbol mana itu.
- Sebelum art simbol ditunjukkan atau dikunci, cek seluruh set berdampingan di ukuran sel ponsel di atas background asli: grayscale, motion blur seperti saat spin, dan simulasi buta warna (deuteranopia, protanopia). Pasangan yang bisa tertukar digambar ulang lebih dulu.
