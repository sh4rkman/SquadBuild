import { App } from "../app.js";
import i18next from "i18next";



const ICON_VISIBLE = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" aria-hidden="true">
    <path d="M224 128C118 128 32 214 32 320C32 426 118 512 224 512L416 512C522 512 608 426 608 320C608 214 522 128 416 128L224 128zM416 224C469 224 512 267 512 320C512 373 469 416 416 416C363 416 320 373 320 320C320 267 363 224 416 224z"/>
    </svg>
    `;

const ICON_HIDDEN = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" aria-hidden="true">
    <path d="M416 192C486.7 192 544 249.3 544 320C544 390.7 486.7 448 416 448L224 448C153.3 448 96 390.7 96 320C96 249.3 153.3 192 224 192L416 192zM608 320C608 214 522 128 416 128L224 128C118 128 32 214 32 320C32 426 118 512 224 512L416 512C522 512 608 426 608 320zM224 400C268.2 400 304 364.2 304 320C304 275.8 268.2 240 224 240C179.8 240 144 275.8 144 320C144 364.2 179.8 400 224 400z"/>
    </svg>
    `;

export default class VerticalMenu {

    constructor(menusContainer) {
        this.menusContainer = menusContainer;
        this.itemIdCounter = 0;
        this.laneCounter = 0;
        
        // Get global add menu elements
        this.addMenuSection = document.querySelector(".add-menu-section");
        this.addMenuForm = document.querySelector(".add-menu-form");
        this.addMenuBtn = document.querySelector(".add-menu-btn");
        
        // Initialize all existing menus
        const allMenus = this.menusContainer.querySelectorAll(".menu-container");
        allMenus.forEach(menuContainer => { this.initializeMenu(menuContainer); });
        
        // Initialize global add menu button
        this.addMenuBtn.addEventListener("click", () => { this.addLane(); });

        // Collapse button
        const toolBar = document.getElementById("toolBar");
        const toggleBtn = document.getElementById("toggleMenu");
        const mapWrapper = document.getElementById("mapWrapper");
        const downloadBtn = document.getElementById("download");
        const tryItBtn = document.getElementById("tryIt");
        const importBtn = document.getElementById("import");
        const saveBtn = document.getElementById("save");
        const verifyBtn = document.getElementById("verify");
        const settingsBtn = document.getElementById("settings");
        const tutorialBtn = document.getElementById("tutorial");

        // On tryIt button clic, open the try it dialog
        tutorialBtn.addEventListener("click", () => {
            document.getElementById("tutorialDialog").showModal();
        });

        // On tryIt button clic, open the try it dialog
        tryItBtn.addEventListener("click", () => {
            document.getElementById("tryItDialog").showModal();
            App.simulate();
        });

        // Simulation Shortcuts
        document.addEventListener("keydown", function (e) {

            // Only if simulation is open
            if (!document.getElementById("tryItDialog").open) return;

            // Shortcuts
            if (e.key === "g" || e.key === "G") App.simulate(true);
            if (e.key === "r" || e.key === "R") App.simulate();
            if (e.key === "l" || e.key === "L") App.simulationMap.laneShown ? App.simulationMap.hideLanes() : App.simulationMap.showLanes();
        });


        toggleBtn.addEventListener("click", () => {
            toolBar.classList.toggle("collapsed");
            toggleBtn.textContent = toolBar.classList.contains("collapsed") ? "‹" : "›";
            toggleBtn.title = toolBar.classList.contains("collapsed") ? "Open menu" : "Close menu";
        });

        mapWrapper.addEventListener("click", (e) => {
            if (e.target.closest(".mapSelector") || e.target.closest(".gamemodeSelector")) return;
            toolBar.classList.toggle("collapsed");
            toggleBtn.textContent = toolBar.classList.contains("collapsed") ? "‹" : "›";
            toggleBtn.title = toolBar.classList.contains("collapsed") ? "Open menu" : "Close menu";
        });

        downloadBtn.addEventListener("click", () => { App.saveMapStateToFile(); });
        saveBtn.addEventListener("click", () => { App.saveMapStatetoURL(); });
        verifyBtn.addEventListener("click", () => { App.layer.LayerValidator.verify(); });
        settingsBtn.addEventListener("click", () => { document.getElementById("helpDialog").showModal(); });

        importBtn.addEventListener("click", () => {
            document.getElementById("fileInput").click(); // opens file dialog
        });

        document.getElementById("fileInput").addEventListener("change", (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
        
            reader.onload = (event) => {
                const content = event.target.result;
                try {
                    const data = JSON.parse(content);
                    App.loadData(data);

                } catch (err) {
                    console.debug("Not valid JSON", err);
                    App.openToast("error", i18next.t("toast.error.fileNotSupported"), "");
                }
            };
            reader.readAsText(file);
        });

        if (window.matchMedia("(max-width: 48em)").matches) this.collapse();

    }
    
