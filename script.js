const API = 'https://api.meteo.lt/v1';


const mainCities = [
  { code: 'vilnius', name: 'Vilnius' },
  { code: 'kaunas', name: 'Kaunas' },
  { code: 'klaipeda', name: 'Klaipėda' },
  { code: 'siauliai', name: 'Šiauliai' },
  { code: 'panevezys', name: 'Panevėžys' },
  { code: 'alytus', name: 'Alytus' }
];


const conditions = {
  'clear': { icon: '☀️', text: 'Giedra' },
  'partly-cloudy': { icon: '🌤️', text: 'Mažai debesuota' },
  'cloudy-with-sunny-intervals': { icon: '⛅', text: 'Debesuota su pragiedruliais' },
  'cloudy': { icon: '☁️', text: 'Debesuota' },
  'light-rain': { icon: '🌦️', text: 'Nedidelis lietus' },
  'rain': { icon: '🌧️', text: 'Lietus' },
  'heavy-rain': { icon: '🌧️', text: 'Smarkus lietus' },
  'thunder': { icon: '⚡', text: 'Perkūnija' },
  'isolated-thunderstorms': { icon: '🌩️', text: 'Trumpas lietus su perkūnija' },
  'thunderstorms': { icon: '⛈️', text: 'Lietus su perkūnija' },
  'heavy-rain-with-thunderstorms': { icon: '⛈️', text: 'Smarkus lietus su perkūnija' },
  'light-sleet': { icon: '🌨️', text: 'Nedidelė šlapdriba' },
  'sleet': { icon: '🌨️', text: 'Šlapdriba' },
  'freezing-rain': { icon: '🧊', text: 'Lijundra' },
  'hail': { icon: '🌨️', text: 'Kruša' },
  'light-snow': { icon: '🌨️', text: 'Nedidelis sniegas' },
  'snow': { icon: '❄️', text: 'Sniegas' },
  'heavy-snow': { icon: '❄️', text: 'Smarkus sniegas' },
  'fog': { icon: '🌫️', text: 'Rūkas' }
};


const mainGrid = document.getElementById('main-grid');
const savedGrid = document.getElementById('saved-grid');
const form = document.getElementById('add-form');
const cityInput = document.getElementById('city-input');
const addBtn = document.getElementById('add-btn');
const message = document.getElementById('message');
const daySelect = document.getElementById('day-select');


let savedCities = JSON.parse(localStorage.getItem('savedCities')) || [];
let selectedDay = localStorage.getItem('selectedDate') || '0';
daySelect.value = selectedDay;

let places = [];      
let forecasts = {};   



function simplify(text) {
  return text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
}


function findPlace(name) {
  for (let i = 0; i < places.length; i++) {
    if (simplify(places[i].name) === simplify(name)) {
      return places[i];
    }
  }
  return undefined;
}

function toTime(stamp) {
  return new Date(stamp.forecastTimeUtc.replace(' ', 'T') + 'Z').getTime();
}



async function loadPlaces() {
  const response = await fetch(API + '/places');
  if (!response.ok) {
    throw new Error('Nepavyko gauti vietovių');
  }
  places = await response.json();
}

async function getForecast(code) {
  if (forecasts[code]) {
    return forecasts[code];
  }
  const response = await fetch(API + '/places/' + code + '/forecasts/long-term');
  if (!response.ok) {
    throw new Error('Nepavyko gauti prognozės');
  }
  const data = await response.json();
  forecasts[code] = data.forecastTimestamps;
  return data.forecastTimestamps;
}

function findClosest(list, dayOffset) {
  const target = Date.now() + dayOffset * 24 * 60 * 60 * 1000;
  let best = list[0];
  let bestDiff = Math.abs(toTime(list[0]) - target);

  for (let i = 1; i < list.length; i++) {
    const diff = Math.abs(toTime(list[i]) - target);
    if (diff < bestDiff) {
      best = list[i];
      bestDiff = diff;
    }
  }
  return best;
}



