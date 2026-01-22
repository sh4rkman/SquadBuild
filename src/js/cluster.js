import { DivIcon, Marker } from "leaflet";
import { App } from "../app.js";
import { Flag } from "./flag.js";
import { ProtectionZone } from "./protectionzone.js";
import i18next from "i18next";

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
        this.linkedFlags = [];
        this.init();
        this.initHandlers();
    }

    init() {
        this.updateMarker("flag circleFlag main unselectable");
        if (this.isMain) this.initZones();
        if (this.isMain) this.flag.getElement().style.backgroundImage = "url('/main.webp')";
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
        const angle = Math.random() * 360; // Random angle between 0 and 360 degrees
        const distance = 5 + Math.random() * 10; // Random distance between 5 and 15 units
        const angleRad = angle * (Math.PI / 180);
        
        const latOffset = distance * Math.cos(angleRad);
        const lngOffset = distance * Math.sin(angleRad);
        
        let flagLatLng = {
            lat: this.latlng.lat + latOffset, 
            lng: this.latlng.lng + lngOffset
        };
        
        this.flags.push(new Flag(this.map, this, flagLatLng, `${i18next.t("flag")} ${id+1}`, id, this.color));
    }

    removeFlag(id) {
        this.flags[id].delete();
        this.flags.splice(id, 1);
        this.recalcPositions();
    }

    // Recalc position for remaining flags
    recalcPositions(){
        this.flags.forEach((flag, index) => {
            flag.updatePosition(index);
        });
    }

    show(){
        this.flag.addTo(this.map.layerGroup);
        this.flags.forEach(flag => { flag.show(); });
    }

    hide() {
        this.flag.removeFrom(this.map.layerGroup);
        this.flags.forEach(flag => { flag.hide(); });
    }

    updateMarker(className){

        let html = this.isMain ? "" : this.position+1; 

        if (this.flag) this.flag.removeFrom(this.map);
        this.flag = new Marker(this.latlng, {
            interactive: true,
            draggable: true,
            keyboard: false,
            icon: new DivIcon({
                className: className,
                html: html,
                //iconSize: [44, 44],
                //iconAnchor: [22, 22]
            })
        }).addTo(this.map.layerGroup);

        // Style the flag with it's own color
        this.flag.getElement().style.outline = `3px solid ${this.color}`;

        let name; 
        if (this.name != "") name = `<span data-i18n="common:map.${this.name}">${i18next.t("common:map." + this.name)}</span> <span data-i18n="common:map.main">${i18next.t("common:map.main")}</span>`;
        else name = "";

        if (this.nameText) this.nameText.removeFrom(this.layerGroup).remove();
        this.nameText = new Marker(this.latlng, {
            interactive: false,
            keyboard: false,
            icon: new DivIcon({
                className: "objText",
                keyboard: false,
                html: name,
                iconSize: [300, 20],
                iconAnchor: App.userSettings.circlesFlags ? [150, 38] : [150, 32],
                shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
                shadowSize: [0, 0],
            })
        }).addTo(this.map.layerGroup);

    }




    updatePosition(position) {

        let className = "flag main unselectable";
        let html = "";
           
        if (App.userSettings.circlesFlags) className += " circleFlag";

        if (this.isMain) className += " main";
        else html = position+1;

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
        this.flags.forEach(flag => flag.delete());
        this.linkedFlags.forEach(flag => { flag.unlink(); });
    }

    unlink(flagToUnlink) {
        this.linkedFlags = this.linkedFlags.filter(flag => flag !== flagToUnlink);
    }


    _handleClick(){
        if (!this.isMain) return;
        const DIALOG = document.getElementById("mainInformation");
        const TYPEINPUT = document.getElementById("protectionType");
        const RADIUSINPUT = document.getElementById("protectionRadius");
        const ROTATIONINPUT = document.getElementById("protectionRotation");
        const SIZEINPUTX = document.getElementById("protectionSizeX");
        const SIZEINPUTY = document.getElementById("protectionSizeY");
        const NODEPLOYINPUT = document.getElementById("noDeployRadius");
        const HANDLE = DIALOG.querySelector(".dialogTitle");

        let isDragging = false;
        let offsetX, offsetY;
        this.dialogIsOpen = true;

        HANDLE.addEventListener("mousedown", (e) => {
            isDragging = true;
            offsetX = e.clientX - DIALOG.offsetLeft;
            offsetY = e.clientY - DIALOG.offsetTop;
            HANDLE.style.cursor = "grabbing";
        });

        document.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            DIALOG.style.left = `${e.clientX - offsetX}px`;
            DIALOG.style.top = `${e.clientY - offsetY}px`;
            DIALOG.style.margin = "0"; // Override default centering
        });

        document.addEventListener("mouseup", () => {
            isDragging = false;
            HANDLE.style.cursor = "grab";
        });

        SIZEINPUTX.value = this.protectionZone.sizeX;
        SIZEINPUTY.value = this.protectionZone.sizeY;
        ROTATIONINPUT.value = this.protectionZone.rotation;
        TYPEINPUT.value = this.protectionZone.type;
        RADIUSINPUT.value = this.protectionZone.radius;
        NODEPLOYINPUT.value = this.protectionZone.noDeployRadius;

        const refreshUIButtons = (type) => {
            if (type === "circle") {
                RADIUSINPUT.closest(".formGroup").style.display = "block";
                ROTATIONINPUT.closest(".formGroup").style.display = "none";
                SIZEINPUTX.closest(".formGroup").style.display = "none";
                SIZEINPUTY.closest(".formGroup").style.display = "none";
                NODEPLOYINPUT.closest(".formGroup").style.display = "block";
            } else if (type === "rectangle") {
                RADIUSINPUT.closest(".formGroup").style.display = "none";
                ROTATIONINPUT.closest(".formGroup").style.display = "block";
                SIZEINPUTX.closest(".formGroup").style.display = "block";
                SIZEINPUTY.closest(".formGroup").style.display = "block";
                NODEPLOYINPUT.closest(".formGroup").style.display = "block";
            }
        };

        const handleSizeXChange = (e) => { this.protectionZone.setRectX(e.target.valueAsNumber); };
        const handleSizeYChange = (e) => { this.protectionZone.setRectY(e.target.valueAsNumber); };
        const handleRotationChange = (e) => { this.protectionZone.setRotation(e.target.valueAsNumber); };
        const handleRadiusChange = (e) => { this.protectionZone.setRadius(e.target.valueAsNumber); };
        const handleNoDeployRadiusChange = (e) => { this.protectionZone.setNoDeployRadius(e.target.valueAsNumber); };
        const handleTypeChange = (e) => { 
            refreshUIButtons(e.target.value);
            this.protectionZone.setType(e.target.value);
        };

                    
        refreshUIButtons(this.protectionZone.type);

        SIZEINPUTX.addEventListener("input", handleSizeXChange);
        SIZEINPUTY.addEventListener("input", handleSizeYChange);
        ROTATIONINPUT.addEventListener("input", handleRotationChange);
        TYPEINPUT.addEventListener("change", handleTypeChange);
        RADIUSINPUT.addEventListener("input", handleRadiusChange);
        NODEPLOYINPUT.addEventListener("input", handleNoDeployRadiusChange);
        

        DIALOG.addEventListener("close", () => {
            SIZEINPUTX.removeEventListener("input", handleSizeXChange);
            SIZEINPUTY.removeEventListener("input", handleSizeYChange);
            ROTATIONINPUT.removeEventListener("input", handleRotationChange);
            TYPEINPUT.removeEventListener("change", handleTypeChange);
            RADIUSINPUT.removeEventListener("input", handleRadiusChange);
            NODEPLOYINPUT.removeEventListener("input", handleNoDeployRadiusChange);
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
    }
    _handleMouseOver(){
        this.protectionZone?.show();
        this.lane?.polyline.showMeasurements({ minPixelDistance: 50, scaling: this.map.mapToGameScale });
    }
    _handleMouseOut(){
        this.protectionZone?.hide();
        this.lane?.polyline.hideMeasurements();
    }
    _handleDrag(event) {
        event = this.map.keepOnMap(event, 1);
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
        this.linkedFlags.forEach(flag => { flag.updatePath(); });
        if (this.isMain) this.protectionZone.setLatlng(latlng);
        App.layer.updatePaths();
    }

}