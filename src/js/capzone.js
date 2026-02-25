import { Circle, Rectangle } from "leaflet";
import { App } from "../app.js";

export class Capzone {

    constructor(map, flag, latlng, rectX = 50, rectY = 40, radius = 50, rotation = 0, type = "circle", capsX = 50, capsY = 20, capsRotation = 0) {
        this.map = map;
        this.flag = flag;
        this.latlng = latlng;
        this.rectX = rectX;
        this.rectY = rectY;
        this.radius = radius;
        this.rotation = rotation;
        this.type = type;
        this.capsX = capsX;
        this.capsY = capsY;
        this.capsRotation = capsRotation;
        this.draw();
    }

    draw() {
        var redraw = false;
        if (this.shape) {
            this.shape.removeFrom(this.map).remove();
            if (this.capsCircle1) this.capsCircle1.removeFrom(this.map).remove();
            if (this.capsCircle2) this.capsCircle2.removeFrom(this.map).remove();
            redraw = true;
        }

        if (this.type === "circle") this.drawCircle(redraw);
        else if (this.type === "rectangle") this.drawRectangle(redraw);
        else this.drawCapsule(redraw);
    }

    drawCircle(redraw) {
        this.shape = new Circle(this.latlng, {
            radius: this.radius * App.minimap.gameToMapScale, 
            color: "white",
            opacity: redraw ? 0.5 : 0,
            fillColor: "white",
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
            className: "capZone"
        }).addTo(this.map.layerGroup);
    }

    drawRectangle(redraw) {
        const halfSizeX = this.rectX * App.minimap.gameToMapScale;
        const halfSizeY = this.rectY * App.minimap.gameToMapScale;
        this.bounds = [
            [this.latlng.lat - halfSizeY, this.latlng.lng - halfSizeX],
            [this.latlng.lat + halfSizeY, this.latlng.lng + halfSizeX]
        ];

        this.shape = new Rectangle(this.bounds, {
            color: "rgb(255, 255, 255)",
            opacity: redraw ? 0.5 : 0,
            fillColor: "rgb(255, 255, 255)",
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
            className: "capZone"
        }).addTo(this.map.layerGroup);
        this.rotateRectangle(this.shape, this.rotation);
    }

    drawCapsule(redraw) {
        
        if (redraw) {
            if (this.capsCircle1) this.capsCircle1.removeFrom(this.map).remove();
            if (this.capsCircle2) this.capsCircle2.removeFrom(this.map).remove();
        }

        const CZSTYLE = {
            color: "rgb(255, 255, 255)",
            opacity: redraw ? 0.5 : 0,
            fillColor: "rgb(255, 255, 255)",
            fillOpacity: redraw ? 0.1 : 0,
            weight: 2,
            className: "capZone"
        };

        const halfSizeX = this.capsX * App.minimap.gameToMapScale;
        const halfSizeY = this.capsY * App.minimap.gameToMapScale;
        this.bounds = [
            [this.latlng.lat - halfSizeY, this.latlng.lng - halfSizeX],
            [this.latlng.lat + halfSizeY, this.latlng.lng + halfSizeX]
        ];

        this.shape = new Rectangle(this.bounds, {
            color: "rgb(255, 255, 255)",
            ...CZSTYLE
        }).addTo(this.map.layerGroup);
        

        let latSphere1 = (this.shape.getBounds().getNorthEast().lat + this.shape.getBounds().getSouthEast().lat ) / 2; 
        let lngSphere1 = (this.shape.getBounds().getNorthEast().lng + this.shape.getBounds().getSouthEast().lng ) / 2;
        let latlng1 = { lat: latSphere1, lng: lngSphere1 };
        this.capsCircle1 = new Circle(latlng1, { radius: this.capsY * this.map.gameToMapScale, ...CZSTYLE }).addTo(this.map.layerGroup);
        
        let latSphere2 = (this.shape.getBounds().getNorthWest().lat + this.shape.getBounds().getSouthWest().lat ) / 2; 
        let lngSphere2 = (this.shape.getBounds().getNorthWest().lng + this.shape.getBounds().getSouthWest().lng ) / 2;
        let latlng2 = { lat: latSphere2, lng: lngSphere2 };
        this.capsCircle2 = new Circle(latlng2, { radius: this.capsY * this.map.gameToMapScale, ...CZSTYLE }).addTo(this.map.layerGroup);

        // Rotate everything
        this.rotateRectangle(this.shape, this.capsRotation);
        this.rotateCircle(this.capsCircle1, this.capsRotation, this.shape.getCenter());
        this.rotateCircle(this.capsCircle2, this.capsRotation, this.shape.getCenter());

    }

    /**
     * Rotate a Leaflet Circle around a center point
     * @param {Circle} circle - Leaflet circle to rotate
     * @param {number} angle - The angle in degrees
     * @param {Array} rotationCenter - The center of rotation [latitude, longitude]
     * @returns {void}
     */ 
    rotateCircle(circle, angle, rotationCenter) {
        const circleCenter = circle.getLatLng();
        const radians = (Math.PI / 180) * angle; // Convert angle to radians
        const latDiff = circleCenter.lat - rotationCenter.lat;
        const lngDiff = circleCenter.lng - rotationCenter.lng;
        const newCenter = [
            rotationCenter.lat + (latDiff * Math.cos(radians) - lngDiff * Math.sin(radians)),
            rotationCenter.lng + (latDiff * Math.sin(radians) + lngDiff * Math.cos(radians))
        ];
        circle.setLatLng(newCenter);
    }


    setRotation(rotation) {
        this.rotation = rotation;
        this.draw();
    }

    
    setCapsRotation(rotation) {
        this.capsRotation = rotation;
        this.draw();
    }


    setRectX(rectX) {
        this.rectX = rectX;
        this.draw();
    }


    setRectY(rectY) {
        this.rectY = rectY;
        this.draw();
    }


    setCapsX(capsX) {
        this.capsX = capsX;
        this.draw();
    }


    setCapsY(capsY) {
        this.capsY = capsY;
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


    setLatLng(newLatLng) {
        this.latlng = newLatLng;
        this.draw();
    }


    show() {
        let style = {opacity: 0.5, fillOpacity: 0.1};
        this.shape.setStyle(style);
        if (this.capsCircle1) this.capsCircle1.setStyle(style);
        if (this.capsCircle2) this.capsCircle2.setStyle(style);
    }


    hide() {
        if (this.flag.dialogIsOpen) return;
        let style = {opacity: 0, fillOpacity: 0};
        this.flag.nameText.setOpacity(0);
        this.shape.setStyle(style);
        if (this.capsCircle1) this.capsCircle1.setStyle(style);
        if (this.capsCircle2) this.capsCircle2.setStyle(style);
    }


    delete(){
        this.shape.removeFrom(this.map).remove();
        if (this.capsCircle1) this.capsCircle1.removeFrom(this.map).remove();
        if (this.capsCircle2) this.capsCircle2.removeFrom(this.map).remove();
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

}