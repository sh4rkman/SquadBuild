import { marked, Renderer } from "marked";
import i18next from "i18next";
import tutorialEn from "html-loader!../components/tutorial/en.html";
import tutorialFr from "html-loader!../components/tutorial/fr.html";
import tutorialRu from "html-loader!../components/tutorial/ru.html";
import tutorialZh from "html-loader!../components/tutorial/zh.html";

// Tutorial tab content per language, English when a language has none
const TUTORIALS = { en: tutorialEn, fr: tutorialFr, ru: tutorialRu, zh: tutorialZh };

// Changelog links open in a new tab
const changelogRenderer = new Renderer();
changelogRenderer.link = ({ href, title, text }) => {
    const titleAttr = title ? ` title="${title}"` : "";
    return `<a href="${href}"${titleAttr} target="_blank" rel="noopener noreferrer">${text}</a>`;
};

/**
 * Wire the settings dialog: tabs, range sliders look, changelog and about panels
 * Call after the settings values were loaded into the inputs (SquadSettings.init)
 * @param {string} version - app version shown in the About tab
 */
export function initSettingsDialog(version) {
    const dialog = document.getElementById("helpDialog");

    // Tabs
    dialog.addEventListener("click", (event) => {
        const tab = event.target.closest(".settings-tab");
        if (!tab) return;
        showSettingsTab(tab.value);
    });

    // Range sliders: fill the track up to the thumb, and show a min / default / max scale
    dialog.querySelectorAll(".settings-range input[type=range]").forEach((input) => {
        buildRangeScale(input);
        updateRangeFill(input);
    });
    dialog.addEventListener("input", (event) => {
        if (event.target.matches(".settings-range input[type=range]")) updateRangeFill(event.target);
    });

    // Changelog: render CHANGELOG.md the first time the tab is opened
    const changelog = dialog.querySelector(".settings-changelog");
    dialog.querySelector(".settings-tab[value=changelog]").addEventListener("click", async () => {
        if (changelog.dataset.loaded) return;
        changelog.dataset.loaded = "true";
        const { default: changelogMd } = await import("../../CHANGELOG.md");
        changelog.innerHTML = marked.parse(changelogMd, { renderer: changelogRenderer });
        groupReleases(changelog);
    });

    // Tutorial: follow the selected language
    renderTutorial(i18next.resolvedLanguage);
    i18next.on("languageChanged", renderTutorial);

    // About
    document.getElementById("appVersion").textContent = `v${version}`;
}

/**
 * Fill the tutorial tab in the given language
 * @param {string} lang - i18next language code
 */
function renderTutorial(lang) {
    const code = TUTORIALS[lang] ? lang : "en";
    const tutorial = document.querySelector("#helpDialog .settings-tutorial");
    if (tutorial.lang === code) return;
    tutorial.lang = code;
    tutorial.innerHTML = TUTORIALS[code];
}

/**
 * Show a tab of the settings dialog
 * @param {string} name - value of a .settings-tab ("general", "changelog", "about")
 */
export function showSettingsTab(name) {
    const dialog = document.getElementById("helpDialog");
    dialog.querySelectorAll(".settings-tab").forEach((tab) => tab.classList.toggle("active", tab.value === name));
    dialog.querySelectorAll(".settings-panel").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === name));
}

/**
 * Map a slider value onto its displayed percentage (data-display-min / data-display-max)
 * @param {HTMLInputElement} input
 * @param {number} value
 * @returns {string}
 */
function formatRange(input, value) {
    const min = Number(input.min);
    const max = Number(input.max);
    const displayMin = Number(input.dataset.displayMin ?? min * 100);
    const displayMax = Number(input.dataset.displayMax ?? max * 100);
    const ratio = (value - min) / (max - min);
    return `${Math.round(displayMin + ratio * (displayMax - displayMin))}%`;
}

function makeSpan(className, text) {
    const span = document.createElement("span");
    span.className = className;
    span.setAttribute("aria-hidden", "true");
    span.textContent = text;
    return span;
}

/**
 * Add a tick at the default value and a min / default / max scale under a slider
 * @param {HTMLInputElement} input
 */
function buildRangeScale(input) {
    const min = Number(input.min);
    const max = Number(input.max);
    const def = Number(input.dataset.default ?? input.value);
    const pos = (def - min) / (max - min);
    const track = input.closest(".settings-range-track");
    track.style.setProperty("--pos", pos);
    track.appendChild(makeSpan("settings-range-tick", ""));

    const scale = document.createElement("div");
    scale.className = "settings-range-scale";
    scale.setAttribute("aria-hidden", "true");
    scale.appendChild(makeSpan("settings-range-min", formatRange(input, min)));
    // Skip the default label when it sits on min or max, it would overlap
    if (pos > 0 && pos < 1) scale.appendChild(makeSpan("settings-range-default", formatRange(input, def)));
    scale.appendChild(makeSpan("settings-range-max", formatRange(input, max)));
    track.appendChild(scale);
}

/**
 * Color the track up to the thumb
 * @param {HTMLInputElement} input
 */
function updateRangeFill(input) {
    const percent = (input.value - input.min) / (input.max - input.min) * 100;
    input.style.setProperty("--fill", `${percent}%`);
}

/**
 * Group each release (its h1 + everything until the next h1) into a card
 * @param {HTMLElement} changelog
 */
function groupReleases(changelog) {
    Array.from(changelog.children).filter((el) => el.tagName === "H1").forEach((heading) => {
        const release = document.createElement("article");
        release.className = "settings-release";
        heading.before(release);
        const toMove = [heading];
        let sibling = heading.nextElementSibling;
        while (sibling && sibling.tagName !== "H1") {
            toMove.push(sibling);
            sibling = sibling.nextElementSibling;
        }
        toMove.forEach((el) => release.appendChild(el));
    });
}
