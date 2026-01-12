import {ImageOverlay, Map, CRS, SVG, Util, LayerGroup, Popup, LatLngBounds, LatLng, Browser } from "leaflet";
import { App } from "../app.js";
import { explode } from "./animations.js";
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
export const squadMinimap = Map.extend({

    /**
     * Initialize Map
     * @param {HTMLElement} [id] - id of the map in the HTML
     * @param {Number} [pixelSize] - Size in pixel of the tiles
     * @param {Object} [defaultMap] - squad map to initialize
     * @param {Array} [options]
     */
    initialize: function (id, pixelSize, defaultMap, options) {

        let customOptions = {
            attributionControl: false,
            boxZoom: true,
            center: [-pixelSize/2, pixelSize/2],
            closePopupOnClick: false,
            crs: CRS.Simple,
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

        Util.setOptions(this, customOptions);
        Map.prototype.initialize.call(this, id, options);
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

        
        if (!Browser.mobile) {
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

        if (App.userSettings.keypadUnderCursor && App.hasMouse){
            this.on("pointermove", this._handleMouseMove, this);
            this.on("pointerout", this._handleMouseOut, this);
        }


        this.drawing = false;
        this.drawingMode = false;
        this.currentLine = null;
        this.points = [];

    },


    /**
     * Initiate Heightmap & Grid then load layer
     */
    draw: function(){

        this.gameToMapScale = this.pixelSize / this.activeMap.size;
        this.gameToMapScaleY = this.pixelSize / this.activeMap.sizeY;
        this.mapToGameScale = this.activeMap.size / this.pixelSize;
        this.detailedZoomThreshold = ( 1+ (this.activeMap.size / 7000) ) * 0.8;
       
        // load map
        this.changeLayer(true);

        // Create Mains
        if (App.layer) App.layer.createMains();
    },


    /**
     * remove existing layer and replace it
     */
    changeLayer: function(changemap = false) {
        const OLDLAYER = this.activeLayer;

        // Show spinner
        this.spin(true, this.spinOptions);

        let imagePath = `${this.activeMap.mapURL}basemap`;

        // Use ImageOverlay for standard images
        imagePath = `${process.env.API_URL}${imagePath}.webp`;
        this.activeLayer = new ImageOverlay(imagePath, this.imageBounds);
        this.activeLayer.addTo(this.layerGroup);
        $(this.activeLayer.getElement()).css("opacity", 0);
        
        this.activeLayer.once("load", () => {
            // Animate the opacity of the new layer
            $(this.activeLayer.getElement()).fadeTo(700, 1, () => {
                if (OLDLAYER) OLDLAYER.remove();
                this.spin(false);
            });
        });

        this.activeLayer.once("error", (e) => {
            console.error("Error loading", e.sourceTarget._url);
            if (OLDLAYER) OLDLAYER.remove();
            this.spin(false);
        });

    },


    /**
     * Force the Browser to decode of the current map image
     * Hack for Chrome lag when first zooming inside a 4k image
     */
    decode: function(){
        const IMG = new Image();
        IMG.src = this.activeLayer._url;
        IMG.decode();
    },


    /**
     * Reset map by clearing every Markers/Layers
     */
    clear: function(){
        // Clear Every existing Markers
        this.layerGroup.clearLayers();
        App.menu.clear();

        // Reset map view
        this.setView([-this.pixelSize/2, this.pixelSize/2], 2);
    },


    /**
     * Map onClick event handler
     * If in Session, create a visual ping and send it to the session
     * @param {event} event
     */
    _handleclick: function(event) {},

    
    /**
     * Right-Click
     * Place a new WeaponMarker / Open ContextMenu
     */
    _handleContextMenu: function() {},


    /**
     * Double-Click
     * Create a new target, or weapon is none exists
     */
    _handleDoubleClick: function () {},


    /**
     * Mouse-Out of minimap
     * Hide mouse keypad popup when leaving map
     */
    _handleMouseOut: function() {},


    /**
     * Display and update hovered keypad under cursor
     */
    _handleMouseMove: function () {},


    /**
     * map zoomend event handler
     */
    _handleZoom: function() {},

});