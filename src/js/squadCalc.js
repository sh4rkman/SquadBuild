import { MAPS, initMapsProperties } from "../data/maps.js";
import { squadMinimap } from "./squadMinimap.js";
import { loadLanguage } from "./i18n/i18n.js";
import { createDropdown, setDropdownValue } from "./dropdown.js";
import { fadeOut } from "./fade.js";
import { Simulation } from "./simulation.js";
import SquadSettings from "./squadSettings.js";
import { initSettingsDialog, showSettingsTab } from "./settingsDialog.js";
import { checkApiHealth } from "./squadCalcAPI.js";
import packageInfo from "../../package.json";
import i18next from "i18next";
import SquadCustomLayer from "./squadCustomLayer.js";
import "./menu.js";
import VerticalMenu from "./menu.js";
import LZString from "lz-string";
import pako from "pako";
import HistoryManager from "./history.js";

/**
 * Main class for SquadCalc
 * @classdesc Holds all the main functions
 */
export default class SquadCalc {

    static get DEFAULT_SHORTCUTS() {
        return {
            undo: { key: "z", ctrl: true, alt: false, shift: false },
            redo: { key: "y", ctrl: true, alt: false, shift: false },
        };
    }

    static get SHORTCUT_ACTIONS() {
        return [
            { id: "undo", i18nKey: "common:settings.undo" },
            { id: "redo", i18nKey: "common:settings.redo" },
        ];
    }

    /**
     * @param {Array} [options]
     */
    constructor(options) {
        this.supportedLanguages = options.supportedLanguages;
        this.MAPSIZE = options.mapSize;
        this.debug = options.debug;
        this.userSettings = new SquadSettings(this);
        this.activeWeapon = "";
        this.hasMouse = matchMedia("(pointer:fine)").matches;
        this.MAP_SELECTOR = document.querySelector("select.dropbtn");
        this.GAMEMODE_SELECTOR = document.querySelector("select.dropbtn2");
        this.session = false;
        this.version = packageInfo.version;
        const menusContainer = document.getElementById("menusContainer");
        this.menu = new VerticalMenu(menusContainer);
        this.history = new HistoryManager(this);
        this.shortcuts = this.loadShortcuts();
    }

    init() {

        initMapsProperties();
        this.userSettings.init();
        initSettingsDialog(this.version);
        this.initShortcutsPanel();
        this.bindShortcutKeys();
        checkApiHealth();
        this.loadMapSelector();
        this.loadGamemodeSelector();
        this.loadMinimap();
        this.loadUI();
        this.loadTheme();
        loadLanguage(this.supportedLanguages);
        this.layer = new SquadCustomLayer(this.minimap);
        this.loadMapStateFromURL();
        this.history.reset();
        console.log(`SquadBuild v${this.version} Loaded! 🛠️`);
    }


    /**
     * Load the maps to the menu
     */
    loadMapSelector() {

        // Load maps, grouped by category (Vanilla, GC, ...)
        const groups = {};
        MAPS.forEach((map, i) => {
            const category = map.category || "Vanilla";
            if (!groups[category]) {
                groups[category] = document.createElement("optgroup");
                groups[category].label = category;
                this.MAP_SELECTOR.append(groups[category]);
            }
            groups[category].insertAdjacentHTML("beforeend", `<option data-i18n="common:maps.${map.name}" value="${i}"></option>`);
        });

        // Initiate Maps&Layers Dropdown (after the options exist, Tom Select reads them once)
        createDropdown(this.MAP_SELECTOR, { search: true });

        // Add event listener
        this.MAP_SELECTOR.addEventListener("change", (event) => {
            // loadData() (import/URL-load/undo-redo) also sets this dropdown to reflect the
            // loaded map - don't redraw or wipe history in reaction to that, only to a real
            // user-picked map switch
            if (this.history.suspended) return;
            this.minimap.activeMap = MAPS.find((_, index) => index == event.target.value);
            this.minimap.clear();
            this.minimap.draw();
            this.history.reset();

            // Switching to a different map resets the gamemode selection
            setDropdownValue(this.GAMEMODE_SELECTOR, "");
        });

    }


