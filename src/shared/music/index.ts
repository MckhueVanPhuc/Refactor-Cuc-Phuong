// Public entry của âm thanh (CHG-MUSIC-2026-12-07-01, CHG-AUDIO-2026-12-07-02). Không import src/modules, src/app;
// M01/M02 chỉ dùng qua file này.
export { getMusicEnabled, holdMusicPause, setMusicEnabled, type MusicPauseReason } from './store';
export { setMusicActive, startBackgroundMusic } from './player';
export { playSound, playVisitChime, startSoundEffects, type SoundEffect } from './sfx';
export { MusicSwitch, useMusicEnabled } from './MusicSwitch';
