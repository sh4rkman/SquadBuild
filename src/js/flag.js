import { App } from "../app.js";
import { DivIcon, Marker, Polyline } from "leaflet";
import { Capzone } from "./capzone.js";

export class Flag {

    constructor(map, cluster, latlng, name, position, color = "rgb(104, 104, 104)") {
        this.map = map;
        this.latlng = latlng;
        this.name = name;
        this.position = position;
        this.color = color;
        this.cluster = cluster;
        this.init();
        this.initHandlers();
    }

    init() {

        this.capZone = new Capzone(this.map, this, this.latlng, 50);
        this.updateMarker("flag main unselectable", this.name);
        this.polyline = new Polyline([this.latlng, this.cluster.latlng ], {
            color: this.color,
            opacity: 0.75,
            weight: 3,
            dashArray: "5, 10",
            showMeasurements: true,
            measurementOptions: {
                minPixelDistance: 50,
                scaling: this.map.mapToGameScale,
            }
        }).addTo(this.map.layerGroup);

        this.polylineLink = new Polyline([], {
            color: this.color,
            opacity: 0.75,
            weight: 3,
            dashArray: "5, 10",
            showMeasurements: true,
            measurementOptions: {
                minPixelDistance: 50,
                scaling: this.map.mapToGameScale,
            }
        }).addTo(this.map.layerGroup);
    }


    initHandlers(){
        // Events
        this.flag.on("click", this._handleClick, this);
        this.flag.on("contextmenu", this._handleContextMenu, this);
        this.flag.on("dblclick", this._handleDoubleClick, this);
        this.flag.on("pointerover", this._handleMouseOver, this);
        this.flag.on("pointerout", this._handleMouseOut, this);
        this.flag.on("drag", this._handleDrag, this);
    }


    updateMarker(className){
        let nameTextClassName = "objText";

        if (this.flag) this.flag.removeFrom(this.map);
        this.flag = new Marker(this.latlng, {
            interactive: true,
            draggable: true,
            keyboard: false,
            icon: new DivIcon({
                className: className,
                html: this.position+1,
                iconSize: [38, 18],
                iconAnchor: [19, 9]
            })
        }).addTo(this.map.layerGroup);

        // Style the flag with it's own color
        this.flag.getElement().style.outline = `2px dashed ${this.color}`;

        if (this.nameText) this.nameText.removeFrom(this.map).remove();
        this.nameText = new Marker(this.latlng, {
            interactive: false,
            keyboard: false,
            opacity: 0,
            icon: new DivIcon({
                className: nameTextClassName,
                keyboard: false,
                html: this.name,
                iconSize: [300, 20],
                iconAnchor: [150, 32],
                shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
                shadowSize: [0, 0],
            })
        }).addTo(this.map.layerGroup);

    }

    
    updatePosition(position) {

        this.position = position;
    
        let className = "flag main unselectable";
           

        // Refresh the flag icon
        this.flag.setIcon(new DivIcon({
            className: className,
            html: position+1,
            iconSize: [38, 18],
            iconAnchor: [19, 9]
        }));
    }

    updatePath(){
        this.polyline.setLatLngs([this.latlng, this.cluster.latlng]);
        if (this.linkedCluster && this.polylineLink) {
            this.polylineLink.setLatLngs([this.latlng, this.linkedCluster.latlng]);
            this.polylineLink.addTo(this.map.layerGroup);
        } else {
            this.polylineLink?.removeFrom(this.map.layerGroup);
        }
        
    }

    delete(){
        this.polyline.removeFrom(this.map.layerGroup).remove();
        this.flag.removeFrom(this.map.layerGroup).remove();
        this.nameText.removeFrom(this.map.layerGroup).remove();
        this.polylineLink.removeFrom(this.map.layerGroup).remove();
        this.capZone.delete();
    }

