import { App } from "../app.js";
import { Icon, Marker } from "leaflet";

/*
 * Global Squad Marker Class 
*/
export class squadMarker extends Marker {

    static defaultOptions = {
        draggable: true,
        riseOnHover: true,
        keyboard: false,
        animate: true,
    };

    // Constructor
    constructor(latlng, options, map) {
        super(latlng, options);
        this.map = map;

        this.on("dragstart", this._handleDragStart, this);
        this.on("dragend", this._handleDragEnd, this);
    }


    /**
     * Force a given event to stay inside the map bounds
     * @param {event} [event] - event
     * @returns {event} - same event with corrected Latlng 
     */
    keepOnMap(event) {
        if (event.latlng.lng > this.map.pixelSize) {event.latlng.lng = this.map.pixelSize;}
        if (event.latlng.lat < -this.map.pixelSize) {event.latlng.lat = -this.map.pixelSize;}
        if (event.latlng.lng < 0) {event.latlng.lng = 0;}
        if (event.latlng.lat > 0) {event.latlng.lat = 0;}
        return event;
    }

}

export class squadStratMarker extends squadMarker {

    constructor(latlng, options, map) {

        super(latlng, options, map);

        this.team = options.team;
        this.category = options.category;
        this.icontype = options.icontype;
        this.options2 = options;
        this.altHeldOnDragStart = false;

        // Custom events handlers
        this.on("drag", this._handleDrag, this);
        this.on("dragStart", this._handleDragStart, this);
        this.on("dragEnd", this._handleDragEnd, this);
        this.on("pointerover", this._handleMouseOver, this);
        this.on("pointerout", this._handleMouseOut, this);
        this.on("click", this._handleClick, this);
        this.on("dblclick", this._handleDblclick, this);
        this.on("contextmenu", this._handleContextMenu, this);
        this.on("pointerdown", this._handlePointerDown, this);
    }


    updateIconSize() {
        const markerSizeSetting = App.userSettings.markerSize;
        let iconSizeValue = 20 + (markerSizeSetting - 1) * 5;
        if (this.icontype === "deployable_hab")  iconSizeValue *= 1.2;

        const newIcon = new Icon({
            iconUrl: this.options2.icon.options.iconUrl,
            iconSize: [iconSizeValue, iconSizeValue],
            iconAnchor: [iconSizeValue / 2, iconSizeValue / 2],
            className: this.options2.iconClassName || "",
        });
        this.setIcon(newIcon);
    }

    // Catch this events so user can't place a target by mistake while trying move the strat marker
    _handleClick() {}
    _handleDblclick() {}

    
    // Detect if Alt key was held on drag start
    // Passed to _handleDragStart to create a copy of the marker
    _handlePointerDown(e) {
        this.altHeldOnDragStart = e.originalEvent.altKey;
    }


    hide() {
        if (this.icontype === "deployable_hab") return;
        this.setOpacity(0);
    }

    show() {
        this.setOpacity(1);
    }

    /**
     * Remove the contextmenu marker and every object tied
     * @param {this}
     */
    delete() {     
        this.map.squadMarkers = this.map.squadMarkers.filter(marker => marker !== this); 
        this.off();
        this.removeFrom(this.map.markersGroup).removeFrom(this.map.activeMarkers);
        this.remove();
    }


    _handleContextMenu() {
        // Avoid other target keeping fading
        clearTimeout(this.mouseOverTimeout);
        this.delete();
        App.history.push();
    }


    _handleDrag(event) {
        event = this.keepOnMap(event);
        this.setLatLng(event.latlng);
    }


    _handleDragStart() {

        if (this.altHeldOnDragStart) {
            let newLatLng = {lat: this._latlng.lat, lng: this._latlng.lng};
            App.minimap.createMarker(newLatLng, this.team, this.category, this.icontype);
        }

        this.map.mouseLocationPopup.close();
        this.map.off("pointermove", this.map._handleMouseMove);
    }


    _handleDragEnd() {
        App.history.push();
    }

    _handleMouseOver() {
        if (this.options.circlesOnHover){
            if (this.constructionRange) this.constructionRange.addTo(this.map.markersGroup);
            if (this.exclusionRange) this.exclusionRange.addTo(this.map.markersGroup);
        }
    }

    _handleMouseOut() {
        if (this.options.circlesOnHover){
            if (this.constructionRange) this.constructionRange.removeFrom(this.map.markersGroup);
            if (this.exclusionRange) this.exclusionRange.removeFrom(this.map.markersGroup);
        }

        // Cancel the timeout if the user moves the mouse out before 1 second
        clearTimeout(this.mouseOverTimeout);
    }

}