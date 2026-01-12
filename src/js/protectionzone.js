import { Circle, Rectangle } from "leaflet";
import { App } from "../app.js";

export class ProtectionZone {

    constructor(map, cluster, latlng, rectX = 200, rectY = 200, radius = 250, rotation = 0, type = "circle", noDeployRadius = 100) {
        this.map = map;
        this.cluster = cluster;
        this.latlng = latlng;
        this.sizeX = rectX;
        this.sizeY = rectY;
        this.radius = radius;
        this.rotation = rotation;
        this.type = type;
        this.noDeployRadius = noDeployRadius;
        this.draw();
    }

    draw() {
        var redraw = false;
        if (this.protectionZone) {
            this.protectionZone.removeFrom(this.map).remove();
            this.noDeployZone.removeFrom(this.map).remove();
            redraw = true;
        }
        if (this.type === "rectangle") this.drawRectangle(redraw);
        else if (this.type === "circle") this.drawCircle(redraw);
    }

    setLatlng(newLatLng) {
        this.latlng = newLatLng;
        this.draw();
    }

    setRotation(rotation) {
        this.rotation = rotation;
        this.draw();
    }

    setRectX(sizeX) {
        this.sizeX = sizeX;
        this.draw();
    }

    setRectY(sizeY) {
        this.sizeY = sizeY;
        this.draw();
    }

    setType(type){
        this.type = type;
        this.draw();
    }

    setRadius(radius) {
        this.radius = radius;
        this.draw();
    }

    setNoDeployRadius(radius) {
        this.noDeployRadius = radius;
        this.draw();
    }

    drawRectangle(redraw){
        const halfSizeX = this.sizeX * App.minimap.gameToMapScale;
        const halfSizeY = this.sizeY * App.minimap.gameToMapScale;

        const halfSizeNoDeploy = this.noDeployRadius * App.minimap.gameToMapScale;

        this.bounds = [
            [this.latlng.lat - halfSizeY, this.latlng.lng - halfSizeX],
            [this.latlng.lat + halfSizeY, this.latlng.lng + halfSizeX]
        ];

        this.deployBounds = [
            [this.latlng.lat - (halfSizeY + halfSizeNoDeploy), this.latlng.lng - (halfSizeX + halfSizeNoDeploy)],
            [this.latlng.lat + (halfSizeY + halfSizeNoDeploy), this.latlng.lng + (halfSizeX + halfSizeNoDeploy)]
        ];

        this.protectionZone = new Rectangle(this.bounds, {
            color: "firebrick",
            opacity: redraw ? 1 : 0,
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
        }).addTo(this.map.layerGroup);

        this.noDeployZone = new Rectangle(this.deployBounds, {
            color: "firebrick",
            dashArray: [5, 10],
            opacity: redraw ? 1 : 0,
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
        }).addTo(this.map.layerGroup);

        this.rotateRectangle(this.noDeployZone, this.rotation);
        this.rotateRectangle(this.protectionZone, this.rotation);
    }

    drawCircle(redraw){
        let scaledRadius = this.radius * App.minimap.gameToMapScale;
        let scaledDeployRadius = (this.radius + this.noDeployRadius) * App.minimap.gameToMapScale;

        this.protectionZone = new Circle(this.latlng, {
            color: "firebrick",
            radius: scaledRadius,
            opacity: redraw ? 1 : 0,
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
        }).addTo(this.map.layerGroup);

        this.noDeployZone = new Circle(this.latlng, {
            color: "firebrick",
            dashArray: [5, 10],
            radius: scaledDeployRadius,
            opacity: redraw ? 1 : 0,
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
        }).addTo(this.map.layerGroup);
    }


    /**
     * Rotate a Leaflet Rectangle around its center
     * @param {Rectangle} rectangle - Rectangle to rotate
     * @param {number} angle - The angle in degrees
     * @param {Array} rotationCenter - The center of rotation [latitude, longitude]
     * @returns {void}
     */
    rotateRectangle(rectangle, angle) {
        const center = rectangle.getBounds().getCenter();
        const corners = rectangle.getLatLngs()[0];
        const radians = (Math.PI / 180) * angle;
        const rotatedCorners = corners.map(corner => {
            const latDiff = corner.lat - center.lat;
            const lngDiff = corner.lng - center.lng;
            return [
                center.lat + (latDiff * Math.cos(radians) - lngDiff * Math.sin(radians)),
                center.lng + (latDiff * Math.sin(radians) + lngDiff * Math.cos(radians))
            ];
        });
        rectangle.setLatLngs(rotatedCorners);
    }

    show() {
        this.protectionZone.setStyle({opacity: 1, fillOpacity: 0.1});
        this.noDeployZone.setStyle({opacity: 1, fillOpacity: 0.1});
    }

    hide() {
        if (this.cluster.dialogIsOpen) return;
        this.protectionZone.setStyle({opacity: 0, fillOpacity: 0});
        this.noDeployZone.setStyle({opacity: 0, fillOpacity: 0});
    }
}