    /**
     * Load the gamemode dropdown (AAS/RAAS/Invasion)
     */
    loadGamemodeSelector() {

        ["AAS", "RAAS", "Invasion"].forEach((gamemode) => {
            this.GAMEMODE_SELECTOR.insertAdjacentHTML("beforeend", `<option data-i18n="common:gamemodes.${gamemode}" value="${gamemode}"></option>`);
        });

        // Placeholder text gets replaced once i18next is ready (see i18n.js updateContent)
        createDropdown(this.GAMEMODE_SELECTOR, { placeholder: "Gamemode" });

    }


    /**
     * Retrieve some CSS variable so it can be used in plain JS
     */
    loadTheme() {
        this.mainColor = getComputedStyle(document.documentElement).getPropertyValue("--main-color").trim();
    }

    loadShortcuts() {
        const defaults = SquadCalc.DEFAULT_SHORTCUTS;
        try {
            const stored = localStorage.getItem("settings-shortcuts");
            if (stored) return { ...defaults, ...JSON.parse(stored) };
        } catch { /* ignore corrupt data */ }
        return { ...defaults };
    }

    saveShortcuts() {
        localStorage.setItem("settings-shortcuts", JSON.stringify(this.shortcuts));
    }

    matchesShortcut(event, id) {
        const sc = this.shortcuts[id];
        if (!sc) return false;
        return (sc.ctrl  === (event.ctrlKey || event.metaKey))
            && (sc.alt   === event.altKey)
            && (sc.shift === event.shiftKey)
            && event.key.toLowerCase() === sc.key.toLowerCase();
    }

    formatShortcutHTML(shortcut) {
        const parts = [];
        if (shortcut.ctrl)  parts.push("<kbd>Ctrl</kbd>");
        if (shortcut.alt)   parts.push("<kbd>Alt</kbd>");
        if (shortcut.shift) parts.push("<kbd>Shift</kbd>");
        const name = shortcut.key === " " ? "Space"
            : shortcut.key.length === 1 ? shortcut.key.toUpperCase()
                : shortcut.key;
        parts.push(`<kbd>${name}</kbd>`);
        return parts.join(" + ");
    }

    /**
     * Build the Settings > Shortcuts rows (one per SquadCalc.SHORTCUT_ACTIONS entry)
     */
    initShortcutsPanel() {
        const list = document.querySelector("#helpDialog .settings-shortcuts");
        if (!list) return;
        const editIcon = "<svg class='settings-shortcut-edit' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 20h9'/><path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'/></svg>";
        list.replaceChildren();

        for (const { id, i18nKey } of SquadCalc.SHORTCUT_ACTIONS) {
            const shortcut = this.shortcuts[id];
            const isCustom = JSON.stringify(shortcut) !== JSON.stringify(SquadCalc.DEFAULT_SHORTCUTS[id]);

            const row = document.createElement("button");
            row.type = "button";
            row.className = "settings-shortcut";
            row.setAttribute("data-action", id);

            const label = document.createElement("span");
            label.className = "settings-shortcut-label settings-search-text";
            label.setAttribute("data-i18n", i18nKey);
            label.textContent = i18next.t(i18nKey);
            row.appendChild(label);

            if (isCustom) {
                const custom = document.createElement("span");
                custom.className = "settings-shortcut-custom";
                custom.setAttribute("data-i18n", "common:settings.shortcutCustom");
                custom.textContent = i18next.t("common:settings.shortcutCustom");
                row.appendChild(custom);
            }

            const keys = document.createElement("span");
            keys.className = "settings-shortcut-keys";
            keys.innerHTML = this.formatShortcutHTML(shortcut);
            row.appendChild(keys);

            row.insertAdjacentHTML("beforeend", editIcon);
            row.addEventListener("click", () => this.openShortcutCapture(id));

            const field = document.createElement("div");
            field.className = "settings-field settings-shortcut-field";
            field.appendChild(row);
            list.appendChild(field);
        }
    }

