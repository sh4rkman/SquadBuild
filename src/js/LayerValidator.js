import { App } from "../app.js";
import i18next from "i18next";

export default class LayerValidator {

    constructor(layer) {
        this.data = layer;
        console.log("validator")
    }

    verify(silent) {
        this.errors = []; // clear existing errors
        
        // Collect all specific error messages
        this.checkNoLanesInLayer();
        this.checkNoClustersInLanes();
        this.checkLanesLengths();
        this.checkTooSmallClusters();
        this.checkNoFlags();
        
        if (silent) return this.errors

        if (this.errors.length === 0) App.openToast("success", i18next.t("toast.success.noErrors"));
        else App.openToast("error", this.errors[0]);

        this.errors.forEach(err => {
            console.log(err)
        })
    }


    // Check if there are any lanes
    checkNoLanesInLayer() {
        if (this.data.lanes.length === 0) this.errors.push(i18next.t("toast.error.noLanes"));
    }

        // Check if any lane is empty
    checkNoClustersInLanes() {
        this.data.lanes.forEach((lane, index) => {
            if (lane.clusters.length === 0) {
                this.errors.push(`Lane ${index + 1} is empty`);
                App.menu.setErrorFromDOM("Lane is empty", index);
            } else {
                App.menu.removeErrorFromDOM(index)
            }
        });
    }

    // Check if all lanes have the same length
    checkLanesLengths() {
        // if (this.data.lanes.length < 2) return true;
        
        // // Count how many lanes have each length
        // const lengthCounts = new Map();
        // this.data.lanes.forEach(lane => {
        //     const length = lane.clusters.length;
        //     lengthCounts.set(length, (lengthCounts.get(length) || 0) + 1);
        // });
        
        // // If all lanes have the same length, no error
        // if (lengthCounts.size === 1) return true;

        // this.errors.push(i18next.t("toast.error.diffLaneLength"));
        // return false;
    }

    // Check if any lane is too short
    checkTooSmallClusters() {
        let hasErrors = false;
        this.data.lanes.forEach((lane, index) => {
            if (lane.clusters.length > 0 && lane.clusters.length <= 2) {
                this.errors.push(`Lane ${index + 1} has only ${lane.clusters.length} cluster(s), minimum is 3`);
                hasErrors = true;
            }
        });
        return !hasErrors;
    }


    // Check if any cluster is missing flags
    checkNoFlags() {
        const linkedTargets = new Set();

        // Collect linked clusters (normalize indices)
        this.data.lanes.forEach((lane, laneIndex) => {
            lane.clusters.forEach((cluster, clusterIndex) => {
            cluster.flags.forEach(flag => {
                if (flag.linkedCluster) {
                    const linkedLaneIndex = flag.linkedCluster.lane.number-1;
                    const linkedClusterIndex = flag.linkedCluster.position;
                    const key = `${linkedLaneIndex}:${linkedClusterIndex}`;
                    linkedTargets.add(key);
                }
            });
            });
        });

        // Validate clusters
        this.data.lanes.forEach((lane, laneIndex) => {
            lane.clusters.forEach((cluster, clusterIndex) => {
                const key = `${laneIndex}:${clusterIndex}`;

                console.log("linkedTargets", linkedTargets)
                console.log(key)
                const hasLocalFlags = cluster.flags.length > 0;
                const hasLinkedFlag = linkedTargets.has(key);

                if (!hasLocalFlags && !hasLinkedFlag) {
                    this.errors.push(`Lane ${laneIndex + 1}, Cluster ${clusterIndex + 1} has no flags`);
                    App.menu.setErrorFromDOM("Cluster is empty", laneIndex, clusterIndex);
                } else {
                    App.menu.removeErrorFromDOM(laneIndex, clusterIndex)
                }
            });
        });
    }


}