    collapse() {
        // Collapse button
        const toolBar = document.getElementById("toolBar");
        const toggleBtn = document.getElementById("toggleMenu");

        toolBar.classList.add("collapsed");
        toggleBtn.textContent = "‹";
        toggleBtn.title = "Open menu";
    }
    
    initializeMenu(container) {
        //const menuContent = container.querySelector('.menu-content');
        const menuItems = container.querySelector(".menu-items");
        const addSection = container.querySelector(".add-section");
        const addItemBtn = container.querySelector(".add-item-btn");
        const headerRemoveBtn = container.querySelector(".menu-header .remove-btn");
        const headerShowHideBtn = container.querySelector(".menu-header .showHide-btn");
        //const collapseBtn = container.querySelector('.collapse-btn');
        const menuHeader = container.querySelector(".menu-header");
        
        // Collapse/Expand lane on header click (except remove button)
        if (menuHeader) {
            menuHeader.addEventListener("click", (e) => {
                // Don't collapse if clicking the remove button
                if (e.target.closest(".remove-btn") || e.target.closest(".showHide-btn")) return;
                this.toggleLaneCollapse(container);
            });
        }
        
        addItemBtn.addEventListener("click", () => {
            this.addCluster(container, addSection, addItemBtn);
        });
        
    
        
        // Event delegation for all buttons
        menuItems.addEventListener("click", (e) => {
            const target = e.target;
            
            // Check if it's a remove button
            if (target.classList.contains("remove-btn")) {
                const subflagItem = target.closest(".subflag-item");
                if (subflagItem) {
                    this.removeFlag(target);
                } else {
                    this.removeCluster(target);
                }
                return;
            }
            
            // Check if it's an add subflag button
            if (target.classList.contains("add-subflag-btn") || target.closest(".add-subflag-btn")) {
                const btn = target.classList.contains("add-subflag-btn") ? target : target.closest(".add-subflag-btn");
                this.addFlag(btn);
                return; // Don't toggle collapse if clicking add
            }
            
            // Check if clicking on menu-item (cluster) - toggle collapse
            const menuItem = target.closest(".menu-item");
            if (menuItem) {
                const menuItemWrapper = menuItem.closest(".menu-item-wrapper");
                if (menuItemWrapper) {
                    this.toggleFlagCollapse(menuItemWrapper.querySelector(".collapse-flag-btn"));
                }
            }
        });
        
        if (headerRemoveBtn) {
            headerRemoveBtn.addEventListener("click", () => {
                App.layer.removeLane(container.dataset.laneId);
                this.laneCounter--;
                container.remove();
                const remainingItems = document.querySelectorAll(".menu-container");
                remainingItems.forEach((item, index) => {
                    item.dataset.laneId = index;
                });
            });
        }

        if (headerShowHideBtn) {
            headerShowHideBtn.dataset.visible = "true";
            headerShowHideBtn.innerHTML = ICON_VISIBLE;
            headerShowHideBtn.setAttribute("aria-pressed", "true");

            headerShowHideBtn.addEventListener("click", () => {
                const laneId = container.dataset.laneId;
                const isVisible = headerShowHideBtn.dataset.visible === "true";

                if (isVisible) {
                    App.layer.lanes[laneId].hide();
                    headerShowHideBtn.innerHTML = ICON_HIDDEN;
                } else {
                    App.layer.lanes[laneId].show();
                    headerShowHideBtn.innerHTML = ICON_VISIBLE;
                }

                headerShowHideBtn.dataset.visible = String(!isVisible);
                headerShowHideBtn.setAttribute("aria-pressed", String(!isVisible));
            });
        }

        
    }
    
