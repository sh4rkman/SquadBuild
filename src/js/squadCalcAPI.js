import i18next from "i18next";

/**
 * Checks the health of the API by sending a request to the `/health` endpoint.
 * @returns {Promise<void>} A promise that resolves if the API is healthy, or logs an error if not.
 * @throws Will log an error if the network request fails or if the API response is not OK.
 */
export const checkApiHealth = async () => {
    try {
        const response = await fetch(`${process.env.API_URL}/health`);
        if (response.ok) {
            const data = await response.json();
            if (data.status === "OK") {
                console.log(`Connected to ${process.env.API_URL}`);
                // Squad version of the game data, shown in Settings > About
                if (data.version) document.getElementById("gameDataVersion").textContent = `Squad v${data.version}`;
            }
        } else {
            console.error("Not connected to SquadCalc API");
            showApiDisconnected();
        }
    } catch (error) {
        console.error("Not connected to SquadCalc API");
        console.debug(error);
        showApiDisconnected();
    }
};

/**
 * Show in Settings > About that the game data couldn't be fetched
 */
function showApiDisconnected() {
    const el = document.getElementById("gameDataVersion");
    // data-i18n so it follows language changes
    el.setAttribute("data-i18n", "common:settings.apiDisconnected");
    el.textContent = i18next.t("settings.apiDisconnected");
    el.classList.add("error");
}