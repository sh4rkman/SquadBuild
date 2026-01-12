// import { DivIcon, Marker, Circle, LayerGroup, Rectangle } from "leaflet";
// import { App } from "../app.js";
// import i18next from "i18next";

// export class SquadObjective {

//     constructor(map, latlng, isMain, name, position, color = "rgb(104, 104, 104)") {
//         this.map = map;
//         this.latlng = latlng;
//         this.name = name;
//         this.isMain = isMain;
//         this.position = position;
//         this.color = color;

//         this.capZones = new LayerGroup();

//         this.isHidden = false;
//         this.isNext = false;
//         this.percentage = "";

//         let html = "";
        
//         this.nameText = new Marker(latlng, {
//             interactive: false,
//             keyboard: false,
//             icon: new DivIcon({
//                 className: "objText",
//                 keyboard: false,
//                 html: "caca",
//                 iconSize: [300, 20],
//                 iconAnchor: App.userSettings.circlesFlags ? [150, 38] : [150, 32],
//                 shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
//                 shadowSize: [0, 0],
//             })
//         }).addTo(map);

//         // Temporary icon to avoid 404s on leaflet shadow marker
//         let tempIcon = new DivIcon({
//             shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
//             shadowSize: [0, 0],
//         });

//         this.flag = new Marker(latlng,
//             {
//                 icon : tempIcon,
//                 interactive: true,
//                 draggable: true
//             }).addTo(this.map);

//         console.warn("FLAG CREATED WITH COLOR :", this.color)
//         this.updateMarker(`flag circleFlag main unselectable ${this.color}`, this.name);

//         this.updateMainIcon();

//         this.flag.on("click", this._handleClick, this);
//         this.flag.on("contextmenu", this._handleContextMenu, this);
//         this.flag.on("dblclick", this._handleDoubleClick, this);
//         this.flag.on("pointerover", this._handleMouseOver, this);
//         this.flag.on("pointerout", this._handleMouseOut, this);
//         this.flag.on("drag", this._handleDrag, this);
//     }

//     _handleDrag(event) {
//         this.nameText.setLatLng(event.latlng)
//         this.latlng = event.latlng;
//         App.layer.updatePaths();
//     }


//     updateMainIcon() {
//         if (!this.isMain) return;

//         let dropdownSelector, fileName;

//         if (this.objectName === "00-Team1 Main") {
//             dropdownSelector = ".dropbtn8";
//         } else {
//             dropdownSelector = ".dropbtn10";
//         }

//         fileName = $(dropdownSelector).val();
//         if (!fileName || !App.userSettings.enableFactions) fileName = "main";
//         if (App.userSettings.circlesFlags) fileName = `circles/${fileName}`;
//         this.flag.getElement().style.backgroundImage = `url('/img/flags/${fileName}.webp')`;
//     }


//     select(){
//         let position = null;
//         let html = "";
//         let className = "flag selected";
//         this.isNext = false;
//         this.flag.removeFrom(this.layerGroup).remove();

//         if (App.userSettings.circlesFlags) className += " circleFlag";
    
//         if (this.isMain) {
//             className += " main";
//         } else {
//             position = Math.abs(this.layer.startPosition - this.position);
//             html = position;
//         }

//         this.updateMarker(className, html);

//         this.isSelected = true;
//         this.flag.on("click", this._handleClick, this);
//         this.flag.on("contextmenu", this._handleContextMenu, this);
//         this.flag.on("dblclick", this._handleDoubleClick, this);
//         this.flag.on("pointerover", this._handleMouseOver, this);
//         this.flag.on("pointerout", this._handleMouseOut, this);
//     }


//     updateMarker(className, html){
//         let nameTextClassName = "objText";

//         this.flag.removeFrom(this.map)
//         this.flag = new Marker(this.latlng, {
//             interactive: true,
//             draggable: true,
//             keyboard: false,
//             icon: new DivIcon({
//                 className: className,
//                 html: this.position,
//                 iconSize: [44, 22],
//                 iconAnchor: [22, 11]
//             })
//         }).addTo(this.map);

//         // Style the flag with it's own color
//         this.flag.getElement().style.outline = `3px solid ${this.color}`;

//         // if (!this.isMain){ 
//         //     html = this.name;
//         // } else {

