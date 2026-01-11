import { Circle } from "leaflet";
import { App } from "../app.js";

export class Capzone {

    constructor(map, flag, latlng, size) {
        this.map = map;
        this.flag = flag;
        this.latlng = latlng;
        this.size = size;
        this.init();
    }

    init() {
        this.circle = new Circle(this.latlng, {
            radius: this.size * App.minimap.gameToMapScale, 
            color: "rgb(255, 255, 255)",
            opacity: 0,
            fillColor: "rgb(255, 255, 255)",
            fillOpacity: 0,
            weight: 2,
            className: "capZone"
        }).addTo(this.map);
    }

    show() {
        this.circle.setStyle({opacity: 0.5, fillOpacity: 0.1})
    }

    hide() {
        if (this.flag.dialogIsOpen) return;
        this.flag.nameText.setOpacity(0);
        this.circle.setStyle({opacity: 0, fillOpacity: 0})
    }


    delete(){
        this.circle.removeFrom(this.map).remove();
    }

}