    toggleLaneCollapse(container) {
        const collapseBtn = container.querySelector(".collapse-btn");
        const isCollapsed = container.classList.toggle("collapsed");

        collapseBtn.textContent = isCollapsed ? "▶" : "▼";
    }

    
    toggleFlagCollapse(button) {
        const menuItemWrapper = button.closest(".menu-item-wrapper");
        if (!menuItemWrapper) return;
        
        const subflagsContainer = menuItemWrapper.querySelector(".subflags-container");
        const isCollapsed = menuItemWrapper.classList.toggle("flag-collapsed");
        
        if (isCollapsed) {
            subflagsContainer.style.display = "none";
            button.textContent = "▶";
        } else {
            subflagsContainer.style.display = "block";
            button.textContent = "▼";
        }
    }

    
    addCluster(container) {
        const laneNumber = container.getAttribute("data-lane-id");
        const flagNumber = App.layer.lanes[laneNumber].clusters.length;
        const itemText = `${i18next.t("menu.cluster")} ${flagNumber + 1}`;

        App.layer.addCluster(laneNumber, "");

        if (itemText) {
            const menuItems = container.querySelector(".menu-items");
            
            // Create the main menu item wrapper
            const menuItemWrapper = document.createElement("div");
            menuItemWrapper.className = "menu-item-wrapper animate__animated animate__fadeInRight";
            menuItemWrapper.setAttribute("data-item-id", flagNumber);
            
            // Create the flag item (main item)
            const flagItem = document.createElement("div");
            flagItem.className = "menu-item";
            
            const leftGroup = document.createElement("div");
            leftGroup.className = "left-group";
            
            // Add collapse button for flags (only visible when there are subflags)
            const collapseFlagBtn = document.createElement("button");
            collapseFlagBtn.className = "collapse-flag-btn";
            collapseFlagBtn.textContent = "▼";
            collapseFlagBtn.title = "Collapse/Expand subflags";
            collapseFlagBtn.style.visibility = "hidden"; // Hidden until subflags are added
            
            const span = document.createElement("span");
            span.className = "item-label";
            span.textContent = itemText;
            
            leftGroup.appendChild(collapseFlagBtn);
            leftGroup.appendChild(span);
            
            const buttonGroup = document.createElement("div");
            buttonGroup.className = "button-group";
            
            // const errorBtn = document.createElement("button");
            // errorBtn.className = "error-btn";
            // errorBtn.textContent = "⚠️";

            const addSubflagBtn = document.createElement("button");
            addSubflagBtn.className = "add-subflag-btn";
            addSubflagBtn.textContent = "+";
            addSubflagBtn.title = "Add flag";
            
            const removeBtn = document.createElement("button");
            removeBtn.className = "remove-btn";
            removeBtn.textContent = "✕";
            removeBtn.title = "Remove Cluster";
            
            
            //buttonGroup.appendChild(errorBtn);
            buttonGroup.appendChild(addSubflagBtn);
            buttonGroup.appendChild(removeBtn);
            
            flagItem.appendChild(leftGroup);
            flagItem.appendChild(buttonGroup);
            
            // Create subflags container
            const subflagsContainer = document.createElement("div");
            subflagsContainer.className = "subflags-container";
            
            // Append flag and subflags container to wrapper
            menuItemWrapper.appendChild(flagItem);
            menuItemWrapper.appendChild(subflagsContainer);
            
            menuItems.appendChild(menuItemWrapper);
            
        }
    }
    
