/**
 * Small opacity animation helpers (replacement for jQuery fadeTo/fadeOut)
 */

/**
 * Animate an element's opacity from its current value to `opacity`
 * @param {HTMLElement} element
 * @param {number} duration - in ms
 * @param {number} opacity - target opacity
 * @returns {Promise<void>} resolved once the animation is over
 */
export function fadeTo(element, duration, opacity) {
    const from = getComputedStyle(element).opacity;
    const animation = element.animate([{ opacity: from }, { opacity }], { duration, easing: "ease-in-out" });
    return animation.finished.then(() => { element.style.opacity = opacity; });
}

/**
 * Fade an element out then hide it (display: none)
 * @param {HTMLElement} element
 * @param {number} duration - in ms
 * @returns {Promise<void>} resolved once the element is hidden
 */
export function fadeOut(element, duration) {
    return fadeTo(element, duration, 0).then(() => { element.style.display = "none"; });
}
