
import Lane from "./lane.js";
import { App } from "../app.js";
import { Cluster } from "./cluster.js";
import { Borders } from "./borders.js";
import i18next from "i18next";

export default class SquadCustomLayer {

    constructor(map) {
        this.map = map;
        this.lanes = [];
        this.createMains(this.map);
        this.createBorders();
    }



    createMains() {
        this.clear();
        this.main1 = new Cluster(this.map, null, { lat: -200, lng: 200 }, true, `${i18next.t("map.team1")} ${i18next.t("map.main")}`, "");
        this.main2 = new Cluster(this.map, null, { lat: -75, lng: 75 }, true, `${i18next.t("map.team2")} ${i18next.t("map.main")}`, "");
    }

    createBorders(){
        this.borders = new Borders(this.map);
    }


    addCluster(laneNumber, itemText) {       
        this.lanes[laneNumber].addCluster(itemText);
        if (this.lanes[laneNumber].clusters.length === 7) {
            App.menu.disableAddClusterFromDom(laneNumber);
        }
    }

    removeCluster(laneNumber, clusterNumber) {
        App.menu.enableAddClusterFromDom(laneNumber);
        this.lanes[laneNumber].removeCluster(clusterNumber);
    }

    createLane() {
        let laneNumber = this.lanes.length+1;
        let newLane = new Lane(this.map, this, laneNumber);
        this.lanes.push(newLane);
        return newLane.color;
    }

    removeLane(id) {
        this.lanes[id].remove();
        this.lanes.splice(id, 1);
    }

    updatePaths() {
        this.lanes.forEach(lane => {
            lane.updatePath();
        });
    }

    hideFlags(){
        this.lanes.forEach(lane => {
            lane.clusters.forEach(cluster => {
                cluster.flags.forEach(flag => {
                    flag.hide();
                });
            });
        });
    }

    showFlags(){
        this.lanes.forEach(lane => {
            lane.clusters.forEach(cluster => {
                cluster.flags.forEach(flag => {
                    flag.show();
                });
            });
        });
    }

    checkForSnapping(cluster) {
        const DIST_TO_SNAP = 50; // PX

        // Check each cluster on each lane with the same position if they are close
        for (const lane of this.lanes) {
            const otherCluster = lane.clusters[cluster.position];
            
            // Skip if it's the same cluster or doesn't exist
            if (!otherCluster || cluster === otherCluster) continue;
            
            // Calculate distance using Pythagorean theorem
            // const dx = cluster.latlng.lat - otherCluster.latlng.lat;
            // const dy = cluster.latlng.lng - otherCluster.latlng.lng;
            // const distance = Math.sqrt(dx * dx + dy * dy);

            const point1 = this.map.latLngToContainerPoint(otherCluster.latlng);
            const point2 = this.map.latLngToContainerPoint(cluster.latlng);
            const PIXEL_DISTANCE = point1.distanceTo(point2);

            // return the Latlng to snap-on if it's close enough
            if (PIXEL_DISTANCE < DIST_TO_SNAP) return otherCluster.latlng;
        }
        return false;
    }

    verify() {
        if (this.checkClusterLengths()) console.error("SOMES LANES HAVE DIFFERENT # OF CLUSTERS");
        this.checkClusterFlags();
    }

    checkClusterLengths() {
        if (!this.lanes) return true;

        const expectedLength = this.lanes[0].clusters.length;

        return this.lanes.every(
            lane => lane.clusters.length != expectedLength
        );
    }

    checkClusterFlags(){

    }

    clear() {
        this.lanes.forEach(lane => { lane.remove(); });
        this.lanes.length = 0;
    }

}