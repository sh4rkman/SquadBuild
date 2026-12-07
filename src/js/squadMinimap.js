import {ImageOverlay, Icon, Map, SimpleCRS, SVG, LatLng, LayerGroup, Popup, LatLngBounds } from "leaflet";
import { App } from "../app.js";
import { isMobile } from "./device.js";
import { fadeTo } from "./fade.js";
import squadContextMenu from "./squadContextMenu.js";
import { squadStratMarker } from "./squadMarker.js";
import "./libs/leaflet-smoothWheelZoom.js";
import "tippy.js/dist/tippy.css";
import "./libs/leaflet-spin.js";
import "./libs/leaflet-imageoverlay-rotated.js";


/**
 * Squad Minimap
 * Custom Leaflet Map for Squad, managing basemaps, mouse behaviours, and more
 * @extends {Map} - Leaflet Map
 * @class squadMinimap
 */
export class squadMinimap extends Map {

    /**
     * Initialize Map
     * @param {HTMLElement} [id] - id of the map in the HTML
     * @param {Number} [pixelSize] - Size in pixel of the tiles
     * @param {Object} [defaultMap] - squad map to initialize
     * @param {Array} [options]
     */
    constructor(id, pixelSize, defaultMap, options) {

        let customOptions = {
            attributionControl: false,
            boxZoom: true,
            center: [-pixelSize/2, pixelSize/2],
            closePopupOnClick: false,
            crs: SimpleCRS,
            doubleClickZoom: false,
            maxZoom: 8,
            minZoom: 1,
            renderer: new SVG({ padding: 3}),
            zoom: 2,
            zoomControl: false,
            zoomSnap: 0,
            smoothSensitivity: App.userSettings.zoomSensitivity,
            scrollWheelZoom: App.userSettings.smoothMap,
            smoothWheelZoom: !App.userSettings.smoothMap,
            wheelPxPerZoomLevel: 120 / App.userSettings.zoomSensitivity,
            inertia: App.userSettings.smoothMap,
            zoomAnimation: App.userSettings.smoothMap,
        };

        // Options passed by the caller still win over these defaults
        super(id, { ...customOptions, ...options });
        this.activeMap = defaultMap;
        this.pixelSize = pixelSize;
        this.imageBounds = new LatLngBounds({lat: 0, lng:0}, {lat: -this.pixelSize, lng: this.pixelSize});
        this.spinOptions = {color: "white", scale: 1.5, width: 5, shadow: "5px 5px 5px transparent"};
        this.activeArrows = [];
        this.activeRectangles = [];
        this.activeCircles = [];
        this.activePolylines = [];
        this.layerGroup = new LayerGroup().addTo(this);
        this.history = [];
        this.squadMarkers = [];
        this.contextMenu = new squadContextMenu();
        this.mouseLocationPopup = new Popup({
            closeButton: false,
            className: "kpPopup",
            autoClose: false,
            closeOnEscapeKey: false,
            offset: [0, 75],
            autoPan: false,
            closeOnClick: false,
            interactive: false,
        });

        
        if (!isMobile) {
            // On desktop create markers with a double click
            this.on("click", function(e) { this._handleclick(e); });
            this.on("dblclick", function(e) { this._handleDoubleClick(e); });
        } else {
            // On mobile just use single click
            this.on("click", function(e) { this._handleDoubleClick(e);});
            this.on("dblclick", function() { return false; });
        }

        this.on("contextmenu", this._handleContextMenu, this);
        this.on("zoomend", this._handleZoom, this);

        this.currentLine = null;
        this.points = [];

    }


    /**
     * Initiate Heightmap then load layer
     */
    draw() {

        this.gameToMapScale = this.pixelSize / this.activeMap.size;
        this.gameToMapScaleY = this.pixelSize / this.activeMap.sizeY;
        this.mapToGameScale = this.activeMap.size / this.pixelSize;
        this.detailedZoomThreshold = ( 3 + (this.activeMap.size / 7000) * 0.8);

        // Some maps only ship a basemap - disable the other layer buttons
        // and fall back to basemap visually (URL type param is left untouched)
        const singleLayer = this.activeMap.singleLayer === true;
        document.querySelectorAll(".btn-topomap, .btn-terrainmap").forEach((btn) => { btn.disabled = singleLayer; });
        if (singleLayer) {
            document.querySelectorAll("#mapLayerMenu .layers").forEach((btn) => btn.classList.remove("active"));
            document.querySelectorAll(".btn-basemap").forEach((btn) => btn.classList.add("active"));
        }

        // load map
        this.changeLayer(true);

        // Create Mains/borders
        if (App.layer) {
            App.layer.createMains();
            App.layer.createBorders();
        }
    }


    /**
     * remove existing layer and replace it
     */
    changeLayer() {
        const OLDLAYER = this.activeLayer;
        const LAYERMODE = document.querySelector("#mapLayerMenu .active")?.getAttribute("value");

        // Show spinner
        this.spin(true, this.spinOptions);

        let imagePath = `${this.activeMap.mapURL}`;
        imagePath = `${imagePath}${this.activeMap.singleLayer ? "basemap" : LAYERMODE}`;

        // Use ImageOverlay for standard images
        imagePath = `${process.env.API_URL}${imagePath}.webp`;
        this.activeLayer = new ImageOverlay(imagePath, this.imageBounds);
        this.activeLayer.addTo(this.layerGroup);
        this.activeLayer.getElement().style.opacity = 0;
        
        this.activeLayer.once("load", () => {
            // Animate the opacity of the new layer
            fadeTo(this.activeLayer.getElement(), 700, 1).then(() => {
                if (OLDLAYER) OLDLAYER.remove();
                this.spin(false);
            });
        });

        this.activeLayer.once("error", (e) => {
            console.error("Error loading", e.sourceTarget._url);
            if (OLDLAYER) OLDLAYER.remove();
            this.spin(false);
        });

    }