function createCard(container, name, code, canRemove) {
  const card = document.createElement('div');
  card.className = 'card';

  const title = document.createElement('h3');
  title.textContent = name;

  const temp = document.createElement('p');
  temp.textContent = 'Temperatūra: ...';

  const feels = document.createElement('p');
  feels.textContent = 'Jutiminė temperatūra: ...';

  const condition = document.createElement('div');
  condition.className = 'condition';
  const condLabel = document.createElement('p');
  condLabel.textContent = 'Oro sąlygos:';
  const icon = document.createElement('span');
  icon.className = 'icon';
  condition.appendChild(condLabel);
  condition.appendChild(icon);

  const condText = document.createElement('p');
  const time = document.createElement('p');
  time.className = 'small';
  const error = document.createElement('p');
  error.className = 'card-error';

  card.appendChild(title);
  card.appendChild(temp);
  card.appendChild(feels);
  card.appendChild(condition);
  card.appendChild(condText);
  card.appendChild(time);
  card.appendChild(error);

  if (canRemove) {
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = 'Pašalinti';
    removeBtn.addEventListener('click', function () {
      removeCity(name);
    });
    card.appendChild(removeBtn);
  }

  container.appendChild(card);


  async function showWeather() {
    try {
      const list = await getForecast(code);
      const stamp = findClosest(list, Number(selectedDay));
      const cond = conditions[stamp.conditionCode] || { icon: '❔', text: 'Oro sąlygos nenustatytos' };

      temp.textContent = 'Temperatūra: ' + stamp.airTemperature + '°C';
      feels.textContent = 'Jutiminė temperatūra: ' + stamp.feelsLikeTemperature + '°C';
      icon.textContent = cond.icon;
      condText.textContent = cond.text;
      time.textContent = 'Prognozė: ' + new Date(toTime(stamp)).toLocaleString('lt-LT');
    } catch (err) {
      error.textContent = 'Nepavyko gauti duomenų.';
    }
  }
  showWeather();
}

function showMainCities() {
  mainGrid.replaceChildren();
  for (let i = 0; i < mainCities.length; i++) {
    createCard(mainGrid, mainCities[i].name, mainCities[i].code, false);
  }
}

function showSavedCities() {
  savedGrid.replaceChildren();

  if (savedCities.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Dar nėra pridėtų miestų.';
    savedGrid.appendChild(empty);
    return;
  }

  for (let i = 0; i < savedCities.length; i++) {
    const place = findPlace(savedCities[i]);
    if (place) {
      createCard(savedGrid, place.name, place.code, true);
    }
  }
}

function removeCity(name) {
  const newList = [];
  for (let i = 0; i < savedCities.length; i++) {
    if (simplify(savedCities[i]) !== simplify(name)) {
      newList.push(savedCities[i]);
    }
  }
  savedCities = newList;
  localStorage.setItem('savedCities', JSON.stringify(savedCities));
  showSavedCities();
}



form.addEventListener('submit', async function (event) {
  event.preventDefault();

  const text = cityInput.value.trim();

  if (text === '') {
    showMessage('Įveskite miesto pavadinimą.', 'error');
    return;
  }

  addBtn.disabled = true;

  try {
    if (places.length === 0) {
      await loadPlaces();
    }

    const place = findPlace(text);
    if (!place) {
      showMessage('Tokio miesto nėra.', 'error');
      addBtn.disabled = false;
      return;
    }

    let exists = false;
    for (let i = 0; i < mainCities.length; i++) {
      if (mainCities[i].code === place.code) {
        exists = true;
      }
    }
    for (let i = 0; i < savedCities.length; i++) {
      if (simplify(savedCities[i]) === simplify(place.name)) {
        exists = true;
      }
    }
    if (exists) {
      showMessage('Šis miestas jau rodomas.', 'error');
      addBtn.disabled = false;
      return;
    }

    savedCities.push(place.name.toLowerCase());
    localStorage.setItem('savedCities', JSON.stringify(savedCities));
    cityInput.value = '';
    showMessage('Miestas pridėtas.', 'ok');
    showSavedCities();
  } catch (err) {
    showMessage('Nepavyko patikrinti miesto. Bandykite dar kartą.', 'error');
  }

  addBtn.disabled = false;
});

daySelect.addEventListener('change', function () {
  selectedDay = daySelect.value;
  localStorage.setItem('selectedDate', selectedDay);
  showMainCities();
  showSavedCities();
});


async function start() {
  showMainCities();
  try {
    await loadPlaces();
  } catch (err) {
    showMessage('Nepavyko gauti miestų sąrašo.', 'error');
  }
  showSavedCities();
}

start();
