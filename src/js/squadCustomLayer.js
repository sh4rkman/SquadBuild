
import Lane from "./lane.js"
import { Cluster } from "./cluster.js";

export default class SquadCustomLayer {

    constructor(map) {
        this.map = map;
        this.lanes = [];
        this.createMains(this.map);
    }


    createMains() {
        this.main1 = new Cluster(this.map, null, { lat: -200, lng: 200 }, true, "Team 1 Main", "");
        this.main2 = new Cluster(this.map, null, { lat: -75, lng: 75 }, true, "Team 2 Main", "");
    }

    addCluster(laneNumber, itemText) {
        console.debug(`adding a Cluster ${itemText} for Lane #${laneNumber}`)
        this.lanes[laneNumber].addCluster(itemText);
    }

    removeCluster(laneNumber, clusterNumber) {
        console.debug(`removing a Cluster ${clusterNumber} from lane ${laneNumber}`)
        this.lanes[laneNumber].removeCluster(clusterNumber);
    }

    createLane() {
        let laneNumber = this.lanes.length+1;
        let newLane = new Lane(this.map, this, laneNumber);
        this.lanes.push(newLane);
        return newLane.color;
    }

    removeLane(id) {
        console.debug(`Removing Lane #${id}`)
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
                    flag.hide()
                });
            });
        });
    }

    showFlags(){
        this.lanes.forEach(lane => {
            lane.clusters.forEach(cluster => {
                cluster.flags.forEach(flag => {
                    flag.show()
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


}