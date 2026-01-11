import { App } from "../app.js";
//import { createSessionTooltips, leaveSessionTooltips } from "./tooltips.js";
//import SquadSession from "./squadSessionTODELETE.js";

/**
 * Sends weapon data to the API via a POST request.
 * @param {Object} markerData - The data object to be sent to the API.
 * @returns {Promise<void>} A promise that resolves if the data is successfully sent, or logs an error if not.
 * @throws {Error} Logs details of any network or HTTP errors encountered during the request.
 */
export function sendMarkerData(markerData) {
    fetch(`${process.env.API_URL}/post/weapons`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-App-Version": App.version
        },
        body: JSON.stringify(markerData)
    }).then(response => {
        if (!response.ok) {
            console.debug("HTTP error:", response.status);
        }
    }).catch(error => {
        console.debug("Error sending marker data:", error);
    });
}

/**
 * Sends FOB marker data to the API via a POST request.
 * @param {Object} markerData - The data object to be sent to the API.
 * @returns {Promise<void>} A promise that resolves if the data is successfully sent, or logs an error if not.
 * @throws {Error} Logs details of any network or HTTP errors encountered during the request.
 */
export function sendFOBData(FOBData) {
    fetch(`${process.env.API_URL}/post/fobs`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-App-Version": App.version
        },
        body: JSON.stringify(FOBData)
    }).then(response => {
        if (!response.ok) {
            console.debug("HTTP error:", response.status);
        }
    }).catch(error => {
        console.debug("Error sending marker data:", error);
    });
}


/**
 * Sends target data to the API via a POST request.
 * @param {Object} targetData - The data object to be sent to the API.
 * @returns {Promise<void>} A promise that resolves if the data is successfully sent, or logs an error if not.
 */
export function sendTargetData(targetData) {
    fetch(`${process.env.API_URL}/post/targets`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-App-Version": App.version
        },
        body: JSON.stringify(targetData)
    })
        .then(response => {
            if (!response.ok) {
                console.debug("HTTP error:", response.status);
            }
        })
        .catch(error => {
            console.debug("Error sending target data:", error);
        });
}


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
            }
        } else {
            console.error("Not connected to SquadCalc API");
        }
    } catch (error) {
        console.error("Not connected to SquadCalc API");
        console.debug(error);
    }
};