## [0.2.3](https://github.com/dewunis/nolan-player/compare/v0.2.2...v0.2.3) (2026-12-18)

### Bug Fixes

* **vod:** improve footer spacing ([4f939ce](https://github.com/dewunis/nolan-player/commit/4f939ced903fbe1c31a4e789357616b2e7985381))

## [0.2.2](https://github.com/dewunis/nolan-player/compare/v0.2.1...v0.2.2) (2026-12-17)

### Bug Fixes

* **player:** improve PiP controls and settings layout ([898c87b](https://github.com/dewunis/nolan-player/commit/898c87ba55061909929a59a84a92da616fa3c7f5))

### Features

* **i18n:** complete FR/EN localization across the player UI ([7a5948f](https://github.com/dewunis/nolan-player/commit/7a5948f291741e36dc854e230733c7d3fafc87cc))
* **script:** add MSIX installation script and test command ([041ef8d](https://github.com/dewunis/nolan-player/commit/041ef8d528763177439e03c9fd4dfd303d8a6042))

## [0.2.1](https://github.com/dewunis/nolan-player/compare/v0.2.0...v0.2.1) (2026-12-15)

### Bug Fixes

* **player:** improve picture-in-picture window ([e546d0c](https://github.com/dewunis/nolan-player/commit/e546d0c8cf0ce37d5897c9b8c1710fea88ce790c))

# [0.2.0](https://github.com/dewunis/nolan-player/compare/v0.1.0...v0.2.0) (2026-12-14)

### Bug Fixes

* **build:** resolve LiveTV filename casing mismatch ([fdd0ca2](https://github.com/dewunis/nolan-player/commit/fdd0ca2539887d09e929c01b8d03c59041f81545))

### Features

* **series:** add automatic next episode playback ([f8c20a7](https://github.com/dewunis/nolan-player/commit/f8c20a70499c392db08cefd22401ad4b6f3d1edd))

# 0.1.0 (2026-12-10)

### Bug Fixes

* **app:** show main window after frontend initialization a9c8f9a

### Features

* add media history resume playback and favorites e005eb4
* **home:** add theme toggle and application exit controls de96332
* **home:** implement home screen UI 141ed2c
* **iptv:** implement local catalog queries and pagination 27d8072
* **iptv:** implement local-first synchronization engine 330ee97
* **iptv:** implement real-time synchronization progress UI d2e7b00
* **iptv:** implement transactional catalog persistence with SQLite 99beb67
* **iptv:** implement typed catalog models and fetching service 027858b
* **iptv:** integrate Xtream API and dynamic home statistics c904ba3
* **iptv:** validate playlist credentials before persistence 07d3ae6
* **live-tv:** implement automatic channel playback and playback lifecycle 581cabc
* **live-tv:** implement channel browsing and category filtering dac497e
* **player:** add playback shortcuts and simplify channel details ee4a7a7
* **player:** embed native mpv video output into Windows surface 31421de
* **player:** embed native mpv video output into Windows surface 12b0696
* **player:** implement advanced playback controls f4a0f92
* **player:** implement audio and subtitle track selection c59da41
* **player:** implement centralized playback engine and session management 3dedae9
* **player:** implement dedicated playback worker thread 343177e
* **player:** implement native cursor detection and auto-hide playback controls fb3742a
* **player:** implement native fullscreen playback mode 6cb359a
* **player:** implement native libmpv bindings and context management 412b52f
* **player:** implement native MPV display interactions 61546ca
* **player:** implement native mpv event handling 0c3a974
* **player:** implement native mpv property observation a9712c3
* **player:** implement native picture-in-picture playback d1d556c
* **player:** implement native Windows video surface b51b19d
* **player:** implement playback state machine b30eba3
* **player:** implement secure IPTV stream resolution 035e89b
* **player:** implement transparent native playback overlay 2f66efe
* **playlists:** implement playlist management and secure credential storage d75b584
* **playlists:** migrate playlist persistence to SQLite 316ed56

### Performance Improvements

* **live-tv:** implement infinite scrolling and list virtualization 8d4bd96
