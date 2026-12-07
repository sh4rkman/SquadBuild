/**
 * Centralized settings management for SquadCalc.
 * Handles loading, saving, and UI binding for all user preferences.
 */
export default class SquadSettings {

    static get TYPES() {
        return {
            CHECKBOX: "checkbox",
            SLIDER: "slider"
        };
    }

    constructor(app) {
        this.app = app;
        this.definitions = this.getCheckboxDefinitions();
        this.sliderDefinitions = this.getSliderDefinitions();
    }

    /**
     * Initialize all settings - call after DOM is ready
     */
    init() {
        this.loadCheckboxes();
        this.loadSliders();
        this.bindCheckboxes();
        this.bindSliders();
        this.bindLabelClicks();
        this.bindMenuButtons();
        this.applyInitialState();
    }


    /**
     * Checkbox setting definitions
     * Each setting has: key (localStorage), default, selector, and optional onChange handler
     */
    getCheckboxDefinitions() {
        return {
            // Keypad & Cursor
            keypadUnderCursor: {
                key: "settings-keypad-cursor",
                default: false,
                selector: "#keypadUnderCursorSetting",
                requiresMouse: true,
                onChange: (val) => {
                    if (val) {
                        this.app.minimap.on("pointermove", this.app.minimap._handleMouseMove);
                    } else {
                        this.app.minimap.off("pointermove", this.app.minimap._handleMouseMove);
                        this.app.minimap.mouseLocationPopup.close();
                    }
                }
            },
            cursor: {
                key: "settings-cursor",
                default: false,
                selector: "#cursorChoiceSettings",
                requiresMouse: true,
                onChange: (val) => {
                    document.getElementById("map").style.cursor = val ? "default" : "crosshair";
                }
            },

            // Weapon & Target Markers
            weaponDrag: {
                key: "settings-weapon-drag",
                default: true,
                selector: "#weaponDragSetting"
            },
            targetDrag: {
                key: "settings-target-drag",
                default: true,
                selector: "#targetDragSetting"
            },
            spreadRadius: {
                key: "settings-spread-radius",
                default: true,
                selector: "#spreadRadiusSetting",
                onChange: () => this.app.minimap.updateTargetsSpreads()
            },
            damageRadius: {
                key: "settings-damage-radius",
                default: true,
                selector: "#damageRadiusSetting",
                onChange: () => this.app.minimap.updateTargetsSpreads()
            },
            lineToTarget: {
                key: "settings-line-to-target",
                default: false,
                selector: "#lineToTargetSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            targetAnimation: {
                key: "settings-target-animation",
                default: true,
                selector: "#targetAnimationSettings",
                onChange: () => {
                    this.app.minimap.activeTargetsMarkers.eachLayer((target) => {
                        target.updateCalcPopUps();
                        target.updateIcon();
                    });
                }
            },
            realMaxRange: {
                key: "settings-real-max-range",
                default: false,
                selector: "#realMaxRangeSettings",
                onChange: () => this.app.minimap.updateWeapons()
            },
            experimentalWeapons: {
                key: "settings-experimental-weapons",
                default: false,
                selector: "#experimentalSetting",
                onChange: () => this.app.toggleExperimentalWeapons()
            },


            // Calculation Display
            lowAndHigh: {
                key: "settings-low-high",
                default: false,
                selector: "#lowAndHighSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            lastDigits: {
                key: "settings-last-digits",
                default: false,
                selector: "#lastDigitsSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            showBearing: {
                key: "settings-show-bearing",
                default: true,
                selector: "#bearingSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            showDistance: {
                key: "settings-show-distance",
                default: false,
                selector: "#distanceSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            showTimeOfFlight: {
                key: "settings-show-timeofflight",
                default: false,
                selector: "#timeOfFlightSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            showHeight: {
                key: "settings-show-height",
                default: false,
                selector: "#heightSetting",
                onChange: () => this.app.minimap.updateTargets()
            },
            copyTarget: {
                key: "settings-copy-target",
                default: false,
                selector: "#targetCopySetting"
            },


            // Factions & Layer
            enableFactions: {
                key: "settings-enable-factions",
                default: true,
                selector: "#enableFactionsSettings",
                controls: ["#hideLowRespawnSettings", "#disableSoundsSettings", "#defaultFactionsSettings"],
                onChange: (val) => {
                    const factionsTab = document.getElementById("factionsTab");
                    if (!val && factionsTab) factionsTab.style.display = "none";
                    document.querySelectorAll("#hideLowRespawnSettings, #disableSoundsSettings, #defaultFactionsSettings").forEach((input) => { input.disabled = !val; });
                }
            },
            defaultFactions: {
                key: "settings-default-factions",
                default: true,
                selector: "#defaultFactionsSettings"
            },
            disableSounds: {
                key: "settings-disable-sounds",
                default: false,
                selector: "#disableSoundsSettings"
            },
            hideLowRespawn: {
                key: "settings-hide-lowrespawn",
                default: true,
                selector: "#hideLowRespawnSettings",
                onChange: () => {
                    const activePin = document.querySelector(".btn-pin.active");
                    if (!activePin) return;

                    // Clear all pinned vehicles & remove timers
                    document.querySelectorAll("#pinnedVehiclesTab .pinnedVehicles").forEach((vehicleDiv) => {
                        const timerId = vehicleDiv.dataset.timerId;
                        if (timerId) clearInterval(Number(timerId));
                        vehicleDiv.classList.remove("active");
                        delete vehicleDiv.dataset.timerId;
                    });
                    document.getElementById("pinnedVehiclesTab")?.replaceChildren();

                    let factionData, country, faction;
                    if (activePin.id === "team1PinButton") {
                        factionData = this.app.minimap.layer.layerData.units.team1Units;
                        country = document.querySelector(".dropbtn8")?.value;
                        faction = document.querySelector(".dropbtn9")?.value;
                    } else {
                        factionData = this.app.minimap.layer.layerData.units.team2Units;
                        country = document.querySelector(".dropbtn10")?.value;
                        faction = document.querySelector(".dropbtn11")?.value;
                    }
                    this.app.minimap.layer.factions.pinUnit(factionData, country, faction);
                }
            },
            showRespawnCam: {
                key: "settings-show-respawn-cam",
                default: true,
                selector: "#respawnCamSettings",
                onChange: (val) => {
                    if (val) {
                        this.app.minimap.layer.cameraActor?.show();
                    } else {
                        this.app.minimap.layer.cameraActor?.hide();
                    }
                }
            },
            revealLayerOnHover: {
                key: "settings-reveal-onHover",
                default: true,
                selector: "#revealLayerOnHoverSettings"
            },
            capZoneOnHover: {
                key: "settings-capZone-onHover",
                default: false,
                selector: "#capZoneOnHoverSettings",
                onChange: (val) => {
                    if (!this.app.minimap.layer) return;
                    if (this.app.minimap.getZoom() <= this.app.minimap.detailedZoomThreshold) return;
                    if (!val) {
                        this.app.minimap.layer.revealAllCapzones();
                    } else {
                        this.app.minimap.layer.hideAllCapzones();
                    }
                }
            },


            // Flags & Zones
            circlesFlags: {
                key: "settings-circles-flags",
                default: true,
                selector: "#circlesFlagsSettings",
                onChange: () => {
                    if (this.app.minimap.layer) {
                        this.app.minimap.layer.flags.forEach(flag => flag.update());
                        if (!this.app.minimap.layer.isVisible) {
                            this.app.minimap.layer.toggleVisibility();
                        }
                    }
                }
            },
            showNextFlagsPercentages: {
                key: "settings-show-next-flags-percentages",
                default: true,
                selector: "#showNextFlagPercentageSettings",
                onChange: (val) => {
                    if (this.app.minimap.layer) {
                        if (val) {
                            this.app.minimap.layer.flags.forEach(flag => {
                                if (flag.isNext) flag.showPercentage();
                            });
                        } else {
                            this.app.minimap.layer.flags.forEach(flag => {
                                flag.percentageText?.removeFrom(this.app.minimap.layer.layerGroup).remove();
                            });
                        }
                    }
                }
            },
            showFlagsDistance: {
                key: "settings-show-flags-distance",
                default: true,
                selector: "#showFlagsDistanceSettings",
                onChange: (val) => {
                    if (this.app.minimap.layer) {
                        if (val) {
                            this.app.minimap.layer.polyline.showMeasurements({
                                minPixelDistance: 50,
                                scaling: this.app.minimap.mapToGameScale,
                            });
                        } else {
                            this.app.minimap.layer.polyline.hideMeasurements();
                        }
                    }
                }
            },
            showMapBorders: {
                key: "settings-show-map-borders",
                default: true,
                selector: "#showMapBordersSettings",
                onChange: (val) => {
                    if (this.app.minimap.layer.borders) {
                        this.app.minimap.layer.borders.setStyle({
                            opacity: 0,
                            fillOpacity: val ? 0.75 : 0
                        });
                    }
                }
            },
            showMainZones: {
                key: "settings-show-mainzones",
                default: true,
                selector: "#showMainZonesSettings",
                onChange: (val) => {
                    this.app.minimap.layer.mainZones.rectangles.forEach((rectangle) => {
                        rectangle.setStyle({
                            fillOpacity: val ? 0.1 : 0,
                            opacity: val ? 1 : 0
                        });
                    });
                }
            },
            showMainAssets: {
                key: "settings-show-mainassets",
                default: true,
                selector: "#showMainAssetsSettings",
                onChange: (val) => {
                    if (this.app.minimap.getZoom() > this.app.minimap.detailedZoomThreshold) {
                        this.app.minimap.layer.mainZones.assets.forEach(asset => {
                            asset.setOpacity(val ? 1 : 0);
                            if (val) {
                                this.app.minimap.layer.revealSpawns();
                            } else {
                                this.app.minimap.layer.hideSpawns();
                            }
                        });
                        this.app.minimap.layer.vehicleSpawners.forEach(spawn => {
                            if (val) spawn.show();
                            else spawn.hide();
                        });
                    }
                }
            },
        };
    }


