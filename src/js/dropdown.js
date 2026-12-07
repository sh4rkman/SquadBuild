import TomSelect from "tom-select/base";
import dropdownInput from "tom-select/plugins/dropdown_input/plugin.js";

TomSelect.define("dropdown_input", dropdownInput);

/**
 * Accept either a DOM <select> or a jQuery wrapper around one
 * @param {HTMLSelectElement|JQuery} select
 * @returns {HTMLSelectElement}
 */
function toElement(select) {
    return select.jquery ? select[0] : select;
}

/**
 * Turn a <select> into a Tom Select dropdown
 * The <select> classes are copied to the dropdown so it can be styled from the same class (eg: .dropbtn)
 * @param {HTMLSelectElement|JQuery} select
 * @param {Object} [options]
 * @param {boolean} [options.search=false] - show a search box at the top of the opened dropdown
 * @param {string} [options.placeholder=""] - text displayed while nothing is selected
 * @returns {TomSelect}
 */
export function createDropdown(select, { search = false, placeholder = "" } = {}) {
    const settings = {
        maxOptions: null,
        highlight: false,
        // Filter as soon as the user types, so [Enter] right after typing picks the first match
        refreshThrottle: 0,
        copyClassesToDropdown: true,
        placeholder: placeholder,
    };

    if (search) {
        settings.plugins = ["dropdown_input"];
        settings.controlInput = "<input type=\"search\" autocomplete=\"off\" autocorrect=\"off\" autocapitalize=\"none\" spellcheck=\"false\" size=\"1\" />";
    } else {
        // No typing in the control itself, it only opens the list
        settings.controlInput = null;
    }

    const tomSelect = new TomSelect(toElement(select), settings);
    setDropdownPlaceholder(select, placeholder);
    return tomSelect;
}

/**
 * Change the text displayed while nothing is selected
 * @param {HTMLSelectElement|JQuery} select
 * @param {string} text
 */
export function setDropdownPlaceholder(select, text) {
    const tomSelect = toElement(select).tomselect;
    tomSelect.settings.placeholder = text;
    tomSelect.control.dataset.placeholder = text;
}

/**
 * Select a value and fire a "change" event on the <select>, even if the value didn't change
 * @param {HTMLSelectElement|JQuery} select
 * @param {string|number} value - "" to clear the selection
 */
export function setDropdownValue(select, value) {
    const element = toElement(select);
    element.tomselect.setValue(String(value), true);
    element.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Reload options labels from the <select> after its <option> texts were translated
 * @param {HTMLSelectElement|JQuery} select
 */
export function refreshDropdown(select) {
    const element = toElement(select);
    const tomSelect = element.tomselect;
    // Not using tomSelect.sync(): Tom Select moves the selected <option> out of its <optgroup>,
    // re-reading the <select> would lose that option's group
    element.querySelectorAll("option").forEach((option) => {
        const data = tomSelect.options[option.value];
        if (!data) return;
        tomSelect.updateOption(option.value, { ...data, text: option.textContent });
    });
}