    openShortcutCapture(actionId) {
        const dialog = document.getElementById("shortcutCaptureDialog");
        const actionLabel = i18next.t(
            SquadCalc.SHORTCUT_ACTIONS.find(a => a.id === actionId).i18nKey
        );

        dialog.querySelector(".capture-title").textContent = actionLabel;

        const preview   = dialog.querySelector(".capture-preview");
        const listening = dialog.querySelector(".capture-listening");
        const conflict  = dialog.querySelector(".capture-conflict");
        const saveBtn   = dialog.querySelector("#captureSave");

        let pending = null;

        const reset = () => {
            pending = null;
            preview.innerHTML = "";
            listening.style.display = "";
            conflict.textContent = "";
            saveBtn.disabled = true;
        };
        reset();

        const onKeydown = (event) => {
            if (!dialog.open) return;
            event.preventDefault();
            if (["Tab", "Escape", "Control", "Alt", "Shift", "Meta"].includes(event.key)) return;

            pending = {
                key:   event.key.length === 1 ? event.key.toLowerCase() : event.key,
                ctrl:  event.ctrlKey || event.metaKey,
                alt:   event.altKey,
                shift: event.shiftKey,
            };

            listening.style.display = "none";
            preview.innerHTML = this.formatShortcutHTML(pending);

            const conflictEntry = SquadCalc.SHORTCUT_ACTIONS.find(({ id }) => {
                if (id === actionId) return false;
                const sc = this.shortcuts[id];
                return sc.ctrl  === pending.ctrl
                    && sc.alt   === pending.alt
                    && sc.shift === pending.shift
                    && sc.key.toLowerCase() === pending.key.toLowerCase();
            });

            if (conflictEntry) {
                conflict.textContent = i18next.t("common:settings.captureConflict", {
                    action: i18next.t(conflictEntry.i18nKey)
                });
                saveBtn.disabled = true;
            } else {
                conflict.textContent = "";
                saveBtn.disabled = false;
            }
        };

        document.addEventListener("keydown", onKeydown, true);

        dialog.querySelector("#captureSave").onclick = () => {
            if (!pending) return;
            this.shortcuts[actionId] = pending;
            this.saveShortcuts();
            this.initShortcutsPanel();
            cleanup();
        };

        dialog.querySelector("#captureReset").onclick = () => {
            this.shortcuts[actionId] = { ...SquadCalc.DEFAULT_SHORTCUTS[actionId] };
            this.saveShortcuts();
            this.initShortcutsPanel();
            cleanup();
        };

        dialog.querySelector("#captureCancel").onclick = () => cleanup();

        const cleanup = () => {
            document.removeEventListener("keydown", onKeydown, true);
            if (dialog.open) dialog.close();
        };

        dialog.addEventListener("close", cleanup, { once: true });

        dialog.showModal();
    }

    /**
     * Global Ctrl-Z / Ctrl-Y (configurable) undo/redo shortcuts
     */
    bindShortcutKeys() {
        document.addEventListener("keydown", (event) => {
            // Don't hijack typing in a text field, or keys while a dialog is open
            if (event.target.matches("input, textarea, select")) return;
            if (document.querySelector("dialog[open]")) return;

            if (this.matchesShortcut(event, "undo")) {
                event.preventDefault();
                this.history.undo();
            } else if (this.matchesShortcut(event, "redo")) {
                event.preventDefault();
                this.history.redo();
            }
        });
    }

    loadMinimap(){
        let mapIndex = 0; // New Basrah
        this.MAP_SELECTOR.tomselect.setValue(String(mapIndex), true);
        this.minimap = new squadMinimap("map", this.MAPSIZE, MAPS[mapIndex]);
        this.minimap.draw();
    }