    /**
     * Slider setting definitions
     * Values must match HTML input attributes
     */
    getSliderDefinitions() {
        return {
            fontSize: {
                key: "settings-font-size",
                min: 0.5,
                default: 3,
                max: 1.5,
                selector: "#fontSlider",
                ticksSelector: "#fontTicks",
                tickValues: [0.5, 1, 1.5],
                defaultTickIndex: 1,
                formatTick: (val) => `${val * 100}%`,
                onChange: () => this.app.changeFontSize()
            },
            markerSize: {
                key: "settings-marker-size",
                min: 0.5,
                default: 3,
                max: 1.5,
                selector: "#markerSlider",
                ticksSelector: "#markerTicks",
                tickValues: [0.5, 1, 1.5],
                defaultTickIndex: 1,
                formatTick: (val) => `${val * 100}%`,
                onChange: () => {
                    this.app.layer.lanes.forEach(lane => {
                        lane.clusters.forEach(cluster => {
                            cluster.updateMarker();
                        });
                    });

                    // this.app.minimap.activeTargetsMarkers.eachLayer((target) => { target.updateIcon(); });
                    // this.app.minimap.activeWeaponsMarkers.eachLayer((weapon) => { weapon.updateIcon(); });
                }
            },
            zoomSensitivity: {
                key: "settings-zoom-sensitivity",
                min: 0.5,
                default: 2,
                max: 1.5,
                selector: "#zoomSlider",
                ticksSelector: "#zoomTicks",
                tickValues: [0.5, 1, 1.5],
                defaultTickIndex: 1,
                formatTick: (val) => `${val * 100}%`,
                onChange: () => {
                    this.app.minimap.options.smoothSensitivity = this.zoomSensitivity;
                    this.app.minimap.options.wheelPxPerZoomLevel = 120 / this.zoomSensitivity;
                }
            },
            brightness: {
                key: "settings-brightness",
                min: 0.5,
                default: 1,
                max: 1.5,
                selector: "#brightnessSlider",
                ticksSelector: "#brightnessTicks",
                tickValues: [0.5, 1, 1.5],
                defaultTickIndex: 1,
                formatTick: (val) => `${val * 100}%`,
                onChange: () => this.applyMapFilter()
            },
            contrast: {
                key: "settings-contrast",
                min: 0.5,
                default: 1,
                max: 1.5,
                selector: "#contrastSlider",
                ticksSelector: "#contrastTicks",
                tickValues: [0.5, 1, 1.5],
                defaultTickIndex: 1,
                formatTick: (val) => `${val * 100}%`,
                onChange: () => this.applyMapFilter()
            }
        };
    }