    /**
     * Force the Browser to decode of the current map image
     * Hack for Chrome lag when first zooming inside a 4k image
     */
    decode() {
        const IMG = new Image();
        IMG.src = this.activeLayer._url;
        IMG.decode();
    }


    /**
     * Reset map by clearing every Markers/Layers
     */
    clear() {
        // Clear Every existing Markers
        this.layerGroup.clearLayers();
        this.squadMarkers = [];
        App.menu.clear();

        // Reset map view
        this.setView([-this.pixelSize/2, this.pixelSize/2], 2);
    }


    /**
     * Force a given event to stay inside the map bounds
     * @param {event} [event] - event
     * @returns {event} - same event with corrected Latlng 
     */
    keepOnMap(event, ring) {
        const latlng = event.latlng;

        // Even is inside the authorized zone, return as if
        if (this._pointInPolygon(latlng, App.layer.borders.polygon, ring)) return event;

        // Else find the closest point
        const closest = this._closestPointOnPolygon(latlng, App.layer.borders.polygon, ring);
        event.latlng = closest;
        return event;
    }




    _pointInPolygon(latlng, polygon, ring) {
        const rings = polygon.getLatLngs()[ring];
        const x = latlng.lng;
        const y = latlng.lat;

        let inside = false;
        for (let i = 0, j = rings.length - 1; i < rings.length; j = i++) {
            const xi = rings[i].lng, yi = rings[i].lat;
            const xj = rings[j].lng, yj = rings[j].lat;
            const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }


    _closestPointOnPolygon(latlng, polygon, ring) {
        const rings = polygon.getLatLngs()[ring];
        let minDist = Infinity;
        let closest = latlng;

        for (let i = 0; i < rings.length; i++) {
            const a = rings[i];
            const b = rings[(i + 1) % rings.length];
            const p = this._closestPointOnSegment(latlng, a, b);
            const d = this._sqDist(latlng, p);
            if (d < minDist) {
                minDist = d;
                closest = p;
            }
        }

        return closest;
    }


    _closestPointOnSegment(p, a, b) {
        const ax = a.lng, ay = a.lat;
        const bx = b.lng, by = b.lat;
        const px = p.lng, py = p.lat;
        const dx = bx - ax;
        const dy = by - ay;

        if (dx === 0 && dy === 0) return a;
        const t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
        const clamped = Math.max(0, Math.min(1, t));

        return new LatLng(
            ay + clamped * dy,
            ax + clamped * dx
        );
    }

    _sqDist(a, b) {
        const dx = a.lng - b.lng;
        const dy = a.lat - b.lat;
        return dx * dx + dy * dy;
    }



    createMarker(latlng, team, category, icon, uid = false) {
        let markerOptions = { icon: "", circlesOnHover: false, team: team, category: category, icontype: icon, uid: uid };
        let markerSizeSetting = App.userSettings.markerSize;
        let iconSizeValue = 20 + (markerSizeSetting - 1) * 5;
        let iconSize = [iconSizeValue, iconSizeValue];

        if (icon === "deployable_hab") {
            icon = "mainspawn.webp";
            iconSize = [iconSizeValue * 1.2, iconSizeValue * 1.2];
        } else if (icon === "deployable_ammocrate") {
            icon = "deployable_ammocrate.svg";
            iconSize = [iconSizeValue * 0.85, iconSizeValue * 0.85];
        } else if (icon === "deployable_repairstation") {
            icon = "deployable_repairstation.svg";
        } else if (icon === "deployable_helipad") {
            icon = "deployable_helipad.svg";
        }
        
        markerOptions.icon = new Icon({
            iconUrl: `/${icon}`,
            iconSize: iconSize,
            iconAnchor: [iconSize[0]/2, iconSize[1]/2],
            className: "deployables",
        });
        
        // Create marker and close context menu
        let marker = new squadStratMarker(latlng, markerOptions, this).addTo(this.layerGroup);
        this.squadMarkers.push(marker);

        return marker;
    }




    /**
     * Map onClick event handler
     * If in Session, create a visual ping and send it to the session
     * @param {event} event
     */
    _handleclick() {}

    
    /**
     * Right-Click
     * Place a new WeaponMarker / Open ContextMenu
     */
    _handleContextMenu(event) {
        if (!this.imageBounds.contains(event.latlng)) return 1;
        this.contextMenu.open(event);
    }


    /**
     * Double-Click
     * Create a new target, or weapon is none exists
     */
    _handleDoubleClick() {}


    /**
     * Mouse-Out of minimap
     * Hide mouse keypad popup when leaving map
     */
    _handleMouseOut() {}


    /**
     * Display and update hovered keypad under cursor
     */
    _handleMouseMove() {}


    /**
     * map zoomend event handler
     */
    _handleZoom() {

        // Toggle capzones and main assets visibility according the zoom level
        if (this.getZoom() > this.detailedZoomThreshold){
            this.squadMarkers.forEach(marker => marker.show());
        } else {
            this.squadMarkers.forEach(marker => marker.hide());
        }

    }

}