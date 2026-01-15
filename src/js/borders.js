import { Icon, Marker, Polygon } from "leaflet";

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
    }


    redraw() {
        let borderPath = [];
        this.bounds.forEach(bound => { borderPath.push(bound._latlng); });
        borderPath.push(this.bounds[0]._latlng);
        this.polygon.setLatLngs([this.MAPBOUNDS, borderPath]);
    }

    reset() {
        this.bounds.forEach(bound => { bound.remove(); })
        this.polygon.removeFrom(this.map.layerGroup);
    }

}


export const Bound = Marker.extend({

    options: {
        draggable: true,
    },


    initialize: function (latlng, map, borders, options) {
        this.map = map;
        this.borders = borders;
        Marker.prototype.initialize.call(this, latlng, options);
        this.on("drag", this._handleDrag, this);
    },

    moveTo(latlng){
        this.setLatLng(latlng);
        this.borders.redraw();
    },


    _handleDrag: function (event) {
        event = this.map.keepOnMap(event, 0);
        this.setLatLng(event.latlng);
        this.borders.redraw();
    },

    remove() {
        this.remove();
    }
    
});