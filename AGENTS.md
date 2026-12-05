# Konteks workspace

Repo ini bagian dari workspace `stake-engine` (folder induk). Instruksi umum studio, catatan bersama, dan skill workspace ada di sana:

- `../AGENTS.md`: susunan repo, aturan kerja, cara membaca dan menulis catatan, istilah khusus Claude.
- `../.agents/memory/MEMORY.md`: indeks catatan bersama. Baca di awal sesi, lalu buka catatan yang relevan.
- `../.agents/skills/`: skill workspace (math, review, tile, animasi).

Jika sesi dibuka langsung di `web-sdk`, baca `../AGENTS.md` lebih dulu. Skill khusus repo ini ada di `.agents/skills/` (`stake-engine-frontend`). `.claude/skills/` hanya berisi link ke sana; edit di `.agents/skills/`.

Commit langsung ke `main`, tanpa branch fitur atau pull request, dan hanya bila pengguna meminta.

# Preview: Kilara Studio melalui Tailscale

Kilara Studio (`apps/studio`) menggantikan Storybook sebagai tempat melihat simbol, animasi, scene, referensi, dan status pipeline tiap game. Tunjukkan pekerjaan tampilan dan animasi di sana, bukan di halaman preview sekali pakai. Saat game baru masuk tahap art atau animasi, tambahkan game itu ke studio (`apps/studio/games/<id>.js` dan `src/dev/StudioStage.svelte` di app game).

- Jalankan dari root workspace dengan `./dev-studio.sh` (port 3090). Studio menyalakan server stage tiap game sendiri saat Scene atau galeri live dibuka.
- Periksa alamat saat ini dengan `tailscale ip -4`; jangan mengandalkan alamat IP lama. Berikan tautan `http://<tailscale-ip>:3090`, bukan `localhost`. HTTP biasa cukup.
- Untuk mencoba game utuh di ponsel, pakai `./dev-<game>.sh` di root workspace (game server lokal dan dev server dalam satu alamat HTTPS).
- Pastikan server siap sebelum memberi tautan. Biarkan server berjalan, dan jelaskan bahwa preview tersedia selama proses dan koneksi Tailscale aktif. Jika Tailscale atau server tidak tersedia, sebutkan hambatannya dan hasil pemeriksaan yang berhasil.

# Sudut UI

Sejak 2 Desember 2026, HUD slot bersama memakai sudut **2px** di layar, untuk semua slot termasuk Pratala. Pengguna sempat mencoba 4px lalu kembali ke 2px.

- `--ui-corner: 2px` di `UiRoot` (piksel layar; `UiStage` membaginya dengan skala stage menjadi `--ui-radius`).
- `--ui-radius` dan `--ui-radius-large: 2px` di `packages/components-ui-html/src/components/tokens.css` untuk sheet dan modal.
- Komponen memakai `border-radius: var(--ui-radius, 0)`. Jangan menulis radius tetap sendiri, `roundRect`, atau bentuk pil (`999px`).

Pengecualian per game: **Keno Chain** (`apps/keno-chain`) memakai sudut membulat sejak 30 November 2026 ("buat menjadi smooth supaya cocok dengan tema laut"). Untuk game baru, tanyakan ke pengguna apakah sudutnya 2px atau membulat; jangan berasumsi.

Bentuk lingkaran utuh tetap boleh: `border-radius: 50%` pada tombol bulat (hanya spin/stop; buy bonus kotak), titik Kilau, kenop switch, notch dock, dan `Circle` di Pixi.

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
