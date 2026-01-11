import { DivIcon, Marker } from "leaflet";
import { App } from "../app.js";
import { Flag } from "./flag.js";
import { ProtectionZone } from "./protectionzone.js";

export class Cluster {

    constructor(map, lane, latlng, isMain, name, position, color = "rgb(104, 104, 104)") {
        this.map = map;
        this.lane = lane;
        this.latlng = latlng;
        this.isMain = isMain;
        this.name = name;
        this.position = position;
        this.color = color;
        this.flags = [];
        this.init();
        this.initHandlers();
    }

    init() {
        this.updateMarker(`flag circleFlag main unselectable`);
        if (this.isMain) this.initZones()
        if (this.isMain) this.flag.getElement().style.backgroundImage = `url('/img/flags/circles/main.webp')`;
    }

    initHandlers(){
        // Events
        this.flag.on("click", this._handleClick, this);
        this.flag.on("contextmenu", this._handleContextMenu, this);
        this.flag.on("dblclick", this._handleDoubleClick, this);
        this.flag.on("pointerover", this._handleMouseOver, this);
        this.flag.on("pointerout", this._handleMouseOut, this);
        this.flag.on("drag", this._handleDrag, this);
        this.flag.on("dragend", this._handleDragEnd, this);
    }

    initZones() {
        this.protectionZone = new ProtectionZone(this.map, this, this.latlng);
    }


    createFlag(id) {
        // Random angle between 0 and 360 degrees
        const angle = Math.random() * 360;
        
        // Random distance between 5 and 15 units (adjust to your needs)
        const distance = 5 + Math.random() * 10;
        
        // Convert angle to radians
        const angleRad = angle * (Math.PI / 180);
        
        // Calculate offset
        const latOffset = distance * Math.cos(angleRad);
        const lngOffset = distance * Math.sin(angleRad);
        
        let flagLatLng = {
            lat: this.latlng.lat + latOffset, 
            lng: this.latlng.lng + lngOffset
        };
        
        this.flags.push(new Flag(this.map, this, flagLatLng, `Flag ${id+1}`, id, this.color));
    }

    removeFlag(id) {
        console.log(this.flags)
        console.log("deleting flag #", id)
        this.flags[id].delete();
        this.flags.splice(id, 1);
        this.recalcPositions();
        console.log(this.flags)
    }

    // Recalc position for remaining flags
    recalcPositions(){
        this.flags.forEach((flag, index) => {
            flag.updatePosition(index);
        });
    }


    updateMarker(className){

        let html = this.isMain ? "" : this.position+1; 

        if (this.flag) this.flag.removeFrom(this.map)
        this.flag = new Marker(this.latlng, {
            interactive: true,
            draggable: true,
            keyboard: false,
            icon: new DivIcon({
                className: className,
                html: html,
                iconSize: [44, 22],
                iconAnchor: [22, 11]
            })
        }).addTo(this.map);

        // Style the flag with it's own color
        this.flag.getElement().style.outline = `3px solid ${this.color}`;

        if (this.nameText) this.nameText.removeFrom(this.layerGroup).remove();
        this.nameText = new Marker(this.latlng, {
            interactive: false,
            keyboard: false,
            icon: new DivIcon({
                className: "objText",
                keyboard: false,
                html: this.name,
                iconSize: [300, 20],
                iconAnchor: App.userSettings.circlesFlags ? [150, 38] : [150, 32],
                shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
                shadowSize: [0, 0],
            })
        }).addTo(this.map);

    }




    updatePosition(position) {

        let className = "flag main unselectable";
        let html = "";
           
        if (App.userSettings.circlesFlags) className += " circleFlag";

        if (this.isMain) className += " main";
        else html = position+1

        // Refresh the cluster icon
        this.flag.setIcon(new DivIcon({
            className: className,
            html: html,
            iconSize: [44, 22],
            iconAnchor: [22, 11]
        }));
    }

    delete(){
        this.nameText.removeFrom(this.layerGroup).remove();
        this.flag.removeFrom(this.layerGroup).remove();
        this.flags.forEach(flag => flag.delete())
    }

    _handleClick(){
        if (!this.isMain) return;
        const DIALOG = document.getElementById("mainInformation");
        const ROTATIONINPUT = document.getElementById('protectionRotation');
        const SIZEINPUT = document.getElementById('protectionSize');
        const HANDLE = DIALOG.querySelector('.dialogTitle');
        let isDragging = false;
        let offsetX, offsetY;
        this.dialogIsOpen = true

        HANDLE.addEventListener('mousedown', (e) => {
            isDragging = true;
            offsetX = e.clientX - DIALOG.offsetLeft;
            offsetY = e.clientY - DIALOG.offsetTop;
            HANDLE.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            DIALOG.style.left = `${e.clientX - offsetX}px`;
            DIALOG.style.top = `${e.clientY - offsetY}px`;
            DIALOG.style.margin = '0'; // Override default centering
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
            HANDLE.style.cursor = 'grab';
        });

        SIZEINPUT.value = this.protectionZone.size;
        ROTATIONINPUT.value = this.protectionZone.rotation;

        const handleSizeChange = (e) => { this.protectionZone.setSize(e.target.value); };
        const handleRotationChange = (e) => { this.protectionZone.setRotation(e.target.value); };

        SIZEINPUT.addEventListener('input', handleSizeChange);
        ROTATIONINPUT.addEventListener('input', handleRotationChange);

        DIALOG.addEventListener("close", () => {
            SIZEINPUT.removeEventListener('input', handleSizeChange);
            ROTATIONINPUT.removeEventListener('input', handleRotationChange);
            this.dialogIsOpen = false;
            this.protectionZone.hide();
        });

        DIALOG.showModal();
    }
    _handleDoubleClick(){ return false; }
    _handleContextMenu(){
        if (this.isMain) return;
        App.menu.removeClusterFromDOM(this.lane.number-1, this.position);
        App.layer.removeCluster(this.lane.number-1, this.position);
        console.log(this.lane.clusters)
    }
    _handleMouseOver(){
        if (this.protectionZone) this.protectionZone.show();
    }
    _handleMouseOut(){
        if (this.protectionZone) this.protectionZone.hide();
    }
    _handleDrag(event) {
        this.setLatlng(event.latlng);
    }
    _handleDragEnd() {
        if (this.isMain) return;
        let shouldSnap = this.lane.layer.checkForSnapping(this);
        if (shouldSnap) this.setLatlng(shouldSnap);
    }

    setLatlng(latlng) {
        this.flag.setLatLng(latlng);
        this.nameText.setLatLng(latlng);
        this.latlng = latlng;
        this.flags.forEach(flag => { flag.updatePath(); });
        if (this.isMain) this.protectionZone.setLatlng(latlng);
        App.layer.updatePaths();
    }


}