    loadUI(){

        const flagInformation = document.querySelector("#flagInformation");
        const mainInformation = document.querySelector("#mainInformation");
        const helpDialog = document.querySelector("#helpDialog");
        const tryItDialog = document.querySelector("#tryItDialog");

        this.ui = localStorage.getItem("data-ui");

        if (this.ui === null || isNaN(this.ui) || this.ui === ""){
            this.ui = 1; 
            localStorage.setItem("data-ui", 1);  
        }

        if (this.ui == 1) this.loadMapUIMode();

        // MAP MODE
        this.closeDialogOnClickOutside(flagInformation);
        this.closeDialogOnClickOutside(mainInformation);
        this.closeDialogOnClickOutside(helpDialog);
        this.closeDialogOnClickOutside(tryItDialog);
        
        const overlay = document.getElementById("dropOverlay");
        let dragCounter = 0;
        
        document.addEventListener("dragenter", (e) => {
            e.preventDefault();
            dragCounter++;
            overlay.style.display = "flex";
        });
        
        document.addEventListener("dragleave", (e) => {
            e.preventDefault();
            dragCounter--;
            if (dragCounter === 0) {
                overlay.style.display = "none";
            }
        });
        
        document.addEventListener("dragover", (e) => {
            e.preventDefault(); // Needed to allow dropping
        });
        
        document.addEventListener("drop", (e) => {
            e.preventDefault();
            dragCounter = 0;
            overlay.style.display = "none";
        });

          
        window.addEventListener("drop", e => {
            e.preventDefault();
          
            const files = e.dataTransfer.files;
            const file = files?.[0];
            if (!file) return;
          
            const reader = new FileReader();
          
            reader.onload = (event) => {
                const content = event.target.result;
          
                // Try parsing as JSON
                try {
                    const data = JSON.parse(content);
                    this.loadData(data);
                    this.history.reset();

                } catch (err) {
                    console.debug("Not valid JSON", err);
                    this.openToast("error", i18next.t("toast.error.fileNotSupported"), "");
                }
            };
          
            reader.readAsText(file);
        });

        document.querySelectorAll("#mapLayerMenu button.layers").forEach((button) => {
            button.addEventListener("click", (event) => {
                if (event.currentTarget.classList.contains("active")) { return; }
                const VAL = event.currentTarget.getAttribute("value");
                document.querySelectorAll("#mapLayerMenu .layers").forEach((layer) => layer.classList.remove("active"));
                document.querySelectorAll(`.btn-${VAL}`).forEach((btn) => btn.classList.add("active"));
                localStorage.setItem("settings-map-mode", VAL);
                this.userSettings.layerMode = VAL;
                this.minimap.changeLayer();
            });
        });

        // "Don't show this tutorial at start-up" checkbox, mirrors localStorage
        const tutorialReadCheckbox = document.getElementById("tutorialReadCheckbox");
        tutorialReadCheckbox.checked = localStorage.getItem("tutorialRead") === "true";
        tutorialReadCheckbox.addEventListener("change", () => {
            if (tutorialReadCheckbox.checked) localStorage.setItem("tutorialRead", "true");
            else localStorage.removeItem("tutorialRead");
        });
        
        this.changeFontSize();

        let countdown;

        const closeToast = () => {
            const toast = document.querySelector("#toast");
            if (!toast) return;
            toast.style.animation = "close 0.3s cubic-bezier(.87,-1,.57,.97) forwards";
            document.querySelector("#timer").classList.remove("timer-animation");
            clearTimeout(countdown);
        };
        
        this.openToast = (type, title, text = "") => {
            const toast = document.querySelector("#toast");

            clearTimeout(countdown);
        
            // Reset timer animation by forcing reflow
            const timer = document.querySelector("#timer");
            timer.classList.remove("timer-animation");
            void timer.offsetWidth;
            timer.classList.add("timer-animation");
        
            toast.classList = [type];
            toast.style.animation = "open 0.3s cubic-bezier(.47,.02,.44,2) forwards";
        
            toast.querySelector("h4").innerHTML = title;
            toast.querySelector("p").innerHTML = text;
        
            // Start a new countdown
            countdown = setTimeout(() => { closeToast(); }, 5000);
        };
     
        // Global click listener for toast
        document.querySelector("#toast").addEventListener("click", () => {
            closeToast();
        });


        this.show();
    }


