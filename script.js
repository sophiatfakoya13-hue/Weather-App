let isCelsius = true;
let lastWeatherData = null;
let lastCity = "";   
let lastCountry = ""; 

// Convert a Celsius temperature to the current unit and round it//
function convertTemp(celsius) {
  if (isCelsius) return Math.round(celsius);
  return Math.round(celsius * 9 / 5 + 32);
}

// Return just the emoji icon for a weather code (no text)//
function getWeatherIcon(code) {
  if (code === 0) return "☀️";
  if ([1, 2, 3].includes(code)) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55].includes(code)) return "🌦️";
  if ([61, 63, 65].includes(code)) return "🌧️";
  if ([71, 73, 75].includes(code)) return "❄️";
  if ([80, 81, 82].includes(code)) return "🌦️";
  if (code === 95) return "⛈️";
  return "🀆";
}

// Turn a date to day name//
function getDayName(dateStr, index) {
  if (index === 0) return "Today";
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date(dateStr).getDay()];
}

// Convert a numeric UV index into a word// 
function getUvLabel(uv) {
  if (uv == null) return "—";
  if (uv < 3) return "Low";
  if (uv < 6) return "Moderate";
  if (uv < 8) return "High";
  if (uv < 11) return "Very High";
  return "Extreme";
}

// Convert weather code to description + emoji//
function getWeatherDescription(code) {
  if (code === 0) return "Sunny";
  if ([1, 2, 3].includes(code)) return "Partly Cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55].includes(code)) return "Drizzle";
  if ([61, 63, 65].includes(code)) return "Rain";
  if ([71, 73, 75].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain Showers";
  if (code === 95) return "Thunderstorm";
  return "Unknown";
}

// Get coordinates for a city name//
async function getCoordinates(city) {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );

  const data = await response.json();

  console.log("Geocoding response:", data);

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found");
  }

  return data.results[0];
}

//Get weather data//
async function getWeather(lat, lon) {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,uv_index_max&timezone=auto`
  );

  return await res.json();
}

//Display current weather//
function displayCurrentWeather(data, city, country) {
  lastWeatherData = data;
  lastCity = city;       
  lastCountry = country; 

  let temp = data.current.temperature_2m;

  document.getElementById("city-name").textContent = `${city}, ${country}`;

  document.getElementById("temperature").textContent =
    `${convertTemp(temp)}°${isCelsius ? "C" : "F"}`;

  document.getElementById("description").textContent =
    `${getWeatherDescription(data.current.weather_code)} · Feels like ${convertTemp(data.current.apparent_temperature)}°${isCelsius ? "C" : "F"}`;

  document.getElementById("humidity").textContent =
    data.current.relative_humidity_2m + "%";

  document.getElementById("wind").textContent =
    data.current.wind_speed_10m + " km/h";

  // UV index comes from today's daily max, shown as a word
  document.getElementById("uv-index").textContent =
    getUvLabel(data.daily.uv_index_max[0]);
}

//Display 5-day forecast//
function displayForecast(daily) {
  const container = document.getElementById("forecast");
  container.innerHTML = "";

  for (let i = 0; i < 5; i++) {
    const day = getDayName(daily.time[i], i);
    const icon = getWeatherIcon(daily.weather_code[i]);
    const high = convertTemp(daily.temperature_2m_max[i]);
    const low = convertTemp(daily.temperature_2m_min[i]);

    container.innerHTML += `
      <div class="forecast-row">
        <span class="forecast-day">${day}</span>
        <span class="forecast-icon">${icon}</span>
        <span class="forecast-temps">
          <span class="forecast-high">${high}°</span>
          <span class="forecast-low">${low}°</span>
        </span>
      </div>
    `;
  }
}

// Show error message//
function showError(message) {
  document.getElementById("error").textContent = message;
}

// Loading State//
function setLoading(state) {
  document.getElementById("loading").textContent =
    state ? "Loading..." : "";
}

// Search history//
function saveHistory(city) {
  let history = JSON.parse(localStorage.getItem("history")) || [];

  history = history.filter(item => item !== city);
  history.unshift(city);
  history = history.slice(0, 5);

  localStorage.setItem("history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("history")) || [];

  document.getElementById("history").innerHTML = history
    .map(city =>
      `<button class="history-btn" onclick="handleSearch('${city}')">${city}</button>`
    )
    .join("");
}

// Toggle between Celsius and Fahrenheit//
function toggleUnit() {
  isCelsius = !isCelsius;

  if (lastWeatherData) {
    displayCurrentWeather(
      lastWeatherData,
      lastCity,
      lastCountry
    );

    displayForecast(lastWeatherData.daily);
  }
}

// Main Search Function//
async function handleSearch(cityFromHistory = null) {
  const input = document.getElementById("city-input").value.trim();
  const city = cityFromHistory || input;

  if (!city) {
    showError("Please enter a city name");
    return;
  }

  try {
    setLoading(true);
    showError("");

    console.log("Searching:", city);

    const location = await getCoordinates(city);

    console.log("Location:", location);

    const weather = await getWeather(
      location.latitude,
      location.longitude
    );

    console.log("Weather:", weather);

    displayCurrentWeather(
      weather,
      location.name,
      location.country
    );

    displayForecast(weather.daily);

    saveHistory(location.name);

  } catch (error) {
    console.error(error);
    showError(error.message);
  } finally {
    setLoading(false);
  }
}

// Initialize App//
window.addEventListener("DOMContentLoaded", () => {

  renderHistory();

  document
    .getElementById("search-btn")
    .addEventListener("click", handleSearch);

  document
    .getElementById("unit-toggle-btn")
    .addEventListener("click", toggleUnit);

  document
    .getElementById("city-input")
    .addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    });

});