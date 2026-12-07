/**
 * True on touch-first devices (phones, tablets)
 * Replaces Leaflet 1.x `Browser.mobile`, removed in Leaflet 2
 */
export const isMobile = matchMedia("(pointer: coarse)").matches;
