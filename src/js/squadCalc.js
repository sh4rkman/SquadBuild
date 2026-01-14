import { MAPS, initMapsProperties } from "./data/maps.js";
import { squadMinimap } from "./squadMinimap.js";
import { loadLanguage } from "./i18n/i18n.js";
import SquadSettings from "./squadSettings.js";
import packageInfo from "../../package.json";
import i18next from "i18next";
import SquadCustomLayer from "./squadCustomLayer.js";
import "./menu.js";
import VerticalMenu from "./menu.js";
import LZString from "lz-string";

/**
 * Main class for SquadCalc
 * @classdesc Holds all the main functions
 */
export default class SquadCalc {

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
        this.MAP_SELECTOR = $(".dropbtn");
        this.session = false;
        this.version = packageInfo.version;
        const menusContainer = document.getElementById("menusContainer");
        this.menu = new VerticalMenu(menusContainer);
    }

    init() {

        initMapsProperties();
        this.userSettings.init();
        this.loadMapSelector();
        this.loadMinimap();
        this.loadUI();
        this.loadTheme();
        loadLanguage(this.supportedLanguages);
        this.layer = new SquadCustomLayer(this.minimap);
        this.loadMapStateFromURL();
        console.log(`SquadLayerCreator v${this.version} Loaded!`);
    }

    /**
     * Load the maps to the menu
     */
    loadMapSelector() {

        // Initiate Maps&Layers Dropdown
        this.MAP_SELECTOR.select2();
        
        // Load maps 
        MAPS.forEach((map, i) => {
            this.MAP_SELECTOR.append(`<option data-i18n="maps:${map.name}" value="${i}"></option>`);
        });        

        // Add event listener
        this.MAP_SELECTOR.on("change", (event) => {

            // Update the minimap with the selected map
            this.minimap.activeMap = MAPS.find((_, index) => index == event.target.value);
            this.minimap.clear(); 
            this.minimap.draw();

            // Broadcast the map change to the session if needed
            const broadcast = event.broadcast ?? true;

            // Update the URL
            if (broadcast) {
                this.updateUrlParams({ map: this.minimap.activeMap.name, layer: null });
            } else {
                this.updateUrlParams({ map: this.minimap.activeMap.name });
            }
            
            if (broadcast && this.session.ws && this.session.ws.readyState === WebSocket.OPEN) {
                this.session.ws.send(
                    JSON.stringify({
                        type: "UPDATE_MAP",
                        activeMap: this.MAP_SELECTOR.val(),
                    })
                );
                console.debug(`Sent map update for map #${this.MAP_SELECTOR.val()}`);
            }
        });

    }


    /**
     * Retrieve some CSS variable so it can be used in plain JS
     */
    loadTheme() {
        this.mainColor = getComputedStyle(document.documentElement).getPropertyValue("--main-color").trim();
    }

    loadMinimap(){
        const currentUrl = new URL(window.location.href);
        let mapIndex;

        // try to retrieve map from URL
        if (currentUrl.searchParams.has("map")) {
            const urlMapName = currentUrl.searchParams.get("map").toLowerCase();
            mapIndex = MAPS.findIndex(map => map.name.toLowerCase() === urlMapName);
            if (mapIndex === -1) { 
                // user entered garbage, pick a random map & clean the url
                mapIndex = Math.floor(Math.random() * MAPS.length); 
                this.updateUrlParams({ layer: null });
            }
        } 
        else { 
            // mapIndex = Math.floor(Math.random() * MAPS.length); // pick a random map
            mapIndex = 0; // New Basrah
        }
        
        this.MAP_SELECTOR.val(mapIndex);
        this.minimap = new squadMinimap("map", this.MAPSIZE, MAPS[mapIndex]);
        this.minimap.draw();

        // Update the URL & Layer
        this.updateUrlParams({ map: this.minimap.activeMap.name });

    }


    closeMenu() {
        $("#footerButtons").removeClass("expanded");
        $(".fab4").html("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 448 512\"><path d=\"M0 96C0 78.3 14.3 64 32 64l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128C14.3 128 0 113.7 0 96zM0 256c0-17.7 14.3-32 32-32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 288c-17.7 0-32-14.3-32-32zM448 416c0 17.7-14.3 32-32 32L32 448c-17.7 0-32-14.3-32-32s14.3-32 32-32l384 0c17.7 0 32 14.3 32 32z\"/></svg>");
    }


    loadUI(){

        const flagInformation = document.querySelector("#flagInformation");
        const mainInformation = document.querySelector("#mainInformation");
        const helpDialog = document.querySelector("#helpDialog");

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

                } catch (err) {
                    console.debug("Not valid JSON", err);
                    this.openToast("error", "fileNotSupported", "");
                }
            };
          
            reader.readAsText(file);
        });

        $(".btn-delete").on("click", () => {
            this.minimap.deleteTargets();
            this.minimap.deleteMarkers();
            this.minimap.deleteArrows();
            this.minimap.deleteRectangles();
            this.minimap.deleteCircles();
            this.minimap.deletePolylines();
        });

        $("#download").on("click", () => {
            this.saveMapStateToFile();
        });

        $("#save").on("click", () => {
            this.saveMapStatetoURL();
        });

        $("#verify").on("click", () => {
            this.layer.verify();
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
            let i18nText;

            clearTimeout(countdown);
        
            // Reset timer animation by forcing reflow
            const timer = document.querySelector("#timer");
            timer.classList.remove("timer-animation");
            void timer.offsetWidth; // Trigger reflow
            timer.classList.add("timer-animation");
        
            toast.classList = [type];
            toast.style.animation = "open 0.3s cubic-bezier(.47,.02,.44,2) forwards";

            if (text === "" || text === null) i18nText = "";
            else i18nText = `toast.${text}`;
        
            toast.querySelector("h4").innerHTML = i18next.t(`toast.${title}`);
            toast.querySelector("p").innerHTML = i18next.t(i18nText);
        
            // Start a new countdown
            countdown = setTimeout(() => {
                closeToast();
            }, 5000);
        };

        // Global click listener for toast
        document.querySelector("#toast").addEventListener("click", (event) => {
            const toast = document.querySelector("#toast");
            const title = toast.querySelector("h4").getAttribute("data-i18n");  // Get data-i18n attribute
            
            // close current toast
            closeToast();

            if (title === "tooltips:sessionCreated" && event.target.tagName !== "BUTTON") {
                const url = new URL(window.location.href);
                const map = url.searchParams.get("map");
                const session = url.searchParams.get("session");
        
                const params = new URLSearchParams();
                if (map) params.set("map", map);
                if (session) params.set("session", session);
                const newUrl = `${url.origin}/?${params.toString()}`;
                navigator.clipboard.writeText(newUrl);
                this.openToast("success", "copied", "");
            }
        });
      
        flagInformation.addEventListener("close", function(){
            
            // Remove listeners when closing weapon information to avoid stacking
            $("input[type=radio][name=angleChoice]").off();
            $(".heightPadding input").off();
        });
        
        $("#canvasControls button").on("click", (event) => {
            if ($(event.currentTarget).hasClass("active")){ return;}
            $("#canvasControls > .active").first().removeClass("active");
            $(event.currentTarget).addClass("active");
            $(".sim.active").removeClass("active");
            $("#"+$(event.currentTarget).val()).addClass("active");
        });

        $("#settingsControls button").on("click", (event) => {
            if ($(event.currentTarget).hasClass("active")){ return;}
            $("#settingsControls > .active").first().removeClass("active");
            $(event.currentTarget).addClass("active");
            $(".panel.active").removeClass("active");
            $("#"+$(event.currentTarget).val()).addClass("active");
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
            $("#loaderLogo").fadeOut("slow", function() {
                $("#loader").fadeOut("fast");
            });
        }, 1300);
    }

    /**
     * Calculate heights for a given LatLng Point
     * @param {LatLng} [latlng] - LatLng Point
     * @returns {integer} - height in meters
     */
    switchUI(){
        
        const newSvg = $("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 576 512'><path d='M384 476.1L192 421.2l0-385.3L384 90.8l0 385.3zm32-1.2l0-386.5L543.1 37.5c15.8-6.3 32.9 5.3 32.9 22.3l0 334.8c0 9.8-6 18.6-15.1 22.3L416 474.8zM15.1 95.1L160 37.2l0 386.5L32.9 474.5C17.1 480.8 0 469.2 0 452.2L0 117.4c0-9.8 6-18.6 15.1-22.3z'/></svg>");
        $(".fab1").empty().append(newSvg);

        if (this.ui == 0) {
            this.loadMapUIMode();
            if (this.minimap.hasMarkers()) $(".btn-delete, .btn-undo").show();
            return;
        }

        $("main").addClass("hidden");
        $("#classic_ui").removeClass("hidden");
        $("header").removeClass("ui");
        //$(".btn-delete").hide();
        //$(".btn-undo").hide();
        $("#mapLayerMenu").hide();
        this.ui = 0;
        localStorage.setItem("data-ui", 0);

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
        $("#classic_ui").addClass("hidden");
        $("main").removeClass("hidden");
        $("header").addClass("ui");

        const LEGACYICONSVG = $("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 512'><path d='M32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l576 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 32zm0 384c-17.7 0-32 14.3-32 32s14.3 32 32 32l576 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 416zM7 167c-9.4 9.4-9.4 24.6 0 33.9l55 55L7 311c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l55-55 55 55c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-55-55 55-55c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-55 55L41 167c-9.4-9.4-24.6-9.4-33.9 0zM265 167c-9.4-9.4-24.6-9.4-33.9 0s-9.4 24.6 0 33.9l55 55-55 55c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l55-55 55 55c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-55-55 55-55c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-55 55-55-55zM455 167c-9.4 9.4-9.4 24.6 0 33.9l55 55-55 55c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l55-55 55 55c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-55-55 55-55c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-55 55-55-55c-9.4-9.4-24.6-9.4-33.9 0z'/></svg>");
        $(".fab1").empty().append(LEGACYICONSVG);

        $("#mapLayerMenu").show();
        this.ui = 1;
        //this.line.hide("none");
        localStorage.setItem("data-ui", 1);
        this.minimap.invalidateSize();
    }

    getAppState() {
        const SCALE = this.minimap.mapToGameScale;
        const lanes = [];

        const borders = [];
        this.layer.borders.bounds.forEach(bound => { borders.push(bound._latlng); });
        borders.push(this.layer.borders.bounds[0]._latlng);

        const metadata = {
            "created": new Date().toISOString(),
            "squadcalcBuilderVersion": this.version,
        };

        const activeMap = {
            "id": this.MAP_SELECTOR.val(),
            "name": this.minimap.activeMap.name
        };

        const protectionZone1 = {
            "type": this.layer.main1.protectionZone.type
        };

        if (this.layer.main1.protectionZone.type === "circle") {
            protectionZone1.radius = this.layer.main1.protectionZone.radius;
        } else if (this.layer.main1.protectionZone.type === "rectangle") {
            protectionZone1.size = {
                "x": this.layer.main1.protectionZone.sizeX,
                "y": this.layer.main1.protectionZone.sizeY
            };
            protectionZone1.rotation = this.layer.main1.protectionZone.rotation;
        }
        protectionZone1.noDeployRadius = this.layer.main1.protectionZone.noDeployRadius;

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
            protectionZone2.radius = this.layer.main2.protectionZone.radius;
        } else if (this.layer.main2.protectionZone.type === "rectangle") {
            protectionZone2.size = {
                "x": this.layer.main2.protectionZone.sizeX,
                "y": this.layer.main2.protectionZone.sizeY
            };
            protectionZone2.rotation = this.layer.main2.protectionZone.rotation;
        }
        protectionZone2.noDeployRadius = this.layer.main2.protectionZone.noDeployRadius;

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
                            "radius": flag.capZone.radius
                        };
                    } else if (flag.capZone.type === "rectangle") {
                        flagData.capZone = {
                            "type": flag.capZone.type,
                            "size": {
                                "x": flag.capZone.rectX,
                                "y": flag.capZone.rectY
                            },
                            "rotation": flag.capZone.rotation
                        };
                    } else {
                        flagData.capZone = {
                            "type": flag.capZone.type,
                            "size": {
                                "x": flag.capZone.capsX,
                                "y": flag.capZone.capsY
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
        
        return { activeMap, borders, mains, lanes, metadata};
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
        this.openToast("success", "mapSaved", "dragToImport");
    }


    saveMapStatetoURL() {
        const data = this.getAppState();
        const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(data));

        const url = new URL(window.location.origin + window.location.pathname);
        url.searchParams.set("data", compressed);
        const text = url.toString();

        // Modern API
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text)
                .then(() => {
                    this.openToast("success", "copied", "");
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
            this.openToast("success", "copied", "");
        } catch {
            this.openToast("error", "copyFailed", "");
        }

        document.body.removeChild(textarea);
    }


    loadMapStateFromURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const compressed = urlParams.get("data");
        
        if (!compressed) return;
        
        try {
            const decompressed = LZString.decompressFromEncodedURIComponent(compressed);
            const data = JSON.parse(decompressed);
            
            // Restore your state here
            console.log("Loaded data:", data);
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

    
    /**
     * Updates the URL search parameters by applying the provided updates.
     *
     * This function reads the current URL's search parameters and applies the given key-value updates:
     * - If a value is not null or undefined, the corresponding parameter gets added or updated.
     * - If a value is null or undefined, the parameter is removed.
     *
     * After updating, the function reorganizes the parameters based on a defined order 
     * (["map", "layer", "type", "session"]) to ensure consistency.
     *
     * @param {Object} updates - An object with keys and values to update in the URL. 
     * For example: { map: "newMap", session: "abc123", layer: null }
     */
    updateUrlParams(updates = {}) {
        const urlParams = new URLSearchParams(window.location.search);

        // Apply updates (add or update parameters)
        for (const [key, value] of Object.entries(updates)) {
            if (value !== null && value !== undefined) {
                urlParams.set(key, value);
                
            } else {
                urlParams.delete(key);
            }
        }
       
        // Create a new URLSearchParams object for the sorted parameters
        const sortedParams = new URLSearchParams();

        // Add parameters in the order defined by paramOrder
        ["map", "layer", "type", "session"].forEach((param) => {
            if (urlParams.has(param)) {
                sortedParams.set(param, urlParams.get(param));
                urlParams.delete(param);
            }
        });

        // Add any remaining parameters
        for (const [key, value] of urlParams.entries()) sortedParams.set(key, value);

        // Construct the new URL
        const newUrl = `${window.location.pathname}?${sortedParams.toString()}`;
        window.history.replaceState({}, "", newUrl);
    }
    

    loadData(data){
        
        // MAP
        $(".dropbtn").val(data.activeMap.id).trigger($.Event("change", { broadcast: true }));

        // MAINS
        let main1LatLng = {lat: -data.mains[0].position.x * this.minimap.gameToMapScale, lng: data.mains[0].position.y* this.minimap.gameToMapScale};
        let main2LatLng = {lat: -data.mains[1].position.x * this.minimap.gameToMapScale, lng: data.mains[1].position.y* this.minimap.gameToMapScale};
        this.layer.main1.setLatlng(main1LatLng);
        this.layer.main1.protectionZone.setType(data.mains[0].protectionZone.type);
        this.layer.main1.protectionZone.setRadius(data.mains[0].protectionZone.radius || 250);
        this.layer.main1.protectionZone.setNoDeployRadius(data.mains[0].protectionZone.noDeployRadius || 100);
        this.layer.main1.protectionZone.setRectX(data.mains[0].protectionZone.size?.x || 100);
        this.layer.main1.protectionZone.setRectY(data.mains[0].protectionZone.size?.y || 80);
        this.layer.main1.protectionZone.setRotation(data.mains[0].protectionZone.rotation || 0);
        this.layer.main1.protectionZone.hide();
        this.layer.main2.setLatlng(main2LatLng);
        this.layer.main2.protectionZone.setType(data.mains[1].protectionZone.type);
        this.layer.main2.protectionZone.setRadius(data.mains[1].protectionZone.radius || 100);
        this.layer.main2.protectionZone.setNoDeployRadius(data.mains[1].protectionZone.noDeployRadius || 100);
        this.layer.main2.protectionZone.setRectX(data.mains[1].protectionZone.size?.x || 100);
        this.layer.main2.protectionZone.setRectY(data.mains[1].protectionZone.size?.y || 80);
        this.layer.main2.protectionZone.setRotation(data.mains[1].protectionZone.rotation || 0);
        this.layer.main2.protectionZone.hide();

        // LANE-LOADING
        data.lanes?.forEach(lane => {
            let container = this.menu.addLane();

            // CLUSTER-LOADING
            lane.clusters?.forEach(cluster => {
                if (cluster.id == 0 || cluster.id == lane.clusters.length-1) return;
                this.menu.addCluster(container);
                let latlng = {lat: -cluster.position.x * this.minimap.gameToMapScale, lng: cluster.position.y * this.minimap.gameToMapScale};
                this.layer.lanes[lane.id-1].clusters[cluster.id-1].setLatlng(latlng);

                // FLAG-LOADING
                cluster.flags?.forEach(flag => {
                    const menuItemWrapper = container.querySelector(`[data-item-id="${cluster.id-1}"]`);
                    const addSubflagBtn = menuItemWrapper?.querySelector(".add-subflag-btn");
                    this.menu.addFlag(addSubflagBtn);
                    let latlng = {lat: -flag.position.x * this.minimap.gameToMapScale, lng: flag.position.y * this.minimap.gameToMapScale};
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].setLatLng(latlng, true);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].setName(flag.name);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setType(flag.capZone.type);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setRadius(flag.capZone.radius || 50);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setRectX(flag.capZone.size?.x || 50);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setRectY(flag.capZone.size?.y || 40);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setCapsX(flag.capZone.size?.x || 50);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setCapsY(flag.capZone.size?.y || 40);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setRotation(flag.capZone.rotation || 0);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.setCapsRotation(flag.capZone.rotation || 0);
                    this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].capZone.hide();

                });
            });
        });

        // Now that everything is created, we can link flags from different lanes
        data.lanes?.forEach(lane => {
            lane.clusters?.forEach(cluster => {
                cluster.flags?.forEach(flag => {
                    if (flag.linkedCluster){
                        this.layer.lanes[lane.id-1].clusters[cluster.id-1].flags[flag.id].linkTo(
                            flag.linkedCluster.lane, flag.linkedCluster.cluster
                        );
                    }
                });
            });
        });

        // Load the borders
        this.layer.createBorders();
        this.layer.borders.bounds.forEach((bound, i) => {
            bound.moveTo({lat: data.borders[i].lat, lng: data.borders[i].lng});
        });

    }

}
