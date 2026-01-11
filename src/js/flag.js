import { App } from "../app.js";
import { DivIcon, Marker, Polyline } from "leaflet";
import { Capzone } from "./capzone.js"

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
        this.updateMarker(`flag main unselectable`, this.name);
        this.polyline = new Polyline([this.latlng, this.cluster.latlng ], {
            color: this.color,
            opacity: 0.75,
            weight: 3,
            dashArray: '5, 10',
            showMeasurements: true,
            measurementOptions: {
                minPixelDistance: 50,
                scaling: this.map.mapToGameScale,
            }
        }).addTo(this.map);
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

        if(this.flag) this.flag.removeFrom(this.map)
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
        }).addTo(this.map);

        // Style the flag with it's own color
        this.flag.getElement().style.outline = `2px dashed ${this.color}`;

        if(this.nameText) this.nameText.removeFrom(this.map).remove();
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
        }).addTo(this.map);

    }

    
    updatePosition(position) {

        this.position = position;
    
        let className = "flag main unselectable";
           
        //if (App.userSettings.circlesFlags) className += " circleFlag";

        // Refresh the flag icon
        this.flag.setIcon(new DivIcon({
            className: className,
            html: position+1,
            iconSize: [38, 18],
            iconAnchor: [19, 9]
        }));
    }

    updatePath(){
        this.polyline.setLatLngs([this.latlng, this.cluster.latlng])
    }

    delete(){
        this.polyline.removeFrom(this.map).remove();
        this.flag.removeFrom(this.map).remove();
        this.nameText.removeFrom(this.map).remove();
        this.capZone.delete();
        
        //this.cluster.flags.splice(this.position, 1);
        //this.cluster.recalcPositions(this.position);
    }

    _handleClick(){
        const DIALOG = document.getElementById("flagInformation");
        const HANDLE = DIALOG.querySelector('.dialogTitle');
        const NAMEIMPUT = document.getElementById('name');
        const SIZEINPUT = document.getElementById('size');

        SIZEINPUT.value = this.capZone.size;
        NAMEIMPUT.value = this.name;

        this.dialogIsOpen = true;
        this.capZone.show();
        this.nameText.setOpacity(1);

        let isDragging = false;
        let offsetX, offsetY;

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

        const handleSizeChange = (e) => {
            this.capZone.size = e.target.value;
            this.capZone.circle.setRadius(e.target.value * App.minimap.gameToMapScale);
        };

        const handleNameChange = (e) => { this.setName(e.target.value) };

        SIZEINPUT.addEventListener('input', handleSizeChange);
        NAMEIMPUT.addEventListener('input', handleNameChange);

        DIALOG.addEventListener("close", () => {
            this.dialogIsOpen = false;
            this.capZone.hide();
            this.nameText.setOpacity(0);
            SIZEINPUT.removeEventListener('input', handleSizeChange);
            NAMEIMPUT.removeEventListener('input', handleNameChange);
        });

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
    _handleMouseOut(){ 
        this.capZone.hide(); 
    }
    _handleDrag(event) {
        this.nameText.setLatLng(event.latlng)
        this.latlng = event.latlng;
        this.capZone.circle.setLatLng(event.latlng)
        this.updatePath();
    }

    setName(name){
        this.name = name;
        const icon = this.nameText.getIcon();
        icon.options.html = name;
        this.nameText.setIcon(icon);
        // disable for now: it
        //App.menu.setNameFlagFromDOM(this.cluster.lane.number-1, this.cluster.position, this.position, name);
    }


    show() {
        this.flag.addTo(this.map);
        this.nameText.addTo(this.map);
        this.polyline.addTo(this.map);
        this.capZone.show();
    }

    hide() {
        this.flag.removeFrom(this.map);
        this.nameText.removeFrom(this.map);
        this.polyline.removeFrom(this.map);
        this.capZone.hide();
    }

}