    addFlag(button) {
        const menuItemWrapper = button.closest(".menu-item-wrapper");
        if (!menuItemWrapper) return;
        
        const subflagsContainer = menuItemWrapper.querySelector(".subflags-container");
        const collapseFlagBtn = menuItemWrapper.querySelector(".collapse-flag-btn");
        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest(".menu-container");
        const laneNumber = menuContainer.dataset.laneId;
        
        // Count existing subflags
        const subflagCount = subflagsContainer.querySelectorAll(".subflag-item").length;
        const subflagText = `${i18next.t("flag")} ${subflagCount + 1}`;
        
        // Show collapse button when first subflag is added
        if (subflagCount === 0) collapseFlagBtn.style.visibility = "visible";
        
        const subflagItem = document.createElement("div");
        subflagItem.className = "subflag-item animate__animated animate__fadeInRight";
        subflagItem.setAttribute("data-subflag-id", subflagCount);

        //console.debug(`Lane: ${laneNumber}, Cluster${clusterNumber}, Flag:${subflagCount}`);
        // Add flag on the map
        App.layer.lanes[laneNumber].clusters[clusterNumber].createFlag(subflagCount);
        
        const span = document.createElement("span");
        span.className = "subflag-label";
        span.textContent = subflagText;

        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-btn";
        removeBtn.textContent = "✕";
        removeBtn.title = "Remove Flag";
        
        subflagItem.appendChild(span);
        subflagItem.appendChild(removeBtn);
        
        subflagsContainer.appendChild(subflagItem);
    }
    
    removeFlag(button) {
        const subflagItem = button.closest(".subflag-item");
        if (!subflagItem) return;
        
        const menuItemWrapper = button.closest(".menu-item-wrapper");
        const flagNumber = subflagItem.dataset.subflagId;
        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest(".menu-container ");
        const laneNumber = menuContainer.dataset.laneId;
        
        // Remove Flag from the map
        // console.debug(`Lane: ${laneNumber}, Cluster${clusterNumber}, Flag:${flagNumber}`);
        App.layer.lanes[laneNumber].clusters[clusterNumber].removeFlag(flagNumber);

        subflagItem.remove();
        
        const subflagsContainer = menuItemWrapper.querySelector(".subflags-container");
        const remainingSubflags = subflagsContainer.querySelectorAll(".subflag-item");
        
        // Hide collapse button if no subflags remain
        if (remainingSubflags.length === 0) {
            const collapseFlagBtn = menuItemWrapper.querySelector(".collapse-flag-btn");
            collapseFlagBtn.style.visibility = "hidden";
        }
        
        // Re-number remaining Flags
        remainingSubflags.forEach((item, index) => {item.dataset.subflagId = index;});
    }
    
    addLane() {
        const menuName = `${i18next.t("menu.lane")} ${this.laneCounter + 1}`;
        const color = App.layer.createLane();

        const menuContainer = document.createElement("div");
        menuContainer.style.setProperty("--lane-color", color);
        menuContainer.className = "menu-container animate__animated animate__fadeInRight";
        menuContainer.setAttribute("data-lane-id", this.laneCounter);
        
        const menuHeader = document.createElement("div");
        menuHeader.className = "menu-header";
        
        // Add collapse button for lane
        const collapseBtn = document.createElement("button");
        collapseBtn.className = "collapse-btn";
        collapseBtn.textContent = "▼";
        collapseBtn.title = "Collapse/Expand lane";
        
        // const errorBtn = document.createElement("button");
        // errorBtn.className = "lane-error-btn";
        // errorBtn.textContent = "⚠️";

        const title = document.createElement("h2");
        title.textContent = menuName;
        
        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-btn";
        removeBtn.textContent = "✕";

        const showHideBtn = document.createElement("button");
        showHideBtn.className = "showHide-btn";
        showHideBtn.innerHTML = ICON_VISIBLE;
        
        menuHeader.appendChild(collapseBtn);
        menuHeader.appendChild(showHideBtn);
        menuHeader.appendChild(title);
        //menuHeader.appendChild(errorBtn);
        menuHeader.appendChild(removeBtn);
        
        const menuContent = document.createElement("div");
        menuContent.className = "menu-content";
        
        const menuItems = document.createElement("div");
        menuItems.className = "menu-items";
                
        const addItemConfirmBtn = document.createElement("button");
        addItemConfirmBtn.className = "add-item-confirm-btn";
        addItemConfirmBtn.textContent = "Add";    
       
        const addItemBtnNew = document.createElement("button");
        addItemBtnNew.className = "add-item-btn";
        addItemBtnNew.innerHTML = `<span>+</span><span data-i18n="common:menu.addCluster">${i18next.t("menu.addCluster")}</span>`;
        
        menuContent.appendChild(menuItems);
        menuContent.appendChild(addItemBtnNew);
        
        menuContainer.appendChild(menuHeader);
        menuContainer.appendChild(menuContent);
        
        this.menusContainer.appendChild(menuContainer);
        
        this.initializeMenu(menuContainer);
        this.laneCounter++;
        return menuContainer;
    }
    
