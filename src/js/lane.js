import { Polyline } from "leaflet";
import { Cluster } from "./cluster.js";
import "./libs/leaflet-measure-path.js";

const COLORS = [
    "#ff5252", // red
    "#4caf50", // green
    "#2196f3", // blue
    "#ff9800", // orange
    "#9c27b0", // purple
    "#00bcd4", // cyan
    "#ffc107",  // yellow
    "#3cdbc0", //  "best hex"
    "#3f51b5", // indigo
    "#8bc34a", // light green
    "#795548", // brown
    "#607d8b"  // blue grey
];

export default class Lane {

    constructor(map, layer, number) {
        this.map = map;
        this.layer = layer;
        this.number = number;
        this.color = COLORS[(number - 1) % COLORS.length];

        this.clusters = [];
        this.hidden = false;
        this.polyline = new Polyline([], {
            color: this.color,
            opacity: 0.75,
            weight: 10,
            showMeasurements: false,
        }).addTo(this.map.layerGroup);

        this.polyline.on("pointerover", this._handleMouseOver, this);
        this.polyline.on("pointerout", this._handleMouseOut, this);

        this.updatePath();
    }


    _handleMouseOver(){
        this.polyline.showMeasurements({ minPixelDistance: 50, scaling: this.map.mapToGameScale });
    }


    _handleMouseOut(){
        this.polyline.hideMeasurements();
    }


    show() {
        this.hidden = false;
        this.polyline.addTo(this.map.layerGroup);
        this.clusters.forEach(cluster => { cluster.show(); });
    }


    hide() {
        this.hidden = true;
        this.polyline.remove();
        this.polyline.hideMeasurements();
        this.clusters.forEach(cluster => {cluster.hide();});
    }


    addCluster(itemText) {
        // Was fixed at 8 (7 clusters + main2), assuming a hard cap of 7 clusters.
        // Grow it past that so remainingSteps never hits 0 (division by zero -> NaN position).
        const totalSteps = Math.max(8, this.clusters.length + 2);

        // Start from last cluster OR main1
        const startLatLng = this.clusters.length === 0 ? this.layer.main1.latlng : this.clusters[this.clusters.length - 1].latlng;
        const endLatLng = this.layer.main2.latlng;
        const remainingSteps = totalSteps - this.clusters.length;
        const t = 1 / remainingSteps;

        const center = {
            lat: startLatLng.lat + (endLatLng.lat - startLatLng.lat) * t,
            lng: startLatLng.lng + (endLatLng.lng - startLatLng.lng) * t
        };

        this.clusters.push(new Cluster(this.map, this, center, false, itemText, this.clusters.length, this.color));
        this.updatePath();
    }

    
    removeCluster(clusterNumber) {
        this.clusters[clusterNumber].delete();
        this.clusters.splice(clusterNumber, 1);
        this.updatePath();

        // Recalc position for remaining clusters
        this.clusters.forEach((cluster, index) => {
            cluster.position = index;
            cluster.updatePosition(index);
        });
    }


    updatePath() {
        // Make sure the polyline is added if cluster exist (but not if the lane is hidden)
        if (!this.hidden && !this.map.hasLayer(this.polyline)) this.polyline.addTo(this.map.layerGroup);

        // Build path: main1 → clusters → main2
        const path = [this.layer.main1.latlng, ...this.clusters.map(flag => flag.latlng), this.layer.main2.latlng];
        this.polyline.setLatLngs(path);
    }


    remove() {
        for (const flag of this.clusters) flag.delete();
        this.map.removeLayer(this.polyline);
        this.polyline = null;
        this.map = null;
        this.layer = null;
        this.clusters.length = 0;
    }
}
