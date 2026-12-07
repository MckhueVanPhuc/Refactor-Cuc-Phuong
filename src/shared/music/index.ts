// Public entry của nhạc nền (CHG-MUSIC-2026-12-07-01). Không import src/modules, src/app; M01/M02 chỉ dùng qua file này.
export { getMusicEnabled, holdMusicPause, setMusicEnabled, type MusicPauseReason } from './store';
export { setMusicActive, startBackgroundMusic } from './player';
export { MusicSwitch, useMusicEnabled } from './MusicSwitch';
