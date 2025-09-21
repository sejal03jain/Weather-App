const API_KEY = '8860374d55ef4797b0a170253252109';
const BASE = 'https://api.weatherapi.com/v1/forecast.json';
let isCelsius = (localStorage.getItem('useC') || 'true') === 'true';

const input = document.getElementById('locationInput');
const btn = document.getElementById('getBtn');
const resultArea = document.getElementById('resultArea');
const forecastContainer = document.getElementById('forecastContainer');
const unitToggle = document.getElementById('unitToggle');

function updateToggleLabel(){ unitToggle.textContent = isCelsius ? '°C' : '°F'; }
updateToggleLabel();

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function showError(msg){ resultArea.innerHTML = `<div class="error">Error: ${escapeHtml(msg)}</div>`; forecastContainer.innerHTML=''; }

function setBackground(cond){
  const t = (cond||'').toLowerCase();
  let cls='bg-cloudy';
  if(t.includes('sun')||t.includes('clear')) cls='bg-sunny';
  else if(t.includes('cloud')||t.includes('overcast')) cls='bg-cloudy';
  else if(t.includes('rain')||t.includes('drizzle')) cls='bg-rainy';
  else if(t.includes('snow')||t.includes('sleet')) cls='bg-snowy';
  else if(t.includes('mist')||t.includes('fog')) cls='bg-mist';
  else if(t.includes('thunder')||t.includes('storm')) cls='bg-thunder';
  document.body.className=cls;
}

function renderWeather(data){
  const loc = `${data.location.name}, ${data.location.country}`;
  const tempC = data.current.temp_c;
  const tempF = Math.round((tempC*9/5+32)*10)/10;
  const cond = data.current.condition.text;
  const icon = 'https:' + data.current.condition.icon;
  const humidity = data.current.humidity;
  const wind = data.current.wind_kph;
  const localtime = data.location.localtime;

  setBackground(cond);

  resultArea.innerHTML=`
    <div class="card">
      <div class="icon"><img src="${icon}" alt="${escapeHtml(cond)}" width="64" height="64"></div>
      <div style="flex:1">
        <p class="temp">
          <span class="temp-value" data-c="${tempC}" data-f="${tempF}">${isCelsius?tempC:tempF}</span>
          <span style="font-size:14px;color:var(--muted);font-weight:600">${isCelsius?'°C':'°F'}</span>
        </p>
        <p class="desc">${escapeHtml(cond)} — <strong>${escapeHtml(loc)}</strong></p>
        <div class="meta">Humidity: ${humidity}% · Wind: ${wind} kph · Local time: ${localtime}</div>
      </div>
    </div>
  `;
}

function renderForecast(forecastDays){
  forecastContainer.innerHTML='';
  forecastDays.forEach(dayObj=>{
    const date=dayObj.date, cond=dayObj.day.condition.text, icon='https:'+dayObj.day.condition.icon;
    const maxC=dayObj.day.maxtemp_c, minC=dayObj.day.mintemp_c;
    const maxF=Math.round((maxC*9/5+32)*10)/10, minF=Math.round((minC*9/5+32)*10)/10;
    const displayMax=isCelsius?maxC:maxF, displayMin=isCelsius?minC:minF, unitLabel=isCelsius?'°C':'°F';
    const card=document.createElement('div');
    card.className='day-card';
    card.innerHTML=`
      <div class="date">${escapeHtml(date)}</div>
      <img class="small-icon" src="${icon}" alt="${escapeHtml(cond)}">
      <div class="cond">${escapeHtml(cond)}</div>
      <div style="margin-top:8px;font-weight:600">
        <span class="max" data-c="${maxC}" data-f="${maxF}">${displayMax}</span>${unitLabel} /
        <span class="min" data-c="${minC}" data-f="${minF}">${displayMin}</span>${unitLabel}
      </div>
    `;
    forecastContainer.appendChild(card);
  });
}

function updateUnitDisplays(){
  const tempSpan=resultArea.querySelector('.temp-value');
  if(tempSpan){
    const c=parseFloat(tempSpan.getAttribute('data-c'));
    const f=parseFloat(tempSpan.getAttribute('data-f'));
    tempSpan.textContent=isCelsius?Math.round(c*10)/10:Math.round(f*10)/10;
    tempSpan.nextElementSibling.textContent=isCelsius?'°C':'°F';
  }
  const dayCards=forecastContainer.querySelectorAll('.day-card');
  dayCards.forEach(card=>{
    const maxSpan=card.querySelector('.max'), minSpan=card.querySelector('.min');
    if(maxSpan && minSpan){
      const maxC=parseFloat(maxSpan.getAttribute('data-c')), maxF=parseFloat(maxSpan.getAttribute('data-f'));
      const minC=parseFloat(minSpan.getAttribute('data-c')), minF=parseFloat(minSpan.getAttribute('data-f'));
      maxSpan.textContent=isCelsius?Math.round(maxC*10)/10:Math.round(maxF*10)/10;
      minSpan.textContent=isCelsius?Math.round(minC*10)/10:Math.round(minF*10)/10;
    }
  });
  unitToggle.textContent=isCelsius?'°C':'°F';
}

async function fetchWeather(query){
  if(!query||!query.trim()){showError('Please enter a location'); return;}
  btn.disabled=true; btn.textContent='Loading...';
  const url=`${BASE}?key=${API_KEY}&q=${encodeURIComponent(query)}&days=3&aqi=yes&alerts=no`;
  try{
    const resp=await fetch(url);
    if(!resp.ok){
      let errText=`${resp.status} ${resp.statusText}`;
      try{const errJson=await resp.json(); if(errJson?.error?.message) errText=errJson.error.message;}catch(e){}
      throw new Error(errText);
    }
    const data=await resp.json();
    renderWeather(data);
    renderForecast(data.forecast.forecastday);
  }catch(err){showError(err.message||'Unknown error');}
  finally{btn.disabled=false; btn.textContent='Get Weather';}
}

btn.addEventListener('click', ()=>fetchWeather(input.value));
input.addEventListener('keydown', e=>{if(e.key==='Enter') fetchWeather(input.value);});
unitToggle.addEventListener('click', ()=>{
  isCelsius=!isCelsius;
  localStorage.setItem('useC',String(isCelsius));
  updateUnitDisplays();
});
