import { Icon, Marker, Polygon, Polyline } from "leaflet";
import { App } from "../app.js";
import i18next from "i18next";

export class Borders {

    constructor(map) {
        this.map = map;
        this.bounds = [];
        this.MAPBOUNDS = [
            [0, 0],
            [0, this.map.pixelSize],
            [-this.map.pixelSize, this.map.pixelSize],
            [-this.map.pixelSize, 0],
            [0, 0]
        ];
        this.init();
    }

    init() {

        const DEFAULT_BOUNDS = [
            [0, 0],
            [0, this.map.pixelSize/2],
            [0, this.map.pixelSize],
            [-this.map.pixelSize/2, this.map.pixelSize],
            [-this.map.pixelSize, this.map.pixelSize],
            [-this.map.pixelSize, this.map.pixelSize/2],
            [-this.map.pixelSize, 0],
            [-this.map.pixelSize/2, 0],
        ];

        DEFAULT_BOUNDS.forEach(bound => {
            let icon = new Icon({
                iconUrl: "border.webp",
                iconSize: [10, 10],
                iconAnchor: [5, 5],
            });
            this.bounds.push(new Bound(bound, this.map, this, {icon: icon}).addTo(this.map.layerGroup));
        });

        let borderPath = [];
        this.bounds.forEach(bound => { borderPath.push(bound._latlng);});
        borderPath.push(this.bounds[0]._latlng); // close the bounds

        this.polygon = new Polygon([this.MAPBOUNDS, borderPath], {
            color: "#111",
            fillOpacity: 0.7,
            weight: 0,
            className: "unplayable-area",
        }).addTo(this.map.layerGroup);

        // Hack leaflet and draw a fat-transparent polyline on top on polygon inner polygon to detect click
        this.polyline = new Polyline(borderPath, { opacity: 0, weight: 20}).addTo(this.map.layerGroup);
        this.polyline.on("dblclick", this._handleDblclick, this);

    }

    _handleDblclick(event){

        // if there is more than 100 bounds, we might have URL length issues, so we block adding more bounds
        if (this.bounds.length > 100) {
            App.openToast("error", i18next.t("toast.error.tooManyBounds"), "");
            return;
        }

        let icon = new Icon({
            iconUrl: "border.webp",
            iconSize: [10, 10],
            iconAnchor: [5, 5],
        });
        const newBound = new Bound(event.latlng, this.map, this, {icon: icon}).addTo(this.map.layerGroup);

        // Find the correct index to insert the new bound
        const insertIndex = this._findInsertIndex(event.latlng);
        this.bounds.splice(insertIndex, 0, newBound);

        this.redraw();
        App.history.push();
    }

    _findInsertIndex(latlng) {
        // Find which edge the point is closest to, then insert it at that position
        let closestIndex = 0;
        let closestDistance = Infinity;

        for (let i = 0; i < this.bounds.length; i++) {
            const currentBound = this.bounds[i];
            const nextBound = this.bounds[(i + 1) % this.bounds.length];
            
            // Calculate distance from latlng to the line segment between these two bounds
            const distance = this._distanceToLineSegment(latlng, currentBound._latlng, nextBound._latlng);
            
            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = i + 1; // Insert after the current bound
            }
        }

        return closestIndex;
    }

    _distanceToLineSegment(point, lineStart, lineEnd) {
        // Calculate perpendicular distance from point to line segment
        const lat1 = lineStart.lat;
        const lng1 = lineStart.lng;
        const lat2 = lineEnd.lat;
        const lng2 = lineEnd.lng;
        const lat = point.lat;
        const lng = point.lng;
        const A = lng - lng1;
        const B = lat - lat1;
        const C = lng2 - lng1;
        const D = lat2 - lat1;
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        
        if (lenSq !== 0) param = dot / lenSq;

        let xx, yy;
        if (param < 0) {
            xx = lng1;
            yy = lat1;
        } else if (param > 1) {
            xx = lng2;
            yy = lat2;
        } else {
            xx = lng1 + param * C;
            yy = lat1 + param * D;
        }

        const dx = lng - xx;
        const dy = lat - yy;
        
        return Math.sqrt(dx * dx + dy * dy);
    }


    redraw() {
        let borderPath = [];
        this.bounds.forEach(bound => { borderPath.push(bound._latlng); });
        borderPath.push(this.bounds[0]._latlng);
        this.polygon.setLatLngs([this.MAPBOUNDS, borderPath]);
        this.polyline.setLatLngs(borderPath);
    }


    loadFromData(borderData, compatibilityMode) {

        if (!borderData) return;

        // Clear existing bounds
        this.reset();
        this.bounds = [];

        // Create bounds from imported data

        if (!compatibilityMode) {
            borderData.forEach(boundData => {
                let icon = new Icon({
                    iconUrl: "border.webp",
                    iconSize: [10, 10],
                    iconAnchor: [5, 5],
                });
                const latlng = [-boundData.x * this.map.gameToMapScale / 100, boundData.y * this.map.gameToMapScale / 100];
                this.bounds.push(new Bound(latlng, this.map, this, {icon: icon}).addTo(this.map.layerGroup));
            });
        } else {
            borderData.forEach(boundData => {
                let icon = new Icon({
                    iconUrl: "border.webp",
                    iconSize: [10, 10],
                    iconAnchor: [5, 5],
                });
                const latlng = [boundData.lat, boundData.lng];
                this.bounds.push(new Bound(latlng, this.map, this, {icon: icon}).addTo(this.map.layerGroup));
            });
        }

        this.polygon.addTo(this.map.layerGroup);
        this.polyline.addTo(this.map.layerGroup);

        // Redraw everything
        this.redraw();
    }


    reset() {
        this.bounds.forEach(bound => { bound.remove(); });
        this.polygon.removeFrom(this.map.layerGroup);
        this.polyline.removeFrom(this.map.layerGroup);
    }

}


export class Bound extends Marker {

    static defaultOptions = {
        draggable: true,
    };


    constructor(latlng, map, borders, options) {
        super(latlng, options);
        this.map = map;
        this.borders = borders;
        this.on("drag", this._handleDrag, this);
        this.on("dragend", this._handleDragEnd, this);
        this.on("contextmenu", this._handleRightClick, this);
    }


    moveTo(latlng) {
        this.setLatLng(latlng);
        this.borders.redraw();
    }


    _handleDrag(event) {
        event = this.map.keepOnMap(event, 0);
        this.setLatLng(event.latlng);
        this.borders.redraw();
    }

    _handleDragEnd() {
        App.history.push();
    }

    _handleRightClick() {
        // A triangle is the smaller polygon we can draw
        if (this.borders.bounds.length < 4) return;

        // Remove this bound from the array
        const index = this.borders.bounds.indexOf(this);
        if (index > -1) this.borders.bounds.splice(index, 1);

        // Remove from map
        this.removeFrom(this.map.layerGroup);
        // Redraw the polygon
        this.borders.redraw();
        App.history.push();
    }


    remove() {
        this.removeFrom(this.map.layerGroup);
    }
    
}