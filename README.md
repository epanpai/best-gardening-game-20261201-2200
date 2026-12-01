[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/epanpai/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/epanpai/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Kebun Empat Musim

Game berkebun asli untuk [make.fun — Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

Kamu mewarisi sepetak kebun dan satu tahun penuh — 28 hari dalam empat
musim. Cangkul bedeng, tanam benih, siram tiap hari, dan panen sebelum
tanaman layu. **Tomat Senja** cepat panen, **Wortel Emas** jadi andalan,
**Labu Raksasa** bayarannya besar tapi lama, dan **Bunga Mentari**
bersinar di musim Panas. Setiap tanaman punya musim favorit yang menaikkan
harga jual 50%. Hujan menyiram semua bedeng gratis — tapi gulma dan hama
bisa datang kapan saja. Kumpulkan **500 koin** sebelum tahun berakhir.

- Kalender musim 28 hari di atas, inventaris benih + panen di kiri, tukang
  kebun memegang gayung mengikuti mouse di kebun.
- Air dan tanah terbawa antar hari: tanaman hanya tumbuh kalau tanahnya
  lembap; dua hari kering membuatnya layu, tiga hari membunuhnya.
- Game over menampilkan koin akhir, total panen, dan gelar (Pemula Berkebun
  sampai Legenda Kebun).
- Semua art digambar prosedural di canvas, semua suara disintesis WebAudio —
  tanpa file eksternal, tanpa network request.

## Main

```sh
node serve.ts   # lalu buka http://localhost:8080
```

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — konstanta, tanaman, musim, palet, tuning
- `game/src/random.js` — RNG seed (mulberry32) untuk scene deterministik
- `game/src/audio.js` — synth suara WebAudio
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — state, tanam/siram/panen, hari/musim, cuaca, gulma/hama, ekonomi
- `game/src/render.js` — semua gambar + HUD + layar judul/jeda/akhir tahun
- `game/src/shots.js` — scene deterministik untuk screenshot
- `game/src/main.js` — boot + loop 60 Hz + klik/tombol
- `main.ts` — program make.fun: menyalin `game/` + `screenshots/` ke `/output`
  dan menulis `dossier.json`
- `screenshots/` — 4 screenshot asli dari kode game (judul, hari 9, panen, akhir tahun)

Lisensi: MIT.