    changeIconsSize(){
        this.minimap.activeMarkers.eachLayer((marker) => {
            marker.updateIconSize();
        });
    }

    
    changeFontSize(){
        let fontSize;
        this.userSettings.fontSize = parseInt(this.userSettings.fontSize, 10) || 1;

        switch (this.userSettings.fontSize) {
        case 1:
            fontSize = 0.8;
            break;
        case 2:
            fontSize = 0.9;
            break;    
        case 3:
            fontSize = 1;
            break;
        case 4:
            fontSize = 1.1;
            break;
        case 5:
            fontSize = 1.2;
            break;
        default:
            fontSize = 1;
            break;
        }

        const root = document.documentElement;
        root.style.setProperty("--font-size-objtext", `${fontSize}em`);
        root.style.setProperty("--font-size-calc-popup", `${fontSize - 0.1}em`);
    }


    /**
     * Reveal the page
     */
    show(){
        document.body.style.visibility = "visible";
        setTimeout(function() {
            fadeOut(document.getElementById("loaderLogo"), 600).then(() => {
                fadeOut(document.getElementById("loader"), 200);
                // First visits: open the settings on the tutorial tab
                if (!localStorage.getItem("tutorialRead")) {
                    showSettingsTab("tutorial");
                    document.getElementById("helpDialog").showModal();
                }
            });

        }, 1300);
    }


    closeDialogOnClickOutside(dialog) {
        dialog.addEventListener("click", function(event) {
            const RECT = dialog.getBoundingClientRect();
            const isInDialog = (RECT.top <= event.clientY && event.clientY <= RECT.top + RECT.height &&
                            RECT.left <= event.clientX && event.clientX <= RECT.left + RECT.width);
            
            const isCloseButton = event.target.closest(".closeModal");
            const isBackdrop = event.target === dialog;
            
            if (isCloseButton || (!isInDialog && isBackdrop)) {
                dialog.close();
            }
        });
        dialog.addEventListener("keydown", function(event) {
            if (event.key === "Enter") {
                event.preventDefault();
                dialog.close();
            }
        });
    }

    loadMapUIMode(){
        document.querySelectorAll("main").forEach((main) => main.classList.remove("hidden"));
        document.getElementById("mapLayerMenu").style.display = "";
        this.ui = 1;
        localStorage.setItem("data-ui", 1);
        this.minimap.invalidateSize();
    }

    simulate(graas) {
        if (!this.simulationMap) this.simulationMap = new Simulation(this.minimap);
        this.simulationMap.init(graas);
    }

