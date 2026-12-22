import axios, { all } from "axios";
import atcoCodes from "./atco_codes.json";
import _ from "underscore";
const API_URL = "https://apiary.tfgm.com";

async function fetchTramTimes() {
  const codes = Object.values(atcoCodes);
  const CHUNK_SIZE = 10;
  const chunks = [];

  for (let i = 0; i < codes.length; i += CHUNK_SIZE) {
    chunks.push(codes.slice(i, i + CHUNK_SIZE));
  }

  const query = `
  query GetTramStopTravelInformation($atcoCodes: [String!]!, $limit: Int!) {
    tramStops: locationByAtco(atcoCodes: $atcoCodes) {
      name
      atcoCode
      ... on MassTransportLocation {
        departures(limit: $limit) {
          trip {
            ... on TramTrip {
              destinationDisplay
            }
          }
          timings {
            expectedDepartureTime
            wait
          }
        }
      }
    }
  }
  `;

  try {
    const promises = chunks.map(async (chunk) => {
      const variables = {
        atcoCodes: chunk,
        limit: 5,
      };

      try {
        const response = await axios.post(API_URL, {
          query,
          variables,
          operationName: "GetTramStopTravelInformation",
        });

        if (response.data.errors) {
          console.error("GraphQL Errors:", response.data.errors);
          return [];
        }

        return response.data.data.tramStops || [];
      } catch (err) {
        console.error("Error fetching chunk:", err);
        return [];
      }
    });

    const results = await Promise.all(promises);

    let array = _.flatten(results, true); // Pass true to flatten deeply

    array.forEach((name) => {
      for (let i = 0; i < name.departures.length; i++) {
        const origin = name.name;
        const wait = name.departures[i].timings.wait;
        const expectedTime = new Date(
          name.departures[i].timings.expectedDepartureTime,
        );
        const destination = name.departures[i].trip.destinationDisplay;

        console.log(
          origin,
          "-",
          expectedTime.toUTCString(),
          "-",
          wait,
          "-",
          destination,
        );
      }
    });

    return results.flat();
  } catch (error) {
    console.error("Error fetching tram times:", error);
    return [];
  }
}

fetchTramTimes();