    removeCluster(button) {
        const menuItemWrapper = button.closest(".menu-item-wrapper");
        if (!menuItemWrapper) return;

        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest(".menu-container");
        const laneNumber = menuContainer.dataset.laneId;

        App.layer.removeCluster(laneNumber, clusterNumber);

        menuItemWrapper.remove();

        // Re-number the remaining Clusters
        const remainingItems = menuContainer.querySelectorAll(".menu-item-wrapper");
        remainingItems.forEach((item, index) => { 
            item.dataset.itemId = index;
            const label = item.querySelector(".item-label");
            label.textContent = `${i18next.t("menu.cluster")} ${index + 1}`;
        });
    }


    setNameFlagFromDOM(laneId, clusterId, flagId, name){
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        const menuItemWrapper = menuContainer.querySelector(`[data-item-id="${clusterId}"]`);
        if (!menuItemWrapper) return;
        const subflagItem = menuItemWrapper.querySelector(`[data-subflag-id="${flagId}"]`);
        if (!subflagItem) return;
        const label = subflagItem.querySelector(".subflag-label");
        if (label) label.textContent = name;
    }


    disableAddClusterFromDom(laneId){
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        const addBtn = menuContainer.querySelector(".add-item-btn");
        if (!addBtn) return;
        addBtn.disabled = true;
    }


    enableAddClusterFromDom(laneId){
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        const addBtn = menuContainer.querySelector(".add-item-btn");
        if (!addBtn) return;
        addBtn.disabled = false;
    }

    // Call this from the map when a cluster is deleted
    removeClusterFromDOM(laneId, clusterId) {
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        
        const menuItemWrapper = menuContainer.querySelector(`[data-item-id="${clusterId}"]`);
        if (!menuItemWrapper) return;
        
        menuItemWrapper.remove();
        
        // Re-number the remaining clusters
        const remainingItems = menuContainer.querySelectorAll(".menu-item-wrapper");
        remainingItems.forEach((item, index) => {
            item.dataset.itemId = index;
            const label = item.querySelector(".item-label");
            label.textContent = `${i18next.t("menu.cluster")} ${index + 1}`;
        });
    }


    // Call this from the map when a flag is deleted
    removeFlagFromDOM(laneId, clusterId, flagId) {

        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        
        const menuItemWrapper = menuContainer.querySelector(`[data-item-id="${clusterId}"]`);
        if (!menuItemWrapper) return;
        
        const subflagItem = menuItemWrapper.querySelector(`[data-subflag-id="${flagId}"]`);
        if (!subflagItem) return;

        subflagItem.remove();
        
        const subflagsContainer = menuItemWrapper.querySelector(".subflags-container");
        const remainingSubflags = subflagsContainer.querySelectorAll(".subflag-item");

        // Hide collapse button if no subflags remain
        if (remainingSubflags.length === 0) {
            const collapseFlagBtn = menuItemWrapper.querySelector(".collapse-flag-btn");
            collapseFlagBtn.style.visibility = "hidden";
        }
        
        // Re-number remaining flags
        remainingSubflags.forEach((item, index) => { item.dataset.subflagId = index; });
    }

    clear() {
        // Remove all lanes from App state
        if (App.layer?.lanes) {
            App.layer.lanes.forEach((_, laneId) => {
                App.layer.removeLane(laneId);
            });
        }

        // Clear DOM
        this.menusContainer.innerHTML = "";

        // Reset counters
        this.laneCounter = 0;
        this.itemIdCounter = 0;
    }

}