    getAppState() {
        const SCALE = this.minimap.mapToGameScale * 100;
        const lanes = [];
        const squadMarkers = this.minimap.squadMarkers.map(marker => ({
            type: marker.icontype,
            position: {
                x: -marker._latlng.lat * SCALE,
                y: marker._latlng.lng * SCALE
            }
        }));

        const borders = this.layer.borders.bounds.map(bound => ({
            x: -bound._latlng.lat / this.minimap.gameToMapScale * 100,
            y: bound._latlng.lng / this.minimap.gameToMapScale * 100
        }));
        borders.push({
            x: -this.layer.borders.bounds[0]._latlng.lat / this.minimap.gameToMapScale * 100,
            y: this.layer.borders.bounds[0]._latlng.lng / this.minimap.gameToMapScale * 100
        });

        this.layer.LayerValidator.verify();

        const metadata = {
            "created": new Date().toISOString(),
            "squadcalcBuilderVersion": this.version,
            "errors": {
                "number": this.layer.LayerValidator.errors.length,
                "list": this.layer.LayerValidator.errors
            }
        };

        const activeMap = {
            "id": this.MAP_SELECTOR.value,
            "name": this.minimap.activeMap.name
        };

        const gamemode = this.GAMEMODE_SELECTOR.value;

        const protectionZone1 = {
            "type": this.layer.main1.protectionZone.type
        };

        if (this.layer.main1.protectionZone.type === "circle") {
            protectionZone1.radius = this.layer.main1.protectionZone.radius * 100;
        } else if (this.layer.main1.protectionZone.type === "rectangle") {
            protectionZone1.size = {
                "x": this.layer.main1.protectionZone.sizeX * 100,
                "y": this.layer.main1.protectionZone.sizeY * 100
            };
            protectionZone1.rotation = this.layer.main1.protectionZone.rotation;
        }
        protectionZone1.noDeployRadius = this.layer.main1.protectionZone.noDeployRadius * 100;

        const main1 = {
            "id": 0,
            "name": "Team1Main",
            "position": {
                "x": -this.layer.main1.latlng.lat * SCALE,
                "y": this.layer.main1.latlng.lng * SCALE,
            },
            "protectionZone": protectionZone1
        };

        const protectionZone2 = {
            "type": this.layer.main2.protectionZone.type
        };

        if (this.layer.main2.protectionZone.type === "circle") {
            protectionZone2.radius = this.layer.main2.protectionZone.radius * 100;
        } else if (this.layer.main2.protectionZone.type === "rectangle") {
            protectionZone2.size = {
                "x": this.layer.main2.protectionZone.sizeX * 100,
                "y": this.layer.main2.protectionZone.sizeY * 100
            };
            protectionZone2.rotation = this.layer.main2.protectionZone.rotation;
        }
        protectionZone2.noDeployRadius = this.layer.main2.protectionZone.noDeployRadius * 100;

        const main2 = {
            "id": 1,
            "name": "Team2Main",
            "position": {
                "x": -this.layer.main2.latlng.lat * SCALE,
                "y": this.layer.main2.latlng.lng * SCALE,
            },
            "protectionZone": protectionZone2
        };

        const mains = [main1, main2];
        
        this.layer.lanes.forEach(lane => {
            const laneData = { "id": lane.number, "clusters": [] };
            laneData.clusters.push({ ...main1 });
            lane.clusters.forEach(cluster => {
                const clusterData = {
                    "id": cluster.position+1,
                    "name": `Cluster${cluster.position+1}`,
                    "position": {
                        "x": -cluster.latlng.lat * SCALE,
                        "y": cluster.latlng.lng * SCALE,
                    },
                    "flags": []
                };

                cluster.flags.forEach(flag => {

                    const flagData = {
                        "id": flag.position,
                        "name": flag.name,
                        ...(flag.linkedCluster && {
                            linkedCluster: {
                                lane: flag.linkedCluster.lane.number,
                                cluster: flag.linkedCluster.position
                            }
                        }),
                        "position": {
                            "x": -flag.latlng.lat * SCALE,
                            "y": flag.latlng.lng * SCALE,
                        }
                    };
                    if (flag.capZone.type === "circle") {
                        flagData.capZone = {
                            "type": flag.capZone.type,
                            "radius": flag.capZone.radius * 100
                        };
                    } else if (flag.capZone.type === "rectangle") {
                        flagData.capZone = {
                            "type": flag.capZone.type,
                            "size": {
                                "x": flag.capZone.rectX * 100,
                                "y": flag.capZone.rectY * 100
                            },
                            "rotation": flag.capZone.rotation
                        };
                    } else {
                        flagData.capZone = {
                            "type": flag.capZone.type,
                            "size": {
                                "x": flag.capZone.capsX * 100,
                                "y": flag.capZone.capsY * 100
                            },
                            "rotation": flag.capZone.capsRotation
                        };
                    }
                    
                    clusterData.flags.push(flagData);
                });
                
                laneData.clusters.push(clusterData);
            });
            laneData.clusters.push({ 
                "id": laneData.clusters.length,
                "name": "Team2Main",
                "position": {
                    "x": -this.layer.main2.latlng.lat * SCALE,
                    "y": this.layer.main2.latlng.lng * SCALE,
                },
                "protectionZone": protectionZone2
            });
            lanes.push(laneData);
        });
        
        return { activeMap, gamemode, borders, mains, lanes, squadMarkers, metadata};
    }

