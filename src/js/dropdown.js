import TomSelect from "tom-select/base";
import dropdownInput from "tom-select/plugins/dropdown_input/plugin.js";

TomSelect.define("dropdown_input", dropdownInput);

/**
 * Turn a <select> into a Tom Select dropdown
 * The <select> classes are copied to the dropdown so it can be styled from the same class (eg: .dropbtn)
 * @param {HTMLSelectElement} select
 * @param {Object} [options]
 * @param {boolean} [options.search=false] - show a search box at the top of the opened dropdown
 * @param {string} [options.placeholder=""] - text displayed while nothing is selected
 * @param {Object} [options.render] - Tom Select render functions (eg: { item, option }) overriding the default ones
 * @returns {TomSelect}
 */
export function createDropdown(select, { search = false, placeholder = "", render } = {}) {
    const settings = {
        maxOptions: null,
        highlight: false,
        // Filter as soon as the user types, so [Enter] right after typing picks the first match
        refreshThrottle: 0,
        copyClassesToDropdown: true,
        placeholder: placeholder,
    };

    if (render) settings.render = render;

    if (search) {
        settings.plugins = ["dropdown_input"];
        settings.controlInput = "<input type=\"search\" autocomplete=\"off\" autocorrect=\"off\" autocapitalize=\"none\" spellcheck=\"false\" size=\"1\" />";
    } else {
        // No typing in the control itself, it only opens the list
        settings.controlInput = null;
    }

    const tomSelect = new TomSelect(select, settings);
    setDropdownPlaceholder(select, placeholder);
    return tomSelect;
}

/**
 * Change the text displayed while nothing is selected
 * @param {HTMLSelectElement} select
 * @param {string} text
 */
export function setDropdownPlaceholder(select, text) {
    const tomSelect = select.tomselect;
    tomSelect.settings.placeholder = text;
    tomSelect.control.dataset.placeholder = text;
}

/**
 * Select a value and fire a "change" event on the <select>, even if the value didn't change
 * @param {HTMLSelectElement} select
 * @param {string|number} value - "" to clear the selection
 */
export function setDropdownValue(select, value) {
    select.tomselect.setValue(String(value), true);
    select.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Reload options labels from the <select> after its <option> texts were translated
 * @param {HTMLSelectElement} select
 */
export function refreshDropdown(select) {
    const tomSelect = select.tomselect;
    // Not using tomSelect.sync(): Tom Select moves the selected <option> out of its <optgroup>,
    // re-reading the <select> would lose that option's group
    select.querySelectorAll("option").forEach((option) => {
        const data = tomSelect.options[option.value];
        if (!data) return;
        tomSelect.updateOption(option.value, { ...data, text: option.textContent });
    });
}
