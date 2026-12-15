import tippy, {followCursor} from "tippy.js";
import "tippy.js/dist/tippy.css";
import { App } from "../app.js";


export default class SquadContextMenu {

    constructor() {

        this.boundHandleContextMenu = this.handleContextMenu.bind(this);
        document.addEventListener("contextmenu", this.boundHandleContextMenu);
        
        this.mainContextMenu = tippy(document.querySelector("#map"), {
            allowHTML: true,
            theme: "contextmenu",
            interactive: true,
            trigger: "manual",
            showOnCreate: false,
            followCursor: "initial",
            plugins: [followCursor],
            duration: 0,
            arrow: false,
            offset: [57, -15],
            onHide: () => {
                document.removeEventListener("contextmenu", this.boundHandleContextMenu);
            },
            onShow: (tip) => {
                tip.setContent(
                    `<div class="contextmenu">
                        <button class="ctxButton middleContextButton">
                            <span class="middleContext" data-team="shared" data-category="ctx" data-icon="middleContext"></span>
                        </button>
                        <button class="ctxButton">
                            <span class="infIcons" data-team="default" data-category="deployables" data-icon="deployable_hab"></span>
                        </button>
                        <button class="ctxButton">
                            <span class="vehiclesIcons" data-team="default" data-category="deployables" data-icon="deployable_ammocrate"></span>
                        </button>
                        <button class="ctxButton">
                            <span class="gunVehiclesIcons" data-team="default" data-category="deployables" data-icon="deployable_helipad"></span>
                        </button>
                        <button class="ctxButton">
                            <span class="airIcons" data-team="default" data-category="deployables" data-icon="deployable_repairstation"></span>
                        </button>
                    </div>`
                );


                this.setIcons(tip);

                // Delay the event listeners to let the DOM update
                // (onclick, not addEventListener: tippy can reuse the buttons, a new handler replaces the last one)
                setTimeout(() => {

                    tip.popper.querySelectorAll(".ctxButton").forEach((button) => button.onclick = (event) => {

                        const target = event.target;

                        // Add additional options for specific markers
                        if (target.dataset.icon === "middleContext") { 
                            this.close();
                            return;
                        } 

                        App.minimap.createMarker(tip.e.latlng, target.dataset.team, target.dataset.category, target.dataset.icon);
                        App.history.push();
                        this.close();
                    });

                }, 0);

            }
        });

    }

    open(event) {
        this.mainContextMenu.e = event;
        this.mainContextMenu.show();
    }

    close(){
        this.mainContextMenu.hide();
    }

    handleContextMenu() {


    }

    setIcons(tip) {
        // Dynamically set background from data attributes
        tip.popper.querySelectorAll("[data-icon]").forEach(el => {
            let iconPath = `/${el.dataset.icon}.svg`;
            el.style.backgroundImage = `url('${iconPath}')`;
            el.style.backgroundSize = "contain";
        });
    }
}