    saveMapStateToFile() {
        const now = new Date();
        const data = this.getAppState();
        const formattedDate =
        now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0") + "_" +
        String(now.getHours()).padStart(2, "0") +
        String(now.getMinutes()).padStart(2, "0");
        //const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${this.minimap.activeMap.name}_${formattedDate}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.openToast("success", i18next.t("toast.success.mapSaved"), i18next.t("toast.success.dragToImport"));
    }


    saveMapStatetoURL() {
        const data = this.getAppState();
        const compressed = pako.deflate(JSON.stringify(data));
        const encoded = btoa(String.fromCharCode.apply(null, compressed));
        const url = new URL(window.location.origin + window.location.pathname);
        url.searchParams.set("data", encoded);
        const text = url.toString();

        // Modern API
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text)
                .then(() => {
                    this.openToast("success", i18next.t("toast.success.copied"), "");
                })
                .catch(() => {
                    this.fallbackCopy(text);
                });
        } else {
            this.fallbackCopy(text);
        }
    }


    fallbackCopy(text) {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.top = "-9999px";

        document.body.appendChild(textarea);
        textarea.select();

        try {
            document.execCommand("copy");
            this.openToast("success", i18next.t("toast.success.copied"), "");
        } catch {
            this.openToast("error", i18next.t("toast.error.copyFailed"), "");
        }

        document.body.removeChild(textarea);
    }


    loadMapStateFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const compressed = urlParams.get("data");
        
        if (!compressed) return;
        
        try {
            let decompressed;
            
            // Try Brotli (Base64 encoded) first
            try {
                const binaryString = atob(compressed);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                decompressed = pako.inflate(bytes, { to: "string" });
            } catch  {
                // Fall back to LZ-String
                console.debug("Brotli decompression failed, trying LZ-String...");
                decompressed = LZString.decompressFromEncodedURIComponent(compressed);
            }
            
            const data = JSON.parse(decompressed);
            this.loadData(data);
            
            this.openToast("success", "Map loaded from URL", "");
            const url = new URL(window.location.href);
            url.searchParams.delete("data");
            history.replaceState(null, "", url.toString());
        } catch (error) {
            console.error("Failed to load state from URL:", error);
            this.openToast("error", "Invalid map data in URL", "");
        }
    }
    

    versionToNumber(version) {
        return Number(
            version
                .split(".")
                .map(v => v.padStart(3, "0")) // 3 digits per segment
                .join("")
        );
    }

    loadData(data){

        let scale = 1;
        let compatibilityMode = true;

        if (this.versionToNumber(data.metadata.squadcalcBuilderVersion) >= this.versionToNumber("1.0.0")) {
            scale = 100;
            compatibilityMode = false;
        }

        // MAP
        setDropdownValue(this.MAP_SELECTOR, data.activeMap.id);

        // GAMEMODE
        setDropdownValue(this.GAMEMODE_SELECTOR, data.gamemode || "");

        // Markers
        data.squadMarkers?.forEach(marker => {
            const latlng = {lat: -marker.position.x * this.minimap.gameToMapScale / scale, lng: marker.position.y * this.minimap.gameToMapScale / scale};
            let squadMarker = this.minimap.createMarker(latlng, "default", "deployables", marker.type);
            squadMarker.hide();
        });

        // MAINS
        let main1LatLng = {lat: -data.mains[0].position.x * this.minimap.gameToMapScale / scale, lng: data.mains[0].position.y* this.minimap.gameToMapScale / scale};
        let main2LatLng = {lat: -data.mains[1].position.x * this.minimap.gameToMapScale / scale, lng: data.mains[1].position.y* this.minimap.gameToMapScale / scale};
        this.layer.main1.setLatlng(main1LatLng);
        this.layer.main1.protectionZone.setType(data.mains[0].protectionZone.type);
        this.layer.main1.protectionZone.setRadius((data.mains[0].protectionZone.radius || 25000) / scale);
        this.layer.main1.protectionZone.setNoDeployRadius((data.mains[0].protectionZone.noDeployRadius || 10000) / scale);
        this.layer.main1.protectionZone.setRectX((data.mains[0].protectionZone.size?.x || 10000) / scale);
        this.layer.main1.protectionZone.setRectY((data.mains[0].protectionZone.size?.y || 8000) / scale);
        this.layer.main1.protectionZone.setRotation(data.mains[0].protectionZone.rotation || 0);
        this.layer.main1.protectionZone.hide();
        this.layer.main2.setLatlng(main2LatLng);
        this.layer.main2.protectionZone.setType(data.mains[1].protectionZone.type);
        this.layer.main2.protectionZone.setRadius((data.mains[1].protectionZone.radius || 10000) / scale);
        this.layer.main2.protectionZone.setNoDeployRadius((data.mains[1].protectionZone.noDeployRadius || 10000) / scale);
        this.layer.main2.protectionZone.setRectX((data.mains[1].protectionZone.size?.x || 10000) / scale);
        this.layer.main2.protectionZone.setRectY((data.mains[1].protectionZone.size?.y || 8000) / scale);
        this.layer.main2.protectionZone.setRotation(data.mains[1].protectionZone.rotation || 0);
        this.layer.main2.protectionZone.hide();

        // LANE-LOADING
        // Maps saved lane.id (which may have gaps after deletions) to load-time array index
        const laneIdToIndex = {};
        data.lanes?.forEach((lane, laneIndex) => {
            laneIdToIndex[lane.id] = laneIndex;
            let container = this.menu.addLane();

            // CLUSTER-LOADING
            lane.clusters?.forEach(cluster => {
                if (cluster.id == 0 || cluster.id == lane.clusters.length-1) return;
                this.menu.addCluster(container);
                let latlng = {lat: -cluster.position.x * this.minimap.gameToMapScale / scale, lng: cluster.position.y * this.minimap.gameToMapScale / scale};
                this.layer.lanes[laneIndex].clusters[cluster.id-1].setLatlng(latlng);

                // FLAG-LOADING
                cluster.flags?.forEach(flag => {
                    const menuItemWrapper = container.querySelector(`[data-item-id="${cluster.id-1}"]`);
                    const addSubflagBtn = menuItemWrapper?.querySelector(".add-subflag-btn");
                    this.menu.addFlag(addSubflagBtn);
                    let latlng = {lat: -flag.position.x * this.minimap.gameToMapScale / scale, lng: flag.position.y * this.minimap.gameToMapScale / scale};
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].setLatLng(latlng, true);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].setName(flag.name);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setType(flag.capZone.type);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setRadius((flag.capZone.radius || 5000) / scale);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setRectX((flag.capZone.size?.x || 5000) / scale);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setRectY((flag.capZone.size?.y || 4000) / scale);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setCapsX((flag.capZone.size?.x || 5000) / scale);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setCapsY((flag.capZone.size?.y || 4000) / scale);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setRotation(flag.capZone.rotation || 0);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.setCapsRotation(flag.capZone.rotation || 0);
                    this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].capZone.hide();

                });
            });
        });

        // Now that everything is created, we can link flags from different lanes
        data.lanes?.forEach((lane, laneIndex) => {
            lane.clusters?.forEach(cluster => {
                cluster.flags?.forEach(flag => {
                    if (flag.linkedCluster){
                        const targetLaneIndex = laneIdToIndex[flag.linkedCluster.lane];
                        this.layer.lanes[laneIndex].clusters[cluster.id-1].flags[flag.id].linkTo(
                            targetLaneIndex + 1, flag.linkedCluster.cluster
                        );
                    }
                });
            });
        });

        this.layer.borders.loadFromData(data.borders, compatibilityMode);

    }

}
