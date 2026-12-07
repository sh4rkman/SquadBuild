import i18next from "i18next";
import enCommon from "./locales/en.json";
import frCommon from "./locales/fr.json";
import ruCommon from "./locales/ru.json";
import zhCommon from "./locales/zh.json";
import { createDropdown, refreshDropdown, setDropdownPlaceholder, setDropdownValue } from "../dropdown.js";

// Flag icon (public/img/lang/<code>.svg) per language code: emoji flags render as plain
// two-letter text on Windows, so real images are used instead. "uk" is Ukrainian, not the UK.
const LANG_FLAGS = {
    en: "gb",
    de: "de",
    fr: "fr",
    ru: "ru",
    uk: "ua",
    zh: "cn",
};

// Native language names shown in the opened language list
const LANG_NAMES = {
    en: "English",
    de: "Deutsch",
    fr: "Français",
    ru: "Русский",
    uk: "Українська",
    zh: "中文",
};

/**
 * Language row: flag + label
 * @param {string} code - language code
 * @param {string} label - already escaped text
 * @returns {string} HTML
 */
function langOptionHTML(code, label) {
    const flag = LANG_FLAGS[code];
    const img = flag ? `<img class="langFlag" src="/img/lang/${flag}.svg" alt="" />` : "";
    return `<div class="langOption">${img}<span>${label}</span></div>`;
}

/**
 * Update every label with the correct localization text
 */
export function loadLanguage(LANGUAGES) {
    const LANG_SELECTOR = document.querySelector("select.dropbtn4");

    LANGUAGES.forEach(function(lng) { 
        LANG_SELECTOR.insertAdjacentHTML("beforeend", `<option value=${lng[0]}>${lng[1]}</option>`); 
    });

    createDropdown(LANG_SELECTOR, {
        render: {
            // Selected language in the closed selector: flag + short code (EN, FR, ...)
            item: (data, escape) => langOptionHTML(data.value, escape(data.text)),
            // Opened list: flag + native name (English, Français, ...)
            option: (data, escape) => langOptionHTML(data.value, escape(LANG_NAMES[data.value] || data.text)),
        },
    });

    LANG_SELECTOR.addEventListener("change", function() {
        i18next.changeLanguage(this.value, updateContent);
        localStorage.setItem("settings-language", this.value);
        document.documentElement.setAttribute("lang", this.value);
    });


    i18next.init({
        fallbackLng: "en",
        ns: [
            "common",
        ],
        resources: {
            en: {
                common: enCommon,
            },
            fr: {
                common: frCommon,
            },
            ru: {
                common: ruCommon,
            },
            zh: {
                common: zhCommon,
            },
        },
        interpolation: {
            escapeValue: false,
        },
        defaultNS: "common",
        debug: false,
    }, function(err) {
        if (err) return console.error(err);
        getLanguage(LANGUAGES);
    });

}

/**
 * Find what language to use
 * Priority Order : LocalStorage > navigator.language > English
 */
function getLanguage(LANGUAGES){
    const browserLanguage = navigator.language.split("-")[0].toLowerCase();
    const supportedLanguagesCodes = LANGUAGES.map(pair => pair[0]);
    let language = localStorage.getItem("settings-language");

    // If nothing in localstorage, try to find what language navigator is using
    if (language === null || language === ""){
        if (supportedLanguagesCodes.includes(browserLanguage)) {
            language = browserLanguage;
        } else {
            // language not supported, set default to english
            language = "en";
        }
        localStorage.setItem("settings-language", language);
    }

    setDropdownValue(document.querySelector("select.dropbtn4"), language);
    updateContent();
}

/**
 * Update every label with the correct localization text
 */
function updateContent() {

    document.querySelectorAll("[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-content], [data-i18n-label], [data-i18n-aria-label], [data-i18n-alt]").forEach(element => {
        if (element.hasAttribute("data-i18n")) {
            const rawKey = element.getAttribute("data-i18n");
            const [namespace, ...rest] = rawKey.split(":");
            const key = rest.join(":"); // in case ":" appears in the key
            element.textContent = i18next.t(key, { ns: namespace });
        }
        Array.from(element.attributes).forEach(attribute => {
            if (attribute.name.startsWith("data-i18n-")) {
                const rawKey = attribute.value;
                const attributeName = attribute.name.substring("data-i18n-".length);
                const [namespace, ...rest] = rawKey.split(":");
                const key = rest.join(":");
                const translatedValue = i18next.t(key, { ns: namespace });
                element.setAttribute(attributeName, translatedValue);
            }
        });
    });
  
    // Dropdowns keep their own copy of the option labels, reload them from the translated <option>
    refreshDropdown(document.querySelector("select.dropbtn"));
    refreshDropdown(document.querySelector("select.dropbtn2"));
    setDropdownPlaceholder(document.querySelector("select.dropbtn2"), i18next.t("menu.gamemodePlaceholder", { ns: "common" }));

}
