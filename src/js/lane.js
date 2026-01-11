import { Polyline } from "leaflet";
//import { SquadObjective } from "./squadObjective.js";
import { Cluster } from "./cluster.js";


export default class Lane {

    static COLORS = [
        //"#ffffff", // white
        "#ff5252", // red
        "#4caf50", // green
        "#2196f3", // blue
        "#ff9800", // orange
        "#9c27b0", // purple
        "#00bcd4", // cyan
        "#ffc107"  // yellow
    ]

    constructor(map, layer, number) {
        this.map = map;
        this.layer = layer;
        this.number = number;
        this.color = Lane.COLORS[(number - 1) % Lane.COLORS.length];

        this.clusters = []
        this.polyline = new Polyline([], {
            color: this.color,
            opacity: 0.75,
            weight: 10,
            showMeasurements: true,
            measurementOptions: {
                minPixelDistance: 50,
                scaling: this.map.mapToGameScale,
            }
        }).addTo(this.map);

        console.log("NEW LANE CREATED, LANE", this.number)

    }

    addCluster(itemText) {
        let startLatLng;
        if (this.clusters.length === 0) startLatLng = this.layer.main1.latlng;
        else startLatLng = this.clusters[this.clusters.length-1].latlng;
        let endLatLng = this.layer.main2.latlng;
        const center = {lat: (startLatLng.lat + endLatLng.lat) / 2, lng: (startLatLng.lng + endLatLng.lng) / 2};
        this.clusters.push(new Cluster(this.map, this, center, false, itemText, this.clusters.length, this.color));
        this.updatePath();
    }


    removeCluster(clusterNumber) {
        console.log("Clusters before removal :", this.clusters)
        console.log("removing index :", clusterNumber)
        this.clusters[clusterNumber].delete();
        this.clusters.splice(clusterNumber, 1);

        this.updatePath()

        console.log("2")

        // Recalc position for remaining clusters
        this.clusters.forEach((cluster, index) => {
            console.log("remaining cluster:", cluster)
            console.log("applying new pos:", index)
            cluster.position = index;
            cluster.updatePosition(index);
        });
    }


    updatePath() {
        // If no cluster, hide polyline
        if (this.clusters.length === 0) {
            if (this.map.hasLayer(this.polyline)) this.map.removeLayer(this.polyline);
            return;
        }

        // Make sure the polyline is added if cluster exist
        if (!this.map.hasLayer(this.polyline)) this.polyline.addTo(this.map);

        // Build path: main1 → clusters → main2
        const path = [this.layer.main1.latlng, ...this.clusters.map(flag => flag.latlng), this.layer.main2.latlng];
        this.polyline.setLatLngs(path);


    };


    remove() {
        for (const flag of this.clusters) flag.delete();
        this.map.removeLayer(this.polyline);
        this.polyline = null;
        this.map = null;
        this.layer = null;
        this.clusters.length = 0;
        console.log(`Lane ${this.number} removed`);
    }
}