    _handleClick(){
        const DIALOG = document.getElementById("flagInformation");
        const HANDLE = DIALOG.querySelector(".dialogTitle");
        const NAMEIMPUT = document.getElementById("name");
        const RECTXINPUT = document.getElementById("capZoneSizeX");
        const RECTYINPUT = document.getElementById("capZoneSizeY");
        const TYPEINPUT = document.getElementById("capZoneType");
        const RADIUSINPUT = document.getElementById("capZoneRadius");
        const ROTATIONINPUT = document.getElementById("capZoneRotation");
        const CAPSXINPUT = document.getElementById("capZoneCapsuleX");
        const CAPSYINPUT = document.getElementById("capZoneCapsuleY");
        const CAPSROTATIONINPUT = document.getElementById("capZoneCapsuleRotation");
        const LINKINPUT = document.getElementById("flagLink");
        
        const lanes = this.cluster.lane.layer.lanes;
        LINKINPUT.innerHTML = ""; // clear existing options
        const placeholder = document.createElement("option");
        placeholder.textContent = "Nothing";
        placeholder.value = "";
        placeholder.disabled = false;
        placeholder.selected = true;
        LINKINPUT.appendChild(placeholder);

        // ✅ Populate lanes and clusters
        lanes.forEach(lane => {
            if (lane === this.cluster.lane) return; // can't link to the same lane

            const group = document.createElement("optgroup");
            group.label = `Lane ${lane.number}`;

            lane.clusters.forEach(cluster => {
                const option = document.createElement("option");

                // store lane + cluster in value
                option.value = JSON.stringify({ lane: lane.number, cluster: cluster.position });
                option.textContent = `L${lane.number}: Cluster ${cluster.position + 1}`;

                // if this is the current cluster, disable it
                if (cluster === this.cluster) {
                    option.disabled = true;
                    option.textContent += " (current)";
                }

                // Pre-select the already linked cluster
                if (this.linkedCluster && cluster.position === this.linkedCluster.position && lane.number === this.linkedCluster.lane.number) {
                    option.selected = true;
                }

                group.appendChild(option);
            });

            LINKINPUT.appendChild(group);
        });

        
        RECTXINPUT.value = this.capZone.rectX;
        RECTYINPUT.value = this.capZone.rectY;
        CAPSXINPUT.value = this.capZone.capsX;
        CAPSYINPUT.value = this.capZone.capsY;
        ROTATIONINPUT.value = this.capZone.rotation;
        CAPSROTATIONINPUT.value = this.capZone.capsRotation;
        TYPEINPUT.value = this.capZone.type;
        RADIUSINPUT.value = this.capZone.radius;
        NAMEIMPUT.value = this.name;
        

        
        this.dialogIsOpen = true;
        this.capZone.show();
        this.nameText.setOpacity(1);

        let isDragging = false;
        let offsetX, offsetY;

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
            DIALOG.style.margin = "0";
        });

        document.addEventListener("mouseup", () => {
            isDragging = false;
            HANDLE.style.cursor = "grab";
        });

        const refreshUIButtons = (type) => {
            if (type === "circle") {
                RADIUSINPUT.closest(".formGroup").style.display = "block";
                ROTATIONINPUT.closest(".formGroup").style.display = "none";
                CAPSROTATIONINPUT.closest(".formGroup").style.display = "none";
                RECTXINPUT.closest(".formGroup").style.display = "none";
                RECTYINPUT.closest(".formGroup").style.display = "none";
                CAPSXINPUT.closest(".formGroup").style.display = "none";
                CAPSYINPUT.closest(".formGroup").style.display = "none";
            } else if (type === "rectangle") {
                RADIUSINPUT.closest(".formGroup").style.display = "none";
                CAPSXINPUT.closest(".formGroup").style.display = "none";
                CAPSYINPUT.closest(".formGroup").style.display = "none";
                ROTATIONINPUT.closest(".formGroup").style.display = "block";
                CAPSROTATIONINPUT.closest(".formGroup").style.display = "none";
                RECTXINPUT.closest(".formGroup").style.display = "block";
                RECTYINPUT.closest(".formGroup").style.display = "block";
            } else {
                RECTXINPUT.closest(".formGroup").style.display = "none";
                RECTYINPUT.closest(".formGroup").style.display = "none";
                RADIUSINPUT.closest(".formGroup").style.display = "none";
                ROTATIONINPUT.closest(".formGroup").style.display = "none";
                CAPSXINPUT.closest(".formGroup").style.display = "block";
                CAPSYINPUT.closest(".formGroup").style.display = "block";
                CAPSROTATIONINPUT.closest(".formGroup").style.display = "block";
            }
        };

        const handleNameChange = (e) => { this.setName(e.target.value); };
        const handleLink = (e) => { 
            // "Nothing" default option
            if (e.target.value === "") {
                this.unlink();
                return;
            }
            const data = JSON.parse(e.target.value);  
            this.linkTo(data.lane, data.cluster);
        };
        const handleSizeXChange = (e) => { this.capZone.setRectX(e.target.value); };
        const handleSizeYChange = (e) => { this.capZone.setRectY(e.target.value); };
        const handleCapsXChange = (e) => { this.capZone.setCapsX(e.target.value); };
        const handleCapsYChange = (e) => { this.capZone.setCapsY(e.target.value); };
        const handleRotationChange = (e) => { this.capZone.setRotation(e.target.value); };
        const handleCapsRotationChange = (e) => { this.capZone.setCapsRotation(e.target.value); };
        const handleRadiusChange = (e) => { this.capZone.setRadius(e.target.value); };
        const handleTypeChange = (e) => { 
            refreshUIButtons(e.target.value);
            this.capZone.setType(e.target.value);
        };

        LINKINPUT.addEventListener("input", handleLink);
        RECTXINPUT.addEventListener("input", handleSizeXChange);
        RECTYINPUT.addEventListener("input", handleSizeYChange);
        NAMEIMPUT.addEventListener("input", handleNameChange);
        ROTATIONINPUT.addEventListener("input", handleRotationChange);
        TYPEINPUT.addEventListener("change", handleTypeChange);
        RADIUSINPUT.addEventListener("input", handleRadiusChange);
        CAPSXINPUT.addEventListener("input", handleCapsXChange);
        CAPSYINPUT.addEventListener("input", handleCapsYChange);
        CAPSROTATIONINPUT.addEventListener("input", handleCapsRotationChange);


        DIALOG.addEventListener("close", () => {
            this.dialogIsOpen = false;
            this.capZone.hide();
            this.nameText.setOpacity(0);
            LINKINPUT.removeEventListener("input", handleLink);
            RECTXINPUT.removeEventListener("input", handleSizeXChange);
            RECTYINPUT.removeEventListener("input", handleSizeYChange);
            NAMEIMPUT.removeEventListener("input", handleNameChange);
            ROTATIONINPUT.removeEventListener("input", handleRotationChange);
            TYPEINPUT.removeEventListener("change", handleTypeChange);
            RADIUSINPUT.removeEventListener("input", handleRadiusChange);
            CAPSXINPUT.removeEventListener("input", handleCapsXChange);
            CAPSYINPUT.removeEventListener("input", handleCapsYChange);
            CAPSROTATIONINPUT.removeEventListener("input", handleCapsRotationChange);
        });

        refreshUIButtons(this.capZone.type);
        DIALOG.showModal();
    }

    _handleDoubleClick(){ return false; }
    _handleContextMenu(){
        this.cluster.removeFlag(this.position);
        App.menu.removeFlagFromDOM(this.cluster.lane.number-1, this.cluster.position, this.position);
    }
    _handleMouseOver(){ 
        this.nameText.setOpacity(1);
        this.capZone.show();
    }
    _handleMouseOut(){ this.capZone.hide(); }

    _handleDrag(event) {
        event = this.map.keepOnMap(event, 1);
        this.setLatLng(event.latlng);
        this.flag.setLatLng(event.latlng);
    }


    linkTo(laneId, clusterId) {
        //this.unlink();
        this.cluster.lane.layer.lanes[laneId-1].clusters[clusterId].linkedFlags.push(this);
        this.linkedCluster =  this.cluster.lane.layer.lanes[laneId-1].clusters[clusterId];
        this.polylineLink.setStyle({ color: this.linkedCluster.color });
        this.updatePath();
    }

    unlink(){
        if (this.linkedCluster) this.linkedCluster.unlink(this);
        this.linkedCluster = null;
        this.updatePath();
    }

    setName(name){
        this.name = name;
        const icon = this.nameText.getIcon();
        icon.options.html = name;
        this.nameText.setIcon(icon);
        // disable for now: it
        App.menu.setNameFlagFromDOM(this.cluster.lane.number-1, this.cluster.position, this.position, name);
    }

    setLatLng(latlng, redraw){
        this.latlng = latlng;
        this.nameText.setLatLng(latlng);
        this.capZone.setLatLng(latlng);
        this.updatePath();
        if (redraw) this.flag.setLatLng(latlng);
    }


    show() {
        this.flag.addTo(this.map.layerGroup);
        this.nameText.addTo(this.map.layerGroup);
        this.polyline.addTo(this.map.layerGroup);
        this.polylineLink.addTo(this.map.layerGroup);
        this.capZone.show();
    }

    hide() {
        this.flag.removeFrom(this.map.layerGroup);
        this.nameText.removeFrom(this.map.layerGroup);
        this.polyline.removeFrom(this.map.layerGroup);
        this.polylineLink.removeFrom(this.map.layerGroup);
        this.capZone.hide();
    }

}