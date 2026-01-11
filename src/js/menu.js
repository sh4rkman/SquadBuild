import { App } from "../app.js";

export default class VerticalMenu {
    constructor(menusContainer) {
        this.menusContainer = menusContainer;
        this.itemIdCounter = 0;
        this.laneCounter = 0;
        
        // Get global add menu elements
        this.addMenuSection = document.querySelector('.add-menu-section');
        this.addMenuForm = document.querySelector('.add-menu-form');
        this.addMenuBtn = document.querySelector('.add-menu-btn');
        this.newMenuInput = document.querySelector('.new-menu-input');
        this.addMenuConfirmBtn = document.querySelector('.add-menu-confirm-btn');
        this.cancelMenuBtn = document.querySelector('.cancel-menu-btn');
        
        // Initialize all existing menus
        this.initializeAllMenus();
        
        // Initialize global add menu button
        this.initializeAddMenuButton();
    }
    
    initializeAddMenuButton() {
        this.addMenuBtn.addEventListener('click', () => {
            this.addLane();
        });
        
        this.addMenuConfirmBtn.addEventListener('click', () => {
            this.addLane();
        });
        
        this.cancelMenuBtn.addEventListener('click', () => {
            this.cancelAddMenu();
        });
        
        this.newMenuInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addLane();
            }
        });
    }
    
    cancelAddMenu() {
        this.addMenuForm.classList.add('hidden');
        this.addMenuBtn.classList.remove('hidden');
        this.newMenuInput.value = '';
    }
    
    initializeAllMenus() {
        const allMenus = this.menusContainer.querySelectorAll('.menu-container');
        allMenus.forEach(menuContainer => {
            this.initializeMenu(menuContainer);
        });
    }
    
    initializeMenu(container) {
        const menuContent = container.querySelector('.menu-content');
        const menuItems = container.querySelector('.menu-items');
        const addSection = container.querySelector('.add-section');
        const addItemBtn = container.querySelector('.add-item-btn');
        const newItemInput = container.querySelector('.new-item-input');
        const addItemConfirmBtn = container.querySelector('.add-item-confirm-btn');
        const cancelBtn = container.querySelector('.cancel-btn');
        const headerRemoveBtn = container.querySelector('.menu-header .remove-btn');
        const collapseBtn = container.querySelector('.collapse-btn');
        
        // Collapse/Expand lane
        if (collapseBtn) {
            collapseBtn.addEventListener('click', () => {
                this.toggleLaneCollapse(container);
            });
        }
        
        addItemBtn.addEventListener('click', () => {
            this.addCluster(container, newItemInput, addSection, addItemBtn);
        });
        
        addItemConfirmBtn.addEventListener('click', () => {
            this.addCluster(container, newItemInput, addSection, addItemBtn);
        });
        
        cancelBtn.addEventListener('click', () => {
            this.cancelAdd(addSection, addItemBtn, newItemInput);
        });
        
        newItemInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addCluster(container, newItemInput, addSection, addItemBtn);
            }
        });
        
        // Event delegation for all buttons
        menuItems.addEventListener('click', (e) => {
            const target = e.target;
            
            // Check if it's a remove button
            if (target.classList.contains('remove-btn')) {
                const subflagItem = target.closest('.subflag-item');
                if (subflagItem) {
                    this.removeFlag(target);
                } else {
                    this.removeCluster(target);
                }
            }
            
            // Check if it's an add subflag button
            if (target.classList.contains('add-subflag-btn') || target.closest('.add-subflag-btn')) {
                const btn = target.classList.contains('add-subflag-btn') ? target : target.closest('.add-subflag-btn');
                this.addFlag(btn);
            }
            
            // Check if it's a flag collapse button
            if (target.classList.contains('collapse-flag-btn') || target.closest('.collapse-flag-btn')) {
                const btn = target.classList.contains('collapse-flag-btn') ? target : target.closest('.collapse-flag-btn');
                this.toggleFlagCollapse(btn);
            }
        });
        
        if (headerRemoveBtn) {
            headerRemoveBtn.addEventListener('click', () => {
                App.layer.removeLane(container.dataset.laneId);
                this.laneCounter--;
                container.remove();
                const remainingItems = document.querySelectorAll('.menu-container');
                remainingItems.forEach((item, index) => {
                    item.dataset.laneId = index;
                });
            });
        }
    }
    
    toggleLaneCollapse(container) {
        const menuContent = container.querySelector('.menu-content');
        const collapseBtn = container.querySelector('.collapse-btn');
        const isCollapsed = container.classList.toggle('collapsed');
        
        if (isCollapsed) {
            menuContent.style.display = 'none';
            collapseBtn.textContent = '▶';
        } else {
            menuContent.style.display = 'block';
            collapseBtn.textContent = '▼';
        }
    }
    
    toggleFlagCollapse(button) {
        const menuItemWrapper = button.closest('.menu-item-wrapper');
        if (!menuItemWrapper) return;
        
        const subflagsContainer = menuItemWrapper.querySelector('.subflags-container');
        const isCollapsed = menuItemWrapper.classList.toggle('flag-collapsed');
        
        if (isCollapsed) {
            subflagsContainer.style.display = 'none';
            button.textContent = '▶';
        } else {
            subflagsContainer.style.display = 'block';
            button.textContent = '▼';
        }
    }
    
    cancelAdd(addSection, addItemBtn, newItemInput) {
        addSection.classList.add('hidden');
        addItemBtn.classList.remove('hidden');
        newItemInput.value = '';
    }
    
    addCluster(container, newItemInput, addSection, addItemBtn) {
        const laneNumber = container.getAttribute('data-lane-id');
        const flagNumber = App.layer.lanes[laneNumber].clusters.length;
        const itemText = `Cluster ${flagNumber + 1}`;

        App.layer.addCluster(laneNumber, "");

        if (itemText) {
            const menuItems = container.querySelector('.menu-items');
            
            // Create the main menu item wrapper
            const menuItemWrapper = document.createElement('div');
            menuItemWrapper.className = 'menu-item-wrapper';
            menuItemWrapper.setAttribute('data-item-id', flagNumber);
            
            // Create the flag item (main item)
            const flagItem = document.createElement('div');
            flagItem.className = 'menu-item';
            
            const leftGroup = document.createElement('div');
            leftGroup.className = 'left-group';
            
            // Add collapse button for flags (only visible when there are subflags)
            const collapseFlagBtn = document.createElement('button');
            collapseFlagBtn.className = 'collapse-flag-btn';
            collapseFlagBtn.textContent = '▼';
            collapseFlagBtn.title = 'Collapse/Expand subflags';
            collapseFlagBtn.style.visibility = 'hidden'; // Hidden until subflags are added
            
            const span = document.createElement('span');
            span.className = 'item-label';
            span.textContent = itemText;
            
            leftGroup.appendChild(collapseFlagBtn);
            leftGroup.appendChild(span);
            
            const buttonGroup = document.createElement('div');
            buttonGroup.className = 'button-group';
            
            const addSubflagBtn = document.createElement('button');
            addSubflagBtn.className = 'add-subflag-btn';
            addSubflagBtn.textContent = '+';
            addSubflagBtn.title = 'Add flag';
            
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.textContent = '✕';
            removeBtn.title = 'Remove Cluster';
            
            buttonGroup.appendChild(addSubflagBtn);
            buttonGroup.appendChild(removeBtn);
            
            flagItem.appendChild(leftGroup);
            flagItem.appendChild(buttonGroup);
            
            // Create subflags container
            const subflagsContainer = document.createElement('div');
            subflagsContainer.className = 'subflags-container';
            
            // Append flag and subflags container to wrapper
            menuItemWrapper.appendChild(flagItem);
            menuItemWrapper.appendChild(subflagsContainer);
            
            menuItems.appendChild(menuItemWrapper);
            
            newItemInput.value = '';
            this.cancelAdd(addSection, addItemBtn, newItemInput);
        }
    }
    
    addFlag(button) {
        const menuItemWrapper = button.closest('.menu-item-wrapper');
        if (!menuItemWrapper) return;
        
        const subflagsContainer = menuItemWrapper.querySelector('.subflags-container');
        const collapseFlagBtn = menuItemWrapper.querySelector('.collapse-flag-btn');
        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest('.menu-container');
        const laneNumber = menuContainer.dataset.laneId;
        
        // Count existing subflags
        const subflagCount = subflagsContainer.querySelectorAll('.subflag-item').length;
        const subflagText = `Flag ${subflagCount + 1}`;
        
        // Show collapse button when first subflag is added
        if (subflagCount === 0) collapseFlagBtn.style.visibility = 'visible';
        
        // Add Flag to your data layer if needed
        // App.layer.addSubflag(laneNumber, flagNumber, "");

        
        const subflagItem = document.createElement('div');
        subflagItem.className = 'subflag-item';
        subflagItem.setAttribute('data-subflag-id', subflagCount);

        //console.debug(`Lane: ${laneNumber}, Cluster${clusterNumber}, Flag:${subflagCount}`);
        // Add flag on the map
        App.layer.lanes[laneNumber].clusters[clusterNumber].createFlag(subflagCount);
        
        const span = document.createElement('span');
        span.className = 'subflag-label';
        span.textContent = subflagText;
        
        const editBtn = document.createElement('button');
        editBtn.className = 'edit-btn';
        editBtn.textContent = '';
        editBtn.title = 'Edit Flag';

        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.textContent = '✕';
        removeBtn.title = 'Remove Flag';
        
        subflagItem.appendChild(span);
        subflagItem.appendChild(editBtn);
        subflagItem.appendChild(removeBtn);
        
        subflagsContainer.appendChild(subflagItem);
    }
    
    removeFlag(button) {
        const subflagItem = button.closest('.subflag-item');
        if (!subflagItem) return;
        
        const menuItemWrapper = button.closest('.menu-item-wrapper');
        const flagNumber = subflagItem.dataset.subflagId;
        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest('.menu-container');
        const laneNumber = menuContainer.dataset.laneId;
        
        // Remove Flag from the map
        // console.debug(`Lane: ${laneNumber}, Cluster${clusterNumber}, Flag:${flagNumber}`);
        App.layer.lanes[laneNumber].clusters[clusterNumber].removeFlag(flagNumber)

        subflagItem.remove();
        
        const subflagsContainer = menuItemWrapper.querySelector('.subflags-container');
        const remainingSubflags = subflagsContainer.querySelectorAll('.subflag-item');
        
        // Hide collapse button if no subflags remain
        if (remainingSubflags.length === 0) {
            const collapseFlagBtn = menuItemWrapper.querySelector('.collapse-flag-btn');
            collapseFlagBtn.style.visibility = 'hidden';
        }
        
        // Re-number remaining Flags
        remainingSubflags.forEach((item, index) => {
            item.dataset.subflagId = index;
            const label = item.querySelector('.subflag-label');
            label.textContent = `Flag ${index + 1}`;
        });
    }
    
    addLane() {
        const menuName = `Lane ${this.laneCounter + 1}`;
        const color = App.layer.createLane();

        const menuContainer = document.createElement('div');
        menuContainer.style.setProperty('--lane-color', color);
        menuContainer.className = 'menu-container';
        menuContainer.setAttribute('data-lane-id', this.laneCounter);
        
        const menuHeader = document.createElement('div');
        menuHeader.className = 'menu-header';
        
        // Add collapse button for lane
        const collapseBtn = document.createElement('button');
        collapseBtn.className = 'collapse-btn';
        collapseBtn.textContent = '▼';
        collapseBtn.title = 'Collapse/Expand lane';
        
        const title = document.createElement('h2');
        title.textContent = menuName;
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.textContent = '✕';
        
        menuHeader.appendChild(collapseBtn);
        menuHeader.appendChild(title);
        menuHeader.appendChild(removeBtn);
        
        const menuContent = document.createElement('div');
        menuContent.className = 'menu-content';
        
        const menuItems = document.createElement('div');
        menuItems.className = 'menu-items';
        
        const addSectionNew = document.createElement('div');
        addSectionNew.className = 'add-section hidden';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'new-item-input';
        input.placeholder = 'New item...';
        
        const addItemConfirmBtn = document.createElement('button');
        addItemConfirmBtn.className = 'add-item-confirm-btn';
        addItemConfirmBtn.textContent = 'Add';
        
        const cancelBtnNew = document.createElement('button');
        cancelBtnNew.className = 'cancel-btn';
        cancelBtnNew.textContent = '✕';
        
        addSectionNew.appendChild(input);
        addSectionNew.appendChild(addItemConfirmBtn);
        addSectionNew.appendChild(cancelBtnNew);
        
        const addItemBtnNew = document.createElement('button');
        addItemBtnNew.className = 'add-item-btn';
        addItemBtnNew.innerHTML = '<span>+</span><span>Add Cluster</span>';
        
        menuContent.appendChild(menuItems);
        menuContent.appendChild(addSectionNew);
        menuContent.appendChild(addItemBtnNew);
        
        menuContainer.appendChild(menuHeader);
        menuContainer.appendChild(menuContent);
        
        this.menusContainer.appendChild(menuContainer);
        
        this.initializeMenu(menuContainer);
        
        this.laneCounter++;
    }
    
    removeCluster(button) {
        const menuItemWrapper = button.closest('.menu-item-wrapper');
        if (!menuItemWrapper) return;

        const clusterNumber = menuItemWrapper.dataset.itemId;
        const menuContainer = button.closest('.menu-container');
        const laneNumber = menuContainer.dataset.laneId;

        App.layer.removeCluster(laneNumber, clusterNumber);

        menuItemWrapper.remove();

        // Re-number the remaining Clusters
        const remainingItems = menuContainer.querySelectorAll('.menu-item-wrapper');
        remainingItems.forEach((item, index) => { 
            item.dataset.itemId = index;
            const label = item.querySelector('.item-label');
            label.textContent = `Cluster ${index + 1}`;
        });
    }


    setNameFlagFromDOM(laneId, clusterId, flagId, name){
        
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        
        const menuItemWrapper = menuContainer.querySelector(`[data-item-id="${clusterId}"]`);
        if (!menuItemWrapper) return;
        
        const subflagItem = menuItemWrapper.querySelector(`[data-subflag-id="${flagId}"]`);
        if (!subflagItem) return;
        
        const label = subflagItem.querySelector('.subflag-label');
        if (label) {
            label.textContent = name;
        }
    }


    // Call this from the map when a cluster is deleted
    removeClusterFromDOM(laneId, clusterId) {
        const menuContainer = this.menusContainer.querySelector(`[data-lane-id="${laneId}"]`);
        if (!menuContainer) return;
        
        const menuItemWrapper = menuContainer.querySelector(`[data-item-id="${clusterId}"]`);
        if (!menuItemWrapper) return;
        
        menuItemWrapper.remove();
        
        // Re-number the remaining clusters
        const remainingItems = menuContainer.querySelectorAll('.menu-item-wrapper');
        remainingItems.forEach((item, index) => {
            item.dataset.itemId = index;
            const label = item.querySelector('.item-label');
            label.textContent = `Cluster ${index + 1}`;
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
        
        const subflagsContainer = menuItemWrapper.querySelector('.subflags-container');
        const remainingSubflags = subflagsContainer.querySelectorAll('.subflag-item');
        
        // Hide collapse button if no subflags remain
        if (remainingSubflags.length === 0) {
            const collapseFlagBtn = menuItemWrapper.querySelector('.collapse-flag-btn');
            collapseFlagBtn.style.visibility = 'hidden';
        }
        
        // Re-number remaining flags
        remainingSubflags.forEach((item, index) => {
            console.log("remaining :", item)
            console.log("applying index:", index)
            item.dataset.subflagId = index;
            const label = item.querySelector('.subflag-label');
            label.textContent = `Flag ${index + 1}`;
        });
    }

}