//         //     nameTextClassName += " main";

//         //     if (process.env.DISABLE_FACTIONS != "true" && App.userSettings.enableFactions) {

//         //         if (this.objectName === "00-Team1 Main") {
//         //             html = `<span><span data-i18n="common:team1">${i18next.t("team1", { ns: "common" })}</span>`;
//         //             if ($(".dropbtn8").val() != null) html += ` : <span data-i18n="factions:${$(".dropbtn8").val()}">${i18next.t($(".dropbtn8").val(), { ns: "factions" })}</span>`;
//         //         } else {
//         //             html = `<span><span data-i18n="common:team2">${i18next.t("team2", { ns: "common" })}</span>`;
//         //             if ($(".dropbtn10").val() != null) html += ` : <span data-i18n="factions:${$(".dropbtn10").val()}">${i18next.t($(".dropbtn10").val(), { ns: "factions" })}</span>`;
//         //         }
//         //         html += "</span>";

//         //     } else {
//         //         if (this.objectName === "00-Team1 Main") html = `<span data-i18n="common:team1">${i18next.t("team1", { ns: "common" })}</span>`;
//         //         else html = `<span data-i18n="common:team2">${i18next.t("team2", { ns: "common" })}</span>`;
//         //     }
//         // }

//         this.nameText.removeFrom(this.layerGroup).remove();
//         this.nameText = new Marker(this.latlng, {
//             interactive: false,
//             keyboard: false,
//             icon: new DivIcon({
//                 className: nameTextClassName,
//                 keyboard: false,
//                 html: this.name,
//                 iconSize: [300, 20],
//                 iconAnchor: App.userSettings.circlesFlags ? [150, 38] : [150, 32],
//                 shadowUrl: "../img/icons/markers/weapons/marker_shadow.webp",
//                 shadowSize: [0, 0],
//             })
//         }).addTo(this.map);

//         this.updateMainIcon();

//     }


//     createCapZone(cap){
//         const CZOPACITY = 0;
//         const CZFILLOPACITY = 0;
//         const CZCOLOR = "rgb(255, 255, 255)";
//         const CZWEIGHT = 2;

//         const CZOPTIONS = {
//             color: CZCOLOR,
//             opacity: CZOPACITY,
//             fillColor: CZCOLOR,
//             fillOpacity: CZFILLOPACITY,
//             weight: CZWEIGHT,
//             className: "capZone"
//         };


//         // Capzone location whatever shape it has
//         let location_x = -(cap.location_x - this.layer.offset_x) / 100 * -this.layer.map.gameToMapScale;
//         let location_y = (cap.location_y - this.layer.offset_y) / 100 * -this.layer.map.gameToMapScale;

//         // Capzone is a Sphere
//         if (cap.isSphere) {
//             let latlng = [location_y , location_x];
//             let radius = cap.sphereRadius / 100 * this.layer.map.gameToMapScale;
//             let capZone = new Circle(latlng, {
//                 radius: radius,
//                 ...CZOPTIONS,
//             }).addTo(this.layer.activeLayerMarkers);
//             this.capZones.addLayer(capZone);
//             return;
//         }

//         // Capzone is a Rectangle/Capsule
//         if (cap.isBox || cap.isCapsule) {
//             let rectangleRadiusX;
//             let rectangleRadiusY;
//             let totalRotation = cap.boxExtent.rotation_z;

//             // If object is on his side (often the case for capsules) take x/y/z in account 
//             // Sometime it can be -89.98 or 90.04 so we need to take a range
//             if (Math.abs(cap.boxExtent.rotation_y) > 89 && Math.abs(cap.boxExtent.rotation_y) < 91) {
//                 if (cap.boxExtent.rotation_y > 0) {
//                     totalRotation -= cap.boxExtent.rotation_x + cap.boxExtent.rotation_y;
//                 } else {
//                     totalRotation += cap.boxExtent.rotation_x + cap.boxExtent.rotation_y;
//                 }
//             }

