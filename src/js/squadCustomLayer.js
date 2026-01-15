
import Lane from "./lane.js";
import { App } from "../app.js";
import { Cluster } from "./cluster.js";
import { Borders } from "./borders.js";
import i18next from "i18next";

export default class SquadCustomLayer {

    constructor(map) {
        this.map = map;
        this.lanes = [];
        this.errors = [];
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
        this.errors = []; // clear existing errors
        
        // Collect all specific error messages
        this.checkNoLanes();
        this.checkLanesLengths();
        this.checkNoClusters();
        this.checkTooSmallClusters();
        //this.checkNoFlags(); <- this needs to check for linked flags as well
        
        if (this.errors.length === 0) App.openToast("success", i18next.t("toast.success.noErrors"));
        else App.openToast("error", this.errors[0]);

        console.log(`${this.errors.length} errors in the layer`);
        this.errors.forEach(error => { console.log(`  -> ${error}`); });
    }

    // Check if there are any lanes
    checkNoLanes() {
        if (this.lanes.length === 0) {
            this.errors.push("No lanes found");
            return false;
        }
        return true;
    }


    // Check if all lanes have the same length
    checkLanesLengths() {
        if (this.lanes.length < 2) return true;
        
        // Count how many lanes have each length
        const lengthCounts = new Map();
        this.lanes.forEach(lane => {
            const length = lane.clusters.length;
            lengthCounts.set(length, (lengthCounts.get(length) || 0) + 1);
        });
        
        // If all lanes have the same length, no error
        if (lengthCounts.size === 1) return true;
        
        // If only one lane is different
        if (lengthCounts.size === 2) {
            const entries = Array.from(lengthCounts.entries());
            const [length1, count1] = entries[0];
            const [length2, count2] = entries[1];
            
            // Find which length appears only once (the outlier)
            if (count1 === 1) {
                const laneIndex = this.lanes.findIndex(lane => lane.clusters.length === length1);
                const comparison = length1 < length2 ? "shorter" : "longer";
                this.errors.push(`Lane ${laneIndex + 1} is ${comparison} (${length1} clusters) than the others (${length2} clusters)`);
            } else if (count2 === 1) {
                const laneIndex = this.lanes.findIndex(lane => lane.clusters.length === length2);
                const comparison = length2 < length1 ? "shorter" : "longer";
                this.errors.push(`Lane ${laneIndex + 1} is ${comparison} (${length2} clusters) than the others (${length1} clusters)`);
            } else {
                // Two different lengths but neither is a single outlier
                this.errors.push(`Lanes have different lengths: ${count1} lane(s) with ${length1} clusters, ${count2} lane(s) with ${length2} clusters`);
            }
        } else {
            // Multiple different lengths
            const lengthSummary = Array.from(lengthCounts.entries())
                .map(([length, count]) => `${count} lane(s) with ${length} clusters`)
                .join(", ");
            this.errors.push(`Lanes have different lengths: ${lengthSummary}`);
        }
        
        return false;
    }

    // Check if any lane is empty
    checkNoClusters() {
        let hasErrors = false;
        this.lanes.forEach((lane, index) => {
            if (lane.clusters.length === 0) {
                this.errors.push(`Lane ${index + 1} is empty`);
                hasErrors = true;
            }
        });
        return !hasErrors;
    }

    // Check if any lane is too short
    checkTooSmallClusters() {
        let hasErrors = false;
        this.lanes.forEach((lane, index) => {
            if (lane.clusters.length > 0 && lane.clusters.length <= 2) {
                this.errors.push(`Lane ${index + 1} has only ${lane.clusters.length} cluster(s), minimum is 3`);
                hasErrors = true;
            }
        });
        return !hasErrors;
    }

    // Check if any cluster is missing flags
    checkNoFlags() {
        let hasErrors = false;
        this.lanes.forEach((lane, laneIndex) => {
            lane.clusters.forEach((cluster, clusterIndex) => {
                if (cluster.flags.length === 0) {
                    this.errors.push(`Lane ${laneIndex + 1}, Cluster ${clusterIndex + 1} has no flags`);
                    hasErrors = true;
                }
            });
        });
        return !hasErrors;
    }


    clear() {
        this.lanes.forEach(lane => { lane.remove(); });
        this.lanes.length = 0;
    }

}