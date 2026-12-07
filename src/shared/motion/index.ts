// Public entry của chuyển động dùng chung (specs/006 contracts/motion-ui-contract.md §2). Không import src/modules, src/app.
export { getMotion, setMotion, subscribeMotion, useMotion } from './store';
export { MotionSwitch } from './MotionSwitch';
export { resetRevealForTest, useReveal } from './reveal';
export { LEAF_CONFETTI_MAX, LeafConfetti } from './LeafConfetti';
export { readMotionLevel, useMotionAttributes, useMotionLevel, type MotionLevel } from './level';
// Lớp CSS hiệu ứng nút T3: `float`, `shine` (design-system §4.3.1a; CHG-AUDIO-2026-12-07-02)
export { default as buttonFx } from './ButtonFx.module.css';
