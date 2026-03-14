import { App } from "../app.js";
import i18next from "i18next";
import { Map, Marker, DivIcon, ImageOverlay, LayerGroup, Polygon, CRS, Polyline, SVG } from "leaflet";

export class Simulation {

    constructor() {
        this.error = false;
        this.flagsPath = [];
        this.layerGroup = new LayerGroup();
        this.tryItMapInitialized = false;
        this.tryItMap = new Map("tryItMap", {
            crs: CRS.Simple,
            renderer: new SVG({ padding: 3}),
            attributionControl: false,
            dragging: true,
            touchZoom: false,
            doubleClickZoom: false,
            boxZoom: false,
            keyboard: false,
            zoomControl: false,
            minZoom: 1,
            maxZoom: 4,
            zoomSnap: 0,
            smoothSensitivity: App.userSettings.zoomSensitivity,
            scrollWheelZoom: App.userSettings.smoothMap,
            smoothWheelZoom: !App.userSettings.smoothMap,
            wheelPxPerZoomLevel: 120 / App.userSettings.zoomSensitivity,
            inertia: App.userSettings.smoothMap,
            zoomAnimation: App.userSettings.smoothMap,
        });

        this.tryItMap.setView([-App.minimap.pixelSize / 2, App.minimap.pixelSize / 2], 1.5);

        document.getElementById("tryItReroll").addEventListener("click", () => {
            this.clear();
            this.init();
        });
    }


    init(graas = false) {
        this.clear();
        this.createMap();
        this.createBorders();
        this.createMains();
        this.createFlags(graas);
        this.createPath();
    }

    createBorders() {
        let borderPath = [];
        App.layer.borders.bounds.forEach(bound => { borderPath.push(bound._latlng);});
        borderPath.push(App.layer.borders.bounds[0]._latlng);
        this.polygon = new Polygon([App.layer.borders.MAPBOUNDS, borderPath], {
            color: "#111",
            fillOpacity: 0.85,
            weight: 0,
            className: "unplayable-area",
        }).addTo(this.layerGroup);
    }


    createMap() {
        this.layerGroup.addTo(this.tryItMap);
        let imagePath = `${process.env.API_URL}${App.minimap.activeMap.mapURL}/${$("#mapLayerMenu .active").attr("value")}.webp`;
        let overlay = new ImageOverlay(imagePath, App.minimap.imageBounds);
        overlay.addTo(this.layerGroup);
    }


    createFlags(graas = false) {
        // Pick a random lane
        let randomLane = App.layer.lanes[Math.floor(Math.random() * App.layer.lanes.length)];
        if (!randomLane) {
            $("#tryItError").html("No lanes found");
            this.error = true;
            return;
        }

        if (graas) {
            // Validate all lanes have the same number of clusters
            const clusterCount = randomLane.clusters.length;
            for (const lane of App.layer.lanes) {
                if (lane.clusters.length !== clusterCount) {
                    $("#tryItError").html("GRAAS mode error: lanes have different cluster counts");
                    this.error = true;
                    return;
                }
            }
        }

        let currentLane = randomLane;

        for (let i = 0; i < randomLane.clusters.length; i++) {
            if (graas) {
                const roll = Math.random();
                if (roll < 0.66) {
                    const laneIndex = App.layer.lanes.indexOf(currentLane);
                    const hasLeft = laneIndex > 0;
                    const hasRight = laneIndex < App.layer.lanes.length - 1;

                    if (hasLeft && hasRight) {
                        currentLane = Math.random() < 0.5
                            ? App.layer.lanes[laneIndex - 1]
                            : App.layer.lanes[laneIndex + 1];
                    } else if (hasLeft) {
                        currentLane = App.layer.lanes[laneIndex - 1];
                    } else if (hasRight) {
                        currentLane = App.layer.lanes[laneIndex + 1];
                    }
                    // No adjacent lanes at all: stay
                }
            }

            const cluster = currentLane.clusters[i];

            // Add chosen cluster flags to pool
            let availableFlags = [...cluster.flags, ...cluster.linkedFlags];
            // Add similar clusters flags to pool
            const similarClusters = this.checkForSimilarClusters(cluster);
            for (const similarCluster of similarClusters) {
                availableFlags.push(...similarCluster.flags, ...similarCluster.linkedFlags);
            }
            // Pick a random one
            const randomFlag = availableFlags[Math.floor(Math.random() * availableFlags.length)];
            if (!randomFlag) {
                $("#tryItError").html(`No flag found in cluster ${cluster.position + 1} on lane ${cluster.lane.number}`);
                this.error = true;
                return;
            }

            new Marker(randomFlag.latlng, {
                interactive: false,
                draggable: false,
                keyboard: false,
                icon: new DivIcon({
                    className: "simulationFlag",
                    draggable: false,
                    iconSize: [42, 20],
                    iconAnchor: [21, 10]
                })
            }).addTo(this.layerGroup);
            new Marker(randomFlag.latlng, {
                interactive: false,
                keyboard: false,
                icon: new DivIcon({
                    className: "objText",
                    keyboard: false,
                    html: randomFlag.name,
                    iconSize: [300, 20],
                    iconAnchor: [150, 30],
                    shadowSize: [0, 0],
                })
            }).addTo(this.layerGroup);
            this.flagsPath.push(randomFlag.latlng);
        }
    }