//             // Cap radiis
//             if (cap.isBox) {
//                 rectangleRadiusX = (cap.boxExtent.extent_x / 100) * cap.boxExtent.scaling_x * -this.layer.map.gameToMapScale;
//                 rectangleRadiusY = (cap.boxExtent.extent_y / 100) * cap.boxExtent.scaling_y * -this.layer.map.gameToMapScale;
//             }
//             else if (cap.isCapsule) {
//                 rectangleRadiusX = cap.capsuleRadius / 100 * -this.layer.map.gameToMapScale;
//                 rectangleRadiusY = (cap.capsuleLength - cap.capsuleRadius) / 100 * -this.layer.map.gameToMapScale;
//             }

//             // Cap Zone bounds
//             let capNWCorner = [(location_y + rectangleRadiusY) , (location_x + rectangleRadiusX)];
//             let capSECorner = [(location_y - rectangleRadiusY), (location_x - rectangleRadiusX)];
//             let capBounds = [capNWCorner, capSECorner];

//             let capZone = new Rectangle(capBounds, {...CZOPTIONS}).addTo(this.layer.activeLayerMarkers);
//             this.capZones.addLayer(capZone);
        
//             // For capsules we'll need to create 2 circles aswell
//             if (cap.isCapsule) {
//                 let latSphere1 = (capZone.getBounds().getNorthEast().lat + capZone.getBounds().getNorthWest().lat ) / 2;
//                 let lngSphere1 = (capZone.getBounds().getNorthEast().lng + capZone.getBounds().getNorthWest().lng ) / 2;
//                 let latlng1 = { lat: latSphere1, lng: lngSphere1 };

//                 let latSphere2 = (capZone.getBounds().getSouthEast().lat + capZone.getBounds().getSouthWest().lat ) / 2;
//                 let lngSphere2 = (capZone.getBounds().getSouthEast().lng + capZone.getBounds().getSouthWest().lng ) / 2;
//                 let latlng2 = { lat: latSphere2, lng: lngSphere2 };

//                 let circle1 = new Circle(latlng1, {
//                     radius: cap.capsuleRadius / 100 * this.layer.map.gameToMapScale,
//                     ...CZOPTIONS,
//                 }).addTo(this.layer.activeLayerMarkers);
//                 this.capZones.addLayer(circle1);

//                 let circle2 = new Circle(latlng2, {
//                     radius: cap.capsuleRadius / 100 * this.layer.map.gameToMapScale,
//                     ...CZOPTIONS,
//                 }).addTo(this.layer.activeLayerMarkers);
//                 this.capZones.addLayer(circle2);

//                 // Only rotate the circles if the capsule is not vertical
//                 if (cap.capsuleLength != cap.capsuleRadius) {
//                     this.layer.rotateCircle(circle1, totalRotation, capZone.getCenter());
//                     this.layer.rotateCircle(circle2, totalRotation, capZone.getCenter());
//                 }
//             }

//             this.layer.rotateRectangle(capZone, totalRotation);
//             this.capZones.addLayer(capZone);
//         }

//     }


//     updatePosition(position) {

//         let className = "flag main unselectable";
//         let html = "";
           
//         if (App.userSettings.circlesFlags) className += " circleFlag";

//         if (this.isMain) className += " main";
//         else html = position

//         // Refresh the flag icon
//         this.flag.setIcon(new DivIcon({
//             className: className,
//             html: html,
//             iconSize: [44, 22],
//             iconAnchor: [22, 11]
//         }));
//     }

//     _handleClick(){
//         clearTimeout(this.mouseOverTimeout);
//         if (!this.layer.isRandomized) return;
//         this.layer._handleFlagClick(this);
//     }

    
//     _handleDoubleClick(){
//         return false;
//     }

    
//     _handleContextMenu(e){}

//     _handleMouseOver() {
//         // If the user has the capzones on hover setting enabled, show them
//         if (App.userSettings.capZoneOnHover) {
//             if (this.layer.map.getZoom() > this.layer.map.detailedZoomThreshold){
//                 this.revealCapZones();
//             }
//         }
//     }

//     _handleMouseOut(){
//         // Cancel the timeout if the user moves the mouse out before 1 second
//         clearTimeout(this.mouseOverTimeout);
//         if (App.userSettings.capZoneOnHover) this.hideCapZones();
//     }



//     delete(){
//         this.nameText.removeFrom(this.layerGroup).remove();
//         //this.percentageText?.removeFrom(this.layerGroup).remove();
//         this.flag.removeFrom(this.layerGroup).remove();
//     }
// }