import { App } from "../app.js";
import { Cluster } from "./cluster.js";
import { Borders } from "./borders.js";
import Lane from "./lane.js";
import LayerValidator from "./LayerValidator.js";


export default class SquadCustomLayer {

    constructor(map) {
        this.map = map;
        this.lanes = [];
        this.errors = [];
        this.createMains(this.map);
        this.createBorders();
        this.LayerValidator = new LayerValidator(this);
    }


    createMains() {
        this.clear();
        this.main1 = new Cluster(this.map, null, { lat: -200, lng: 200 }, true, "team1", "");
        this.main2 = new Cluster(this.map, null, { lat: -75, lng: 75 }, true, "team2", "");
    }


    createBorders(){
        this.borders = new Borders(this.map);
    }


    addCluster(laneNumber, itemText) {       
        this.lanes[laneNumber].addCluster(itemText);
        // if (this.lanes[laneNumber].clusters.length === 7) {
        //     App.menu.disableAddClusterFromDom(laneNumber);
        // }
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

        let closestCluster = null;
        let minDistance = Infinity;

        const point2 = this.map.latLngToContainerPoint(cluster.latlng);

        for (const lane of this.lanes) {
            for (const clstr of lane.clusters) {

                // We can't snap to cluster from our lane
                if (lane === cluster.lane) continue;
                //if (clstr === cluster) continue;

                const point1 = this.map.latLngToContainerPoint(clstr.latlng);
                const pixelDistance = point1.distanceTo(point2);

                if (pixelDistance < DIST_TO_SNAP && pixelDistance < minDistance) {
                    minDistance = pixelDistance;
                    closestCluster = clstr;
                }
            }
        }

        return closestCluster ? closestCluster.latlng : false;
    }

  


    clear() {
        this.lanes.forEach(lane => { lane.remove(); });
        this.lanes.length = 0;
    }

}