    createGRAASFlags(){
        // Pick a random lane
        let randomLane = App.layer.lanes[Math.floor(Math.random() * App.layer.lanes.length)];

        if (!randomLane) {
            $("#tryItError").html("No lanes found");
            this.error = true;
            return;
        } 

        const LANELENGTH = randomLane.clusters.length;

        for (let i = 0; i < LANELENGTH; i++) {
            let cluster = randomLane.clusters[i];
            let availableFlags = [...cluster.flags, ...cluster.linkedFlags];

            // Add similar clusters flags to pool
            const similarClusters = this.checkForSimilarClusters(cluster);
            for (const similarCluster of similarClusters) {
                availableFlags.push(...similarCluster.flags, ...similarCluster.linkedFlags);
            }

            // Pick a random one
            const randomFlag = availableFlags[Math.floor(Math.random() * availableFlags.length)];

            if (!randomFlag) {
                $("#tryItError").html(`No flag found in cluster ${cluster.position + 1} on lane ${cluster.lane.number}`);
                this.error = true;
                return;
            }

            new Marker(randomFlag.latlng, {
                interactive: false,
                draggable: false,
                keyboard: false,
                icon: new DivIcon({
                    className: "simulationFlag",
                    draggable: false,
                    iconSize: [42, 20],
                    iconAnchor: [21, 10]
                })
            }).addTo(this.layerGroup);

            new Marker(randomFlag.latlng, {
                interactive: false,
                keyboard: false,
                icon: new DivIcon({
                    className: "objText",
                    keyboard: false,
                    html: randomFlag.name,
                    iconSize: [300, 20],
                    iconAnchor: [150, 30],
                    shadowSize: [0, 0],
                })
            }).addTo(this.layerGroup);

            this.flagsPath.push(randomFlag.latlng);
        }


    }


    createMains() {

        new Marker(App.layer.main1.latlng, {
            interactive: false,
            draggable: false,
            keyboard: false,
            icon: new DivIcon({
                className: "simulationFlag",
                draggable: false,
                iconSize: [38, 18],
                iconAnchor: [19, 9]
            })
        }).addTo(this.layerGroup);
        new Marker(App.layer.main1.latlng, {
            interactive: false,
            keyboard: false,
            icon: new DivIcon({
                className: "objText",
                keyboard: false,
                html: `<span data-i18n="common:map.team1">${i18next.t("common:map.team1")}</span> <span data-i18n="common:map.main">${i18next.t("common:map.main")}</span>`,
                iconSize: [300, 20],
                iconAnchor: [150, 30],
                shadowSize: [0, 0],
            })
        }).addTo(this.layerGroup);

        new Marker(App.layer.main2.latlng, {
            interactive: false,
            draggable: false,
            keyboard: false,
            icon: new DivIcon({
                className: "simulationFlag",
                draggable: false,
                iconSize: [38, 18],
                iconAnchor: [19, 9]
            })
        }).addTo(this.layerGroup);
        new Marker(App.layer.main2.latlng, {
            interactive: false,
            keyboard: false,
            icon: new DivIcon({
                className: "objText",
                keyboard: false,
                html: `<span data-i18n="common:map.team2">${i18next.t("common:map.team2")}</span> <span data-i18n="common:map.main">${i18next.t("common:map.main")}</span>`,
                iconSize: [300, 20],
                iconAnchor: [150, 30],
                shadowSize: [0, 0],
            })
        }).addTo(this.layerGroup);

    }


    createPath() {
        let pathLatLngs = [App.layer.main1.latlng, ...this.flagsPath];
        if (!this.error) pathLatLngs.push(App.layer.main2.latlng);

        this.polyline = new Polyline(pathLatLngs, {
            color: "white",
            opacity: 0.8,
            weight: 3,
            interactive: false
        }).addTo(this.layerGroup);
    }


    checkForSimilarClusters(cluster) {
        let similarClusters = [];
        for (const lane of App.layer.lanes) {
            for (const clstr of lane.clusters) {
                if (lane === cluster.lane) continue;
                if (cluster.latlng.lat === clstr.latlng.lat && cluster.latlng.lng === clstr.latlng.lng) similarClusters.push(clstr);
            } 
        }
        return similarClusters;
    }


    clear() {
        this.layerGroup.clearLayers();
        this.flagsPath = [];
        this.pathLatLngs = [];
        this.error = false;
        $("#tryItError").html("");
    }

}