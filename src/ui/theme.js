export const FONT = 'monospace';

export const COLORS = {
  skyTop: 0x3f8fd1,
  skyMid: 0x62b6e8,
  skyLow: 0x8ed3ff,
  skyGlow: 0xbde9ff,
  sun: 0xffd85e,
  sunCore: 0xfff0a8,
  cloud: 0xffffff,
  cloudShade: 0xd8ecff,
  mountainFar: 0x6f9fd0,
  mountainNear: 0x4d7fb8,
  snow: 0xe6f4ff,
  hillFar: 0x4a9ed2,
  hillMid: 0x3e8dc0,
  hillNear: 0x2f7aa8,
  grass: 0x6cc24a,
  grassDark: 0x4f9c37,
  dirt: 0x8b5a2b,
  dirtDark: 0x6b4220,
  flower: 0xff7f9e,
  panel: 0x111a33,
  panelDeep: 0x0a1024,
  border: 0x4a6da8,
  borderLight: 0x6f93cc,
  text: '#ffffff',
  softText: '#b9d9f5',
  accent: 0xef476f,
  teal: 0x2ec4b6,
  purple: 0x8b5cf6,
  blue: 0x5b8def,
  gold: 0xffe066,
  dark: 0x0a1024,
};

export function textStyle(size, color = COLORS.text, extra = {}) {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    ...extra,
  };
}