    /**
     * Load all checkbox settings from localStorage
     */
    loadCheckboxes() {
        Object.entries(this.definitions).forEach(([name, def]) => {
            // Handle mouse-dependent settings
            if (def.requiresMouse && !this.app.hasMouse) {
                this[name] = false;
                const checkbox = def.selector && document.querySelector(def.selector);
                if (checkbox) {
                    checkbox.disabled = true;
                    checkbox.checked = false;
                }
                return;
            }

            const stored = localStorage.getItem(def.key);
            if (stored === null || isNaN(stored) || stored === "") {
                localStorage.setItem(def.key, def.default ? 1 : 0);
                this[name] = def.default;
            } else {
                this[name] = stored === "1" || stored === "true";
            }

            // Update checkbox state
            const checkbox = def.selector && document.querySelector(def.selector);
            if (checkbox) checkbox.checked = this[name];

            // Call onLoad if defined
            if (def.onLoad) {
                def.onLoad(this[name]);
            }
        });
    }


    /**
     * Load all slider settings from localStorage
     */
    loadSliders() {
        Object.entries(this.sliderDefinitions).forEach(([name, def]) => {
            const stored = localStorage.getItem(def.key);
            
            if (stored === null || isNaN(stored) || stored === "") {
                localStorage.setItem(def.key, def.default);
                this[name] = def.default;
            } else {
                this[name] = parseFloat(stored);
            }

            const slider = document.getElementById(def.selector.replace("#", ""));
            if (slider) {
                slider.value = this[name];
            }

            // Create tick marks
            this.createSliderTicks(def);
        });
    }

