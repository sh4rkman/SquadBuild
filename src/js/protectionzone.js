import { Rectangle } from "leaflet";
import { App } from "../app.js";

export class ProtectionZone {

    constructor(map, cluster, latlng, size = 100, rotation = 0) {
        this.map = map;
        this.cluster = cluster;
        this.latlng = latlng;
        this.size = size;
        this.rotation = rotation;
        this.init();
    }

    init() {
        const pzSize = this.size * App.minimap.gameToMapScale;
        const bounds = [
            [this.latlng.lat - pzSize, this.latlng.lng - pzSize], // Southwest corner
            [this.latlng.lat + pzSize, this.latlng.lng + pzSize]  // Northeast corner
        ];

        this.protectionZone = new Rectangle(bounds, {
            color: "firebrick",
            dashArray: [5, 10],
            opacity: 1,
            weight: 2,
        }).addTo(this.map);
        this.rotateRectangle(this.protectionZone, this.rotation)
    }

    setLatlng(newLatLng) {
        this.latlng = newLatLng;
        const halfSize = this.size * App.minimap.gameToMapScale;
       
        const newBounds = [
            [newLatLng.lat - halfSize, newLatLng.lng - halfSize],
            [newLatLng.lat + halfSize, newLatLng.lng + halfSize]
        ];
        
        this.protectionZone.setBounds(newBounds);
        this.rotateRectangle(this.protectionZone, this.rotation);
    }

    setRotation(rotation) {
        this.rotation = rotation;
        const pzSize = this.size * App.minimap.gameToMapScale;
        const bounds = [
            [this.latlng.lat - pzSize, this.latlng.lng - pzSize], // Southwest corner
            [this.latlng.lat + pzSize, this.latlng.lng + pzSize]  // Northeast corner
        ];

        if (this.protectionZone) this.protectionZone.removeFrom(this.map);

        this.protectionZone = new Rectangle(bounds, {
            color: "firebrick",
            dashArray: [5, 10],
            opacity: 1,
            weight: 2,
        }).addTo(this.map);
        this.rotateRectangle(this.protectionZone, this.rotation)
    }


    setSize(size) {
        this.size = size;
        const pzSize = this.size * App.minimap.gameToMapScale;
        const bounds = [
            [this.latlng.lat - pzSize, this.latlng.lng - pzSize], // Southwest corner
            [this.latlng.lat + pzSize, this.latlng.lng + pzSize]  // Northeast corner
        ];

        if (this.protectionZone) this.protectionZone.removeFrom(this.map);

        this.protectionZone = new Rectangle(bounds, {
            color: "firebrick",
            dashArray: [5, 10],
            opacity: 1,
            weight: 2,
        }).addTo(this.map);
        this.rotateRectangle(this.protectionZone, this.rotation)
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
        this.protectionZone.setStyle({opacity: 1, fillOpacity: 0.1})
    }

    hide() {
        if (this.cluster.dialogIsOpen) return;
        this.protectionZone.setStyle({opacity: 0, fillOpacity: 0})
    }
}