    /**
     * Create tick marks for a slider
     */
    createSliderTicks(def) {
        const ticks = document.getElementById(def.ticksSelector.replace("#", ""));
        if (!ticks) return;

        def.tickValues.forEach((val, index) => {
            const tick = document.createElement("div");
            tick.className = "tick";
            tick.setAttribute("data-value", def.formatTick(val));
            
            const percent = ((val - def.min) / (def.max - def.min)) * 100;
            tick.style.left = percent + "%";
            
            if (index === def.defaultTickIndex) {
                tick.classList.add("default-tick");
            }
            ticks.appendChild(tick);
        });
    }


    /**
     * Bind change events to all checkboxes
     */
    bindCheckboxes() {
        Object.entries(this.definitions).forEach(([name, def]) => {
            const checkbox = def.selector && document.querySelector(def.selector);
            if (!checkbox) return;

            checkbox.addEventListener("change", () => {
                this.set(name, checkbox.checked);
            });
        });
    }

    /**
     * Bind input events to all sliders
     */
    bindSliders() {
        Object.entries(this.sliderDefinitions).forEach(([name, def]) => {
            const slider = document.getElementById(def.selector.replace("#", ""));
            if (!slider) return;

            slider.oninput = () => {
                this[name] = parseFloat(slider.value);
                localStorage.setItem(def.key, this[name]);
                if (def.onChange) {
                    def.onChange(this[name]);
                }
            };
        });
    }

    /**
     * Bind click events to setting labels for toggle behavior
     */
    bindLabelClicks() {
        document.querySelectorAll(".toggleCheckbox").forEach((label) => {
            label.addEventListener("click", () => {
                const checkbox = label.closest("tr")?.querySelector("input[type='checkbox']");
                if (!checkbox || checkbox.disabled) return;
                checkbox.checked = !checkbox.checked;
                checkbox.dispatchEvent(new Event("change", { bubbles: true }));
            });
        });
    }


    /**
     * Apply initial state after loading (e.g., CSS filters, cursor, map mode)
     */
    applyInitialState() {
        // Load map mode from URL
        const currentUrl = new URL(window.location);
        const mapMode = currentUrl.searchParams.get("type");

        // Only plain names (eg: topomap) can match a button, anything else falls back to basemap
        const modeButtons = /^[\w-]+$/.test(mapMode ?? "") ? document.querySelectorAll(`.btn-${mapMode}`) : [];
        if (modeButtons.length) {
            modeButtons.forEach((btn) => btn.classList.add("active"));
        } else {
            // Default to basemap button
            document.querySelectorAll(".btn-basemap").forEach((btn) => btn.classList.add("active"));
        }

        // Apply map filter
        this.applyMapFilter();

        // Apply cursor setting
        document.getElementById("map").style.cursor = this.cursor ? "default" : "crosshair";

    }

    /**
     * Apply brightness and contrast filter to map
     */
    applyMapFilter() {
        const brightness = this.brightness * 100;
        const contrast = this.contrast * 100;
        document.getElementById("map").style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    }

    /**
     * Bind menu button events (footer menu open/close, help dialog)
     */
    bindMenuButtons() {
        // Open/close footer menu
        
    }

    /**
     * Set a setting value and trigger side effects
     * @param {string} name - Setting name
     * @param {*} value - New value
     */
    set(name, value) {
        const def = this.definitions[name] || this.sliderDefinitions[name];
        if (!def) {
            console.warn(`Unknown setting: ${name}`);
            return;
        }

        this[name] = value;
        localStorage.setItem(def.key, +value);

        if (def.onChange) {
            def.onChange(value);
        }
    }

    /**
     * Get a setting value
     * @param {string} name - Setting name
     * @returns {*} Setting value
     */
    get(name) {
        return this[name];
    }
}
