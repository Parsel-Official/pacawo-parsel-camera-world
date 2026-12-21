(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"\']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\'":"&#39;"}[char]));
  const state = { countries: [], selectedCountry: null, selectedCity: null, selectedCamera: null, cameras: [], globe: null, polygons: [], audio: false, favorites: [], commandHistory: [], autocompleteIndex: 0, cameraFilter: "all", cameraQuery: "", geoCountryFilter: "", geoCityFilter: "", editingCameraId: null, navigationSequence: 0, hoveredCameraId: null, showDensity: false };
  try {
    const saved = JSON.parse(localStorage.getItem("worldview:favorites") || "[]");
    state.favorites = Array.isArray(saved) ? saved.filter(id => typeof id === "string") : [];
  } catch { state.favorites = []; }
  const cities = [
    { name:"تهران", country:"Iran", lat:35.6892, lng:51.3890, population:"9.1M" },
    { name:"اصفهان", country:"Iran", lat:32.6546, lng:51.6680, population:"2.2M" },
    { name:"شیراز", country:"Iran", lat:29.5918, lng:52.5837, population:"1.6M" },
    { name:"مشهد", country:"Iran", lat:36.2605, lng:59.6168, population:"3.4M" },
    { name:"نیویورک", country:"United States of America", lat:40.7128, lng:-74.0060, population:"8.3M" },
    { name:"لس‌آنجلس", country:"United States of America", lat:34.0522, lng:-118.2437, population:"3.8M" },
    { name:"واشینگتن", country:"United States of America", lat:38.9072, lng:-77.0369, population:"0.7M" },
    { name:"لندن", country:"United Kingdom", lat:51.5072, lng:-0.1276, population:"8.9M" },
    { name:"منچستر", country:"United Kingdom", lat:53.4808, lng:-2.2426, population:"0.6M" },
    { name:"پاریس", country:"France", lat:48.8566, lng:2.3522, population:"2.1M" },
    { name:"مارسی", country:"France", lat:43.2965, lng:5.3698, population:"0.9M" },
    { name:"برلین", country:"Germany", lat:52.5200, lng:13.4050, population:"3.7M" },
    { name:"مونیخ", country:"Germany", lat:48.1351, lng:11.5820, population:"1.5M" },
    { name:"توکیو", country:"Japan", lat:35.6762, lng:139.6503, population:"14.0M" },
    { name:"اوساکا", country:"Japan", lat:34.6937, lng:135.5023, population:"2.7M" },
    { name:"دبی", country:"United Arab Emirates", lat:25.2048, lng:55.2708, population:"3.6M" },
    { name:"ابوظبی", country:"United Arab Emirates", lat:24.4539, lng:54.3773, population:"1.5M" },
    { name:"استانبول", country:"Turkey", lat:41.0082, lng:28.9784, population:"15.6M" },
    { name:"آنکارا", country:"Turkey", lat:39.9334, lng:32.8597, population:"5.8M" },
    { name:"تورنتو", country:"Canada", lat:43.6532, lng:-79.3832, population:"2.9M" },
    { name:"سئول", country:"South Korea", lat:37.5665, lng:126.9780, population:"9.4M" },
    { name:"سیدنی", country:"Australia", lat:-33.8688, lng:151.2093, population:"5.3M" },
    { name:"پکن", country:"China", lat:39.9042, lng:116.4074, population:"—" },
    { name:"دهلی نو", country:"India", lat:28.6139, lng:77.2090, population:"—" },
    { name:"بمبئی", country:"India", lat:19.0760, lng:72.8777, population:"—" },
    { name:"مسکو", country:"Russia", lat:55.7558, lng:37.6173, population:"—" },
    { name:"برازیلیا", country:"Brazil", lat:-15.7939, lng:-47.8828, population:"—" },
    { name:"سائوپائولو", country:"Brazil", lat:-23.5505, lng:-46.6333, population:"—" },
    { name:"مکزیکوسیتی", country:"Mexico", lat:19.4326, lng:-99.1332, population:"—" },
    { name:"مادرید", country:"Spain", lat:40.4168, lng:-3.7038, population:"—" },
    { name:"رم", country:"Italy", lat:41.9028, lng:12.4964, population:"—" },
    { name:"آمستردام", country:"Netherlands", lat:52.3676, lng:4.9041, population:"—" },
    { name:"استکهلم", country:"Sweden", lat:59.3293, lng:18.0686, population:"—" },
    { name:"اسلو", country:"Norway", lat:59.9139, lng:10.7522, population:"—" },
    { name:"زوریخ", country:"Switzerland", lat:47.3769, lng:8.5417, population:"—" },
    { name:"ریاض", country:"Saudi Arabia", lat:24.7136, lng:46.6753, population:"—" },
    { name:"قاهره", country:"Egypt", lat:30.0444, lng:31.2357, population:"—" },
    { name:"ژوهانسبورگ", country:"South Africa", lat:-26.2041, lng:28.0473, population:"—" },
    { name:"لاگوس", country:"Nigeria", lat:6.5244, lng:3.3792, population:"—" },
    { name:"نایروبی", country:"Kenya", lat:-1.2921, lng:36.8219, population:"—" },
    { name:"سنگاپور", country:"Singapore", lat:1.3521, lng:103.8198, population:"—" },
    { name:"بانکوک", country:"Thailand", lat:13.7563, lng:100.5018, population:"—" },
    { name:"جاکارتا", country:"Indonesia", lat:-6.2088, lng:106.8456, population:"—" },
    { name:"کوالالامپور", country:"Malaysia", lat:3.1390, lng:101.6869, population:"—" },
    { name:"هانوی", country:"Vietnam", lat:21.0278, lng:105.8342, population:"—" },
    { name:"مانیل", country:"Philippines", lat:14.5995, lng:120.9842, population:"—" },
    { name:"کراچی", country:"Pakistan", lat:24.8607, lng:67.0011, population:"—" },
    { name:"داکا", country:"Bangladesh", lat:23.8103, lng:90.4125, population:"—" },
    { name:"بوئنوس آیرس", country:"Argentina", lat:-34.6037, lng:-58.3816, population:"—" },
    { name:"سانتیاگو", country:"Chile", lat:-33.4489, lng:-70.6693, population:"—" },
    { name:"بوگوتا", country:"Colombia", lat:4.7110, lng:-74.0721, population:"—" },
    { name:"لیما", country:"Peru", lat:-12.0464, lng:-77.0428, population:"—" },
    { name:"آوکلند", country:"New Zealand", lat:-36.8509, lng:174.7645, population:"—" },
    { name:"آتن", country:"Greece", lat:37.9838, lng:23.7275, population:"—" },
    { name:"ورشو", country:"Poland", lat:52.2297, lng:21.0122, population:"—" },
    { name:"کی‌یف", country:"Ukraine", lat:50.4501, lng:30.5234, population:"—" },
    { name:"لیسبون", country:"Portugal", lat:38.7223, lng:-9.1393, population:"—" },
    { name:"دوبلین", country:"Ireland", lat:53.3498, lng:-6.2603, population:"—" },
    { name:"وین", country:"Austria", lat:48.2082, lng:16.3738, population:"—" },
    { name:"بروکسل", country:"Belgium", lat:50.8503, lng:4.3517, population:"—" }
  ];
  const cameraSeed = [
    ["CAM-001","میدان آزادی","تهران",35.6997,51.3380,true],["CAM-002","برج میلاد","تهران",35.7448,51.3753,true],
    ["CAM-003","میدان نقش جهان","اصفهان",32.6573,51.6776,true],["CAM-004","حافظیه","شیراز",29.9352,52.5767,false],
    ["CAM-005","Times Square","نیویورک",40.7580,-73.9855,true],["CAM-006","Central Park","نیویورک",40.7829,-73.9654,true],
    ["CAM-007","Tower Bridge","لندن",51.5055,-0.0754,true],["CAM-008","Shibuya Crossing","توکیو",35.6595,139.7005,true]
  ];
  state.cameras = cameraSeed.map(([id,name,city,lat,lng,online]) => ({id,name,city,lat,lng,online,source:"sample"}));
  const managedCameraKey = "worldview:user-cameras";
  try {
    const savedCameras = JSON.parse(localStorage.getItem(managedCameraKey) || "[]");
    if (Array.isArray(savedCameras)) {
      savedCameras.filter(camera => camera && typeof camera.id === "string" && typeof camera.name === "string" && typeof camera.city === "string" && Number.isFinite(camera.lat) && Number.isFinite(camera.lng) && camera.lat >= -90 && camera.lat <= 90 && camera.lng >= -180 && camera.lng <= 180)
        .forEach(camera => state.cameras.push({...camera, online:false, source:"user"}));
    }
  } catch { /* Ignore invalid local camera data and keep the demo seed. */ }

  const flagMap = {Iran:"🇮🇷","United States of America":"🇺🇸","United Kingdom":"🇬🇧",France:"🇫🇷",Germany:"🇩🇪",Japan:"🇯🇵","United Arab Emirates":"🇦🇪",Turkey:"🇹🇷",Canada:"🇨🇦","South Korea":"🇰🇷",Australia:"🇦🇺",China:"🇨🇳",India:"🇮🇳",Russia:"🇷🇺",Brazil:"🇧🇷",Mexico:"🇲🇽",Spain:"🇪🇸",Italy:"🇮🇹",Netherlands:"🇳🇱",Sweden:"🇸🇪",Norway:"🇳🇴",Switzerland:"🇨🇭","Saudi Arabia":"🇸🇦",Egypt:"🇪🇬","South Africa":"🇿🇦",Nigeria:"🇳🇬",Kenya:"🇰🇪",Singapore:"🇸🇬",Thailand:"🇹🇭",Indonesia:"🇮🇩",Malaysia:"🇲🇾",Vietnam:"🇻🇳",Philippines:"🇵🇭",Pakistan:"🇵🇰",Bangladesh:"🇧🇩",Argentina:"🇦🇷",Chile:"🇨🇱",Colombia:"🇨🇴",Peru:"🇵🇪","New Zealand":"🇳🇿",Greece:"🇬🇷",Poland:"🇵🇱",Ukraine:"🇺🇦",Portugal:"🇵🇹",Ireland:"🇮🇪",Austria:"🇦🇹",Belgium:"🇧🇪"};
  const faNames = {Iran:"ایران","United States of America":"ایالات متحده","United Kingdom":"بریتانیا",France:"فرانسه",Germany:"آلمان",Japan:"ژاپن","United Arab Emirates":"امارات",Turkey:"ترکیه",Canada:"کانادا","South Korea":"کره جنوبی",Australia:"استرالیا",China:"چین",India:"هند",Russia:"روسیه",Brazil:"برزیل",Mexico:"مکزیک",Spain:"اسپانیا",Italy:"ایتالیا",Netherlands:"هلند",Sweden:"سوئد",Norway:"نروژ",Switzerland:"سوئیس","Saudi Arabia":"عربستان سعودی",Egypt:"مصر","South Africa":"آفریقای جنوبی",Nigeria:"نیجریه",Kenya:"کنیا",Singapore:"سنگاپور",Thailand:"تایلند",Indonesia:"اندونزی",Malaysia:"مالزی",Vietnam:"ویتنام",Philippines:"فیلیپین",Pakistan:"پاکستان",Bangladesh:"بنگلادش",Argentina:"آرژانتین",Chile:"شیلی",Colombia:"کلمبیا",Peru:"پرو","New Zealand":"نیوزیلند",Greece:"یونان",Poland:"لهستان",Ukraine:"اوکراین",Portugal:"پرتغال",Ireland:"ایرلند",Austria:"اتریش",Belgium:"بلژیک"};
  const displayCountry = (name) => faNames[name] || name || "ناشناخته";
  const log = (message, type="") => {
    const line = document.createElement("div");
    line.className = "terminal-line " + type;
    line.textContent = message;
    $("terminalOutput").appendChild(line);
    $("terminalOutput").scrollTop = $("terminalOutput").scrollHeight;
  };
  const notify = (message) => {
    $("transitionText").textContent = message;
    $("transitionToast").classList.add("show");
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => $("transitionToast").classList.remove("show"), 1450);
  };
  const flyTo = (target, duration, level) => {
    if (!state.globe) return;
    const sequence = ++state.navigationSequence;
    const stage = $("globeViz");
    stage.dataset.navigationLevel = level;
    stage.classList.remove("navigation-arrival");
    stage.classList.add("navigation-flight");
    const current = state.globe.pointOfView();
    const transitAltitude = Math.min(3.2, Math.max(target.altitude * 1.75, target.altitude + .28, current.altitude * .72));
    state.globe.pointOfView({lat:target.lat,lng:target.lng,altitude:transitAltitude}, Math.min(520, Math.round(duration * .32)));
    window.clearTimeout(flyTo.timer);
    flyTo.timer = window.setTimeout(() => {
      if (sequence !== state.navigationSequence) return;
      state.globe.pointOfView(target, Math.max(650, duration - 420));
      stage.classList.remove("navigation-flight");
      stage.classList.add("navigation-arrival");
      window.clearTimeout(flyTo.arrivalTimer);
      flyTo.arrivalTimer = window.setTimeout(() => {
        if (sequence === state.navigationSequence) stage.classList.remove("navigation-arrival");
      }, 950);
    }, Math.min(420, Math.round(duration * .28)));
  };
  const countryCentroid = (feature) => {
    const points = [];
    const walk = (coords) => {
      if (typeof coords[0] === "number") points.push(coords);
      else coords.forEach(walk);
    };
    walk(feature.geometry.coordinates);
    if (!points.length) return {lat:0,lng:0};
    const lng = points.reduce((s,p)=>s+p[0],0)/points.length;
    const lat = points.reduce((s,p)=>s+p[1],0)/points.length;
    return {lat,lng};
  };
  const updateClock = () => {
    $("utcClock").textContent = "UTC " + new Date().toISOString().slice(11,19);
  };
  const updateBreadcrumb = () => {
    $("breadcrumb").innerHTML = '<button data-level="world">جهان</button>' +
      (state.selectedCountry ? '<span>›</span><button data-level="country">'+displayCountry(state.selectedCountry.properties.name)+'</button>' : '<span>›</span><span>نمای کلی</span>') +
      (state.selectedCity ? '<span>›</span><button data-level="city">'+state.selectedCity.name+'</button>' : "");
    $("breadcrumb").querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {
      if (btn.dataset.level === "world") resetWorld();
      else if (btn.dataset.level === "country" && state.selectedCountry) selectCountry(state.selectedCountry);
      else if (btn.dataset.level === "city" && state.selectedCity) selectCity(state.selectedCity);
    }));
  };
  const updateSelection = (name, meta, lat, lng) => {
    $("selectedName").textContent = name;
    $("selectedMeta").textContent = meta;
    $("selectedCoords").textContent = "LAT " + lat.toFixed(4) + " / LNG " + lng.toFixed(4);
    $("cameraPosition").textContent = lat.toFixed(2) + "° / " + lng.toFixed(2) + "°";
  };
  const renderCountries = (query="") => {
    const list = $("countryList");
    list.innerHTML = "";
    const filtered = state.countries.filter(f => (f.properties.name || "").toLowerCase().includes(query.toLowerCase()) || displayCountry(f.properties.name).includes(query));
    $("countryCount").textContent = String(filtered.length).padStart(2,"0");
    filtered.slice(0,90).forEach(feature => {
      const name = feature.properties.name;
      const row = document.createElement("button");
      row.className = "country-row" + (state.selectedCountry?.properties.name === name ? " active" : "");
      row.innerHTML = '<span class="country-flag">'+(flagMap[name] || "◈")+'</span><span>'+displayCountry(name)+'</span><span class="row-count">↗</span>';
      row.addEventListener("click", () => selectCountry(feature));
      list.appendChild(row);
    });
    if (!filtered.length) list.innerHTML = '<div class="loading-row">موردی پیدا نشد.</div>';
  };
  const renderCities = (query="") => {
    const list = $("countryList");
    const name = state.selectedCountry?.properties.name;
    const filtered = cities.filter(c => c.country === name && c.name.includes(query));
    list.innerHTML = "";
    $("countryCount").textContent = String(filtered.length).padStart(2,"0");
    if (!filtered.length) {
      list.innerHTML = '<div class="loading-row">شهر نمونه‌ای برای این کشور ثبت نشده است؛ از جستجو یا ترمینال استفاده کنید.</div>';
      return;
    }
    filtered.forEach(city => {
      const row = document.createElement("button");
      row.className = "country-row" + (state.selectedCity?.name === city.name ? " active" : "");
      row.innerHTML = '<span class="country-flag">⌖</span><span>'+city.name+'</span><span class="row-count">'+(city.population === "—" ? "CITY" : city.population)+'</span>';
      row.addEventListener("click", () => selectCity(city));
      list.appendChild(row);
    });
  };
  const isFavorite = (camera) => state.favorites.includes(camera.id);
  const toggleFavorite = (camera) => {
    state.favorites = isFavorite(camera) ? state.favorites.filter(id => id !== camera.id) : [...state.favorites, camera.id];
    try { localStorage.setItem("worldview:favorites", JSON.stringify(state.favorites)); }
    catch (error) { log("FAVORITES STORAGE UNAVAILABLE: " + error.message, "error"); }
    renderCameras();
    if (!$("multiviewOverlay").classList.contains("hidden")) renderMultiView();
    log((isFavorite(camera) ? "ADDED TO" : "REMOVED FROM") + " FAVORITES: " + camera.id, "success");
  };
  const cameraCountry = (camera) => cities.find(city => city.name === camera.city)?.country || "";
  const renderGeoFilters = () => {
    const countrySelect = $("cameraCountryFilter");
    const citySelect = $("cameraCityFilter");
    const countries = [...new Set(cities.map(city => city.country))].sort((a,b)=>displayCountry(a).localeCompare(displayCountry(b),"fa"));
    const countryValue = state.geoCountryFilter;
    countrySelect.replaceChildren();
    const allCountries = document.createElement("option");
    allCountries.value = "";
    allCountries.textContent = "همه کشورها";
    countrySelect.appendChild(allCountries);
    countries.forEach(country => {
      const option = document.createElement("option");
      option.value = country;
      option.textContent = displayCountry(country);
      countrySelect.appendChild(option);
    });
    if (countryValue && countries.includes(countryValue)) countrySelect.value = countryValue;
    else { state.geoCountryFilter = ""; countrySelect.value = ""; }
    const availableCities = [...new Set(state.cameras.filter(camera => !state.geoCountryFilter || cameraCountry(camera) === state.geoCountryFilter).map(camera => camera.city))].sort((a,b)=>a.localeCompare(b,"fa"));
    citySelect.replaceChildren();
    const allCities = document.createElement("option");
    allCities.value = "";
    allCities.textContent = "همه شهرها";
    citySelect.appendChild(allCities);
    availableCities.forEach(city => {
      const option = document.createElement("option");
      option.value = city;
      option.textContent = city;
      citySelect.appendChild(option);
    });
    if (availableCities.includes(state.geoCityFilter)) citySelect.value = state.geoCityFilter;
    else { state.geoCityFilter = ""; citySelect.value = ""; }
    countrySelect.disabled = !countries.length;
    citySelect.disabled = !availableCities.length;
  };
  const renderCameras = () => {
    const activeCity = state.selectedCity?.name;
    const mapScoped = activeCity ? state.cameras.filter(c => c.city === activeCity) : state.selectedCountry ? state.cameras.filter(c => cities.some(city => city.country === state.selectedCountry.properties.name && city.name === c.city)) : state.cameras;
    renderGeoFilters();
    const relevant = mapScoped.filter(camera => {
      const countryMatch = !state.geoCountryFilter || cameraCountry(camera) === state.geoCountryFilter;
      const cityMatch = !state.geoCityFilter || camera.city === state.geoCityFilter;
      return countryMatch && cityMatch;
    });
    $("cameraTotal").textContent = String(state.cameras.length).padStart(2,"0");
    $("cameraOnline").textContent = String(state.cameras.filter(c=>c.online).length).padStart(2,"0");
    $("cameraCount").textContent = String(relevant.length).padStart(2,"0");
    const coveredCities = new Set(relevant.map(camera => camera.city).filter(Boolean));
    const coveredCountries = new Set(relevant.map(camera => cameraCountry(camera)).filter(Boolean));
    $("cameraScopeSummary").textContent = relevant.length
      ? relevant.length + " موقعیت ثبت‌شده · " + coveredCities.size + " شهر · " + coveredCountries.size + " کشور"
      : "در این محدوده موقعیتی ثبت نشده است";
    $("densitySummary").textContent = state.showDensity
      ? relevant.length + " نقطه نمونه/محلی در تراکم جغرافیایی"
      : relevant.length + " نقطه ثبت‌شده · نمایش منفرد";
    const filtered = relevant.filter(camera => {
      const matchesFilter = state.cameraFilter === "online" ? camera.online : state.cameraFilter === "favorites" ? isFavorite(camera) : true;
      const q = state.cameraQuery.trim().toLocaleLowerCase();
      const matchesQuery = !q || [camera.name,camera.id,camera.city].some(value => value.toLocaleLowerCase().includes(q));
      return matchesFilter && matchesQuery;
    });
    $("cameraCount").textContent = String(filtered.length).padStart(2,"0");
    document.querySelectorAll("[data-camera-filter]").forEach(button => {
      const active = button.dataset.cameraFilter === state.cameraFilter;
      button.classList.toggle("active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    const list = $("cameraList");
    list.innerHTML = "";
    filtered.forEach(camera => {
      const row = document.createElement("button");
      const wrap = document.createElement("div");
      wrap.className = "camera-row-wrap";
      row.className = "camera-row" + (state.selectedCamera?.id === camera.id ? " active" : "");
      row.setAttribute("aria-pressed",String(state.selectedCamera?.id === camera.id));
      row.setAttribute("aria-label",camera.name+" · "+camera.city+" · "+(camera.source === "user" ? "نقطه محلی" : "داده نمونه"));
      row.innerHTML = '<span class="camera-thumb">⌖</span><span class="camera-copy"><strong>'+camera.name+'</strong><small>'+camera.id+' / '+camera.city+'</small></span><i class="camera-state '+(camera.online?"":"offline")+'"></i>';
      row.addEventListener("click", () => selectCamera(camera));
      const favorite = document.createElement("button");
      favorite.className = "favorite-toggle" + (isFavorite(camera) ? " active" : "");
      favorite.type = "button";
      favorite.title = isFavorite(camera) ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";
      favorite.setAttribute("aria-label", favorite.title);
      favorite.textContent = isFavorite(camera) ? "★" : "☆";
      favorite.addEventListener("click", (event) => { event.stopPropagation(); toggleFavorite(camera); });
      wrap.append(row, favorite);
      list.appendChild(wrap);
    });
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "loading-row";
      empty.textContent = relevant.length ? "با این فیلتر دوربینی پیدا نشد." : "در این محدوده دوربین نمونه‌ای ثبت نشده است.";
      list.appendChild(empty);
    }
    if (state.globe) {
      state.globe
        .pointsData(state.showDensity ? [] : relevant)
        .hexBinPointsData(state.showDensity ? relevant : [])
        .hexBinPointWeight(()=>1)
        .hexBinResolution(5)
        .hexMargin(.18)
        .hexAltitude(d=>Math.min(.008+d.sumWeight*.004,.04))
        .hexTopColor(d=>d.sumWeight>=3?"rgba(255,83,107,.9)":d.sumWeight===2?"rgba(255,178,89,.84)":"rgba(54,217,232,.72)")
        .hexSideColor(d=>d.sumWeight>=3?"rgba(170,49,72,.82)":d.sumWeight===2?"rgba(156,93,48,.78)":"rgba(23,116,133,.8)")
        .hexLabel(d=>'<div class="globe-marker-tooltip"><strong>'+d.sumWeight+' نقطه ثبت‌شده</strong><span>'+d.points.map(point=>escapeHtml(point.name)).join(" · ")+'</span><small>تراکم داده‌های نمونه و محلی</small></div>')
        .hexTransitionDuration(650)
        .hexBinMerge(false)
        .pointColor(d => state.selectedCamera?.id === d.id ? "#fff2a6" : d.online ? "#ff536b" : "#48c7d8")
        .pointAltitude(d => state.selectedCamera?.id === d.id ? .035 : d.online ? .019 : .012)
        .pointRadius(d => state.selectedCamera?.id === d.id ? .34 : d.online ? .24 : .19)
        .pointResolution(12)
        .pointLabel(d => '<div class="globe-marker-tooltip"><strong>'+escapeHtml(d.name)+'</strong><span>'+escapeHtml(d.id)+' · '+escapeHtml(d.city)+'</span><small>'+(d.online?'نمونه فعال':'نقطه ثبت‌شده / آفلاین')+'</small></div>')
        .ringsData(state.selectedCamera && relevant.some(camera => camera.id === state.selectedCamera.id) ? [state.selectedCamera] : [])
        .ringLat(d => d.lat).ringLng(d => d.lng)
        .ringColor(() => t => 'rgba(80,220,235,'+(1-t)+')')
        .ringMaxRadius(2.4).ringPropagationSpeed(1.8).ringRepeatPeriod(1050);
    }
  };
  const persistManagedCameras = () => {
    const managed = state.cameras.filter(camera => camera.source === "user").map(({id,name,city,lat,lng}) => ({id,name,city,lat,lng}));
    localStorage.setItem(managedCameraKey, JSON.stringify(managed));
  };
  const renderManagedCameras = () => {
    const list = $("managedCameraList");
    list.innerHTML = "";
    const managed = state.cameras.filter(camera => camera.source === "user");
    $("managedCameraCount").textContent = String(managed.length).padStart(2,"0");
    if (!managed.length) {
      const empty = document.createElement("p");
      empty.className = "managed-empty";
      empty.textContent = "هنوز نقطه‌ای ثبت نکرده‌اید.";
      list.appendChild(empty);
      return;
    }
    managed.forEach(camera => {
      const row = document.createElement("div");
      row.className = "managed-camera-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = camera.name;
      const meta = document.createElement("small");
      meta.textContent = camera.id + " / " + camera.city + " / " + camera.lat.toFixed(3) + ", " + camera.lng.toFixed(3);
      info.append(name, meta);
      const actions = document.createElement("div");
      actions.className = "managed-camera-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "ویرایش";
      edit.addEventListener("click", () => editManagedCamera(camera));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "حذف";
      remove.addEventListener("click", () => deleteManagedCamera(camera.id));
      actions.append(edit, remove);
      row.append(info, actions);
      list.appendChild(row);
    });
  };
  const resetCameraForm = () => {
    state.editingCameraId = null;
    $("cameraManagerForm").reset();
    $("cameraFormTitle").textContent = "افزودن نقطه جدید";
    $("cameraSaveButton").textContent = "ثبت نقطه";
    $("cameraCancelEdit").classList.add("hidden");
  };
  const openCameraManager = () => {
    $("cameraManagerOverlay").classList.remove("hidden");
    $("cameraManagerOverlay").setAttribute("aria-hidden","false");
    renderManagedCameras();
    resetCameraForm();
  };
  const closeCameraManager = () => {
    $("cameraManagerOverlay").classList.add("hidden");
    $("cameraManagerOverlay").setAttribute("aria-hidden","true");
    resetCameraForm();
  };
  const editManagedCamera = (camera) => {
    state.editingCameraId = camera.id;
    $("cameraNameInput").value = camera.name;
    $("cameraCityInput").value = camera.city;
    $("cameraLatInput").value = camera.lat;
    $("cameraLngInput").value = camera.lng;
    $("cameraFormTitle").textContent = "ویرایش " + camera.id;
    $("cameraSaveButton").textContent = "ذخیره تغییرات";
    $("cameraCancelEdit").classList.remove("hidden");
    $("cameraNameInput").focus();
  };
  const deleteManagedCamera = (id) => {
    const camera = state.cameras.find(item => item.id === id && item.source === "user");
    if (!camera || !window.confirm("این نقطه محلی حذف شود؟")) return;
    state.cameras = state.cameras.filter(item => item.id !== id);
    state.favorites = state.favorites.filter(favoriteId => favoriteId !== id);
    try {
      persistManagedCameras();
      localStorage.setItem("worldview:favorites", JSON.stringify(state.favorites));
    } catch (error) { log("LOCAL STORAGE ERROR: " + error.message, "error"); }
    if (state.selectedCamera?.id === id) {
      clearCameraSelection();
    }
    renderManagedCameras();
    renderCameras();
    if (!$("multiviewOverlay").classList.contains("hidden")) renderMultiView();
    log("LOCAL CAMERA REMOVED: " + id, "success");
  };
  const saveManagedCamera = (event) => {
    event.preventDefault();
    const name = $("cameraNameInput").value.trim();
    const city = $("cameraCityInput").value.trim();
    const lat = Number($("cameraLatInput").value);
    const lng = Number($("cameraLngInput").value);
    if (!name || !city || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      $("cameraManagerError").textContent = "نام، شهر و مختصات معتبر وارد کنید. عرض جغرافیایی: ۹۰- تا ۹۰ و طول جغرافیایی: ۱۸۰- تا ۱۸۰.";
      return;
    }
    $("cameraManagerError").textContent = "";
    if (state.editingCameraId) {
      const camera = state.cameras.find(item => item.id === state.editingCameraId && item.source === "user");
      if (!camera) return;
      Object.assign(camera, {name,city,lat,lng,online:false});
      if (state.selectedCamera?.id === camera.id) state.selectedCamera = camera;
      log("LOCAL CAMERA UPDATED: " + camera.id, "success");
    } else {
      let sequence = state.cameras.filter(camera => camera.source === "user").length + 1;
      let id = "CAM-U-" + String(sequence).padStart(3,"0");
      while (state.cameras.some(camera => camera.id === id)) id = "CAM-U-" + String(++sequence).padStart(3,"0");
      state.cameras.push({id,name,city,lat,lng,online:false,source:"user"});
      log("LOCAL CAMERA ADDED: " + id, "success");
    }
    try { persistManagedCameras(); }
    catch (error) { $("cameraManagerError").textContent = "ذخیره‌سازی محلی انجام نشد: " + error.message; return; }
    renderManagedCameras();
    renderCameras();
    resetCameraForm();
  };
  const selectCountry = (feature) => {
    state.selectedCountry = feature; state.selectedCity = null;
    state.geoCountryFilter = feature.properties.name; state.geoCityFilter = "";
    clearCameraSelection();
    const center = countryCentroid(feature);
    notify("در حال حرکت به " + displayCountry(feature.properties.name));
    flyTo({lat:center.lat,lng:center.lng,altitude:1.45},1900,"country");
    state.globe?.polygonsTransitionDuration(850);
    updateSelection(displayCountry(feature.properties.name),"کشور انتخاب شد · برای ادامه یک شهر را انتخاب کنید.",center.lat,center.lng);
    $("stageLabel").textContent = "COUNTRY / " + String(feature.properties.name).toUpperCase();
    updateBreadcrumb(); renderCities(); renderCameras(); renderCountries();
    log("NAVIGATE COUNTRY: "+feature.properties.name,"success");
  };
  const selectCity = (city) => {
    state.selectedCity = city;
    state.geoCountryFilter = city.country; state.geoCityFilter = city.name;
    clearCameraSelection();
    notify("در حال نزدیک‌شدن به " + city.name);
    flyTo({lat:city.lat,lng:city.lng,altitude:.42},2050,"city");
    updateSelection(city.name,displayCountry(city.country)+(city.population === "—" ? " · موقعیت شهری" : " · جمعیت "+city.population),city.lat,city.lng);
    $("stageLabel").textContent = "CITY / " + city.name.toUpperCase();
    updateBreadcrumb(); renderCities(); renderCameras();
    log("NAVIGATE CITY: "+city.name+" ["+city.lat+", "+city.lng+"]","success");
  };
  const clearCameraSelection = () => {
    state.selectedCamera = null;
    $("cameraPreview").classList.remove("camera-preview-selected");
    $("cameraPreview").removeAttribute("data-selected-camera");
    $("previewName").textContent = "انتخاب دوربین";
    $("previewLocation").textContent = "برای مشاهده جزئیات، یک دوربین را انتخاب کنید.";
    $("previewCode").textContent = "NO SIGNAL SELECTED";
    $("previewStatus").textContent = "NO LIVE FEED";
    $("inspectorId").textContent = "—";
    $("inspectorCountry").textContent = "—";
    $("inspectorCity").textContent = "—";
    $("inspectorCoordinates").textContent = "—";
    $("inspectorSource").textContent = "—";
    $("inspectorState").textContent = "بدون انتخاب";
    $("stageLabel").textContent = state.selectedCity ? "CITY / "+state.selectedCity.name.toUpperCase() : state.selectedCountry ? "COUNTRY / "+String(state.selectedCountry.properties.name).toUpperCase() : "EARTH / GLOBAL VIEW";
    renderCameras();
  };
  const selectCamera = (camera) => {
    state.selectedCamera = camera;
    notify("در حال تمرکز روی نقطه دوربین");
    flyTo({lat:camera.lat,lng:camera.lng,altitude:.16},1750,"camera");
    const city = cities.find(item => item.name === camera.city);
    updateSelection(camera.name,camera.id+" · "+camera.city,camera.lat,camera.lng);
    $("previewName").textContent = camera.name;
    $("previewLocation").textContent = camera.id+" / "+camera.city+" / "+(camera.online?"DEMO ACTIVE":"REGISTERED POINT");
    $("previewCode").textContent = camera.online ? "DEMO SIGNAL // "+camera.id : "POINT REGISTERED // NO LIVE FEED";
    $("previewStatus").textContent = "NO LIVE FEED";
    $("inspectorId").textContent = camera.id;
    $("inspectorCountry").textContent = city ? displayCountry(city.country) : "ثبت نشده";
    $("inspectorCity").textContent = camera.city || "ثبت نشده";
    $("inspectorCoordinates").textContent = camera.lat.toFixed(5)+" / "+camera.lng.toFixed(5);
    $("inspectorSource").textContent = camera.source === "user" ? "نقطه محلی کاربر" : "داده نمونه برنامه";
    $("inspectorState").textContent = camera.source === "user" ? "ثبت‌شده؛ بدون استریم" : camera.online ? "نمونه نمایشی فعال؛ بدون استریم" : "نمونه آفلاین؛ بدون استریم";
    $("cameraPreview").classList.add("camera-preview-selected");
    $("cameraPreview").dataset.selectedCamera = camera.id;
    $("stageLabel").textContent = "CAMERA / "+camera.id;
    renderCameras();
    log("CAMERA FOCUS: "+camera.id+" / "+camera.name, "success");
  };
  const resetWorld = () => {
    state.selectedCountry = null; state.selectedCity = null;
    state.geoCountryFilter = ""; state.geoCityFilter = "";
    clearCameraSelection();
    flyTo({lat:18,lng:12,altitude:2.35},1750,"world");
    updateSelection("نمای جهانی","برای شروع، یک کشور را روی کره انتخاب کنید.",0,0);
    $("stageLabel").textContent = "EARTH / GLOBAL VIEW";
    updateBreadcrumb(); renderCountries($("locationSearch").value); renderCameras();
    log("VIEW RESET: GLOBAL","success");
  };
  const searchLocation = (value) => {
    const q = value.trim().toLowerCase();
    if (!q) { state.selectedCountry ? renderCities() : renderCountries(); return; }
    const city = cities.find(c => c.name.toLowerCase().includes(q));
    if (city) {
      const country = state.countries.find(f=>f.properties.name===city.country);
      if (country && state.selectedCountry?.properties.name!==city.country) selectCountry(country);
      selectCity(city); return;
    }
    const country = state.countries.find(f => (f.properties.name||"").toLowerCase().includes(q) || displayCountry(f.properties.name).includes(value.trim()));
    if (country) { selectCountry(country); return; }
    state.selectedCountry ? renderCities(value.trim()) : renderCountries(value.trim());
  };
  const renderMultiView = () => {
    const grid = $("multiviewGrid");
    grid.innerHTML = "";
    const selected = state.cameras.filter(camera => state.favorites.includes(camera.id));
    $("multiviewCount").textContent = selected.length + " / 8";
    if (!selected.length) {
      const empty = document.createElement("div");
      empty.className = "multiview-empty";
      empty.textContent = "هنوز دوربینی به علاقه‌مندی‌ها اضافه نشده است. از ستاره کنار دوربین‌ها استفاده کنید.";
      grid.appendChild(empty);
      return;
    }
    selected.forEach(camera => {
      const card = document.createElement("article");
      card.className = "multiview-card";
      const screen = document.createElement("div");
      screen.className = "multiview-screen";
      const stateLabel = document.createElement("span");
      stateLabel.className = "multiview-demo-label";
      stateLabel.textContent = "DEMO PREVIEW";
      const name = document.createElement("strong");
      name.textContent = camera.name;
      const meta = document.createElement("small");
      meta.textContent = camera.id + " / " + camera.city;
      const open = document.createElement("button");
      open.type = "button";
      open.textContent = "تمرکز روی دوربین";
      open.addEventListener("click", () => { toggleMultiView(false); selectCamera(camera); });
      screen.appendChild(stateLabel);
      card.append(screen, name, meta, open);
      grid.appendChild(card);
    });
  };
  const toggleMultiView = (force) => {
    const overlay = $("multiviewOverlay");
    const show = typeof force === "boolean" ? force : overlay.classList.contains("hidden");
    overlay.classList.toggle("hidden", !show);
    overlay.setAttribute("aria-hidden", String(!show));
    if (show) renderMultiView();
  };
  const commands = {
    HELP: () => ["AVAILABLE COMMANDS:","HELP                 show this help","COUNTRIES            list loaded countries","CITIES               list cities in selected country","GO <country>         fly to a country","CITY <city>          zoom to a sample city","CAMERAS              list camera demo points","CAM <camera-id>      focus a camera point","FAV <camera-id>      toggle camera favorite","FAVORITES            list favorite cameras","MULTIVIEW            open favorite camera grid","CLOSEVIEW            close multi-view","HOME                 reset globe to world view","FILTER COUNTRY <name> filter camera points by country","FILTER CITY <name>    filter camera points by city","FILTER RESET         clear geographic filters","STATUS               show current selection"],
    COUNTRIES: () => state.countries.slice(0,30).map(f=>f.properties.name).concat(state.countries.length>30?["... "+(state.countries.length-30)+" more"]:[]),
    CITIES: () => state.selectedCountry ? cities.filter(c=>c.country===state.selectedCountry.properties.name).map(c=>c.name+" / "+c.population) : ["Select a country first: GO Iran"],
    CAMERAS: () => state.cameras.map(c=>c.id+" | "+c.name+" | "+c.city+" | "+(c.online?"ONLINE":"OFFLINE")),
    STATUS: () => ["VIEW: "+(state.selectedCamera?.id || state.selectedCity?.name || state.selectedCountry?.properties.name || "GLOBAL"),"COUNTRIES LOADED: "+state.countries.length,"CAMERAS: "+state.cameras.length+" REGISTERED","FAVORITES: "+state.favorites.length],
    FAVORITES: () => state.cameras.filter(camera => isFavorite(camera)).map(camera => camera.id+" | "+camera.name+" | "+camera.city).concat(state.favorites.length ? [] : ["No favorites yet. Use FAV <camera-id> or the star beside a camera."]),
    MULTIVIEW: () => { toggleMultiView(true); return ["Multi-view opened."]; },
    CLOSEVIEW: () => { toggleMultiView(false); return ["Multi-view closed."]; },
    HOME: () => { resetWorld(); return ["Returned to global view."]; }
  };
  const runCommand = (raw) => {
    const parts = raw.trim().split(/\s+/); const cmd = (parts.shift()||"").toUpperCase(); const arg = parts.join(" ");
    if (!cmd) return;
    log("PACAWO:// "+raw);
    if (commands[cmd]) { commands[cmd]().forEach(line=>log(line,"success")); return; }
    if (cmd==="FILTER") {
      const filterParts = arg.trim().split(/\s+/);
      const filterType = (filterParts.shift() || "").toUpperCase();
      const filterValue = filterParts.join(" ").trim();
      if (filterType==="RESET") {
        resetWorld();
        log("GEOGRAPHIC FILTERS CLEARED.", "success");
      } else if (filterType==="COUNTRY" && filterValue) {
        const country = state.countries.find(feature => (feature.properties.name || "").toLowerCase().includes(filterValue.toLowerCase()) || displayCountry(feature.properties.name).includes(filterValue));
        if (!country) { log("Country not found. Try COUNTRIES.", "error"); return; }
        selectCountry(country);
        log("CAMERA FILTER: COUNTRY / " + displayCountry(country.properties.name), "success");
      } else if (filterType==="CITY" && filterValue) {
        const city = cities.find(item => item.name.toLowerCase().includes(filterValue.toLowerCase()));
        if (!city) { log("City not found in demo city index.", "error"); return; }
        const country = state.countries.find(feature => feature.properties.name === city.country);
        if (country && state.selectedCountry?.properties.name !== city.country) selectCountry(country);
        selectCity(city);
        log("CAMERA FILTER: CITY / " + city.name, "success");
      } else {
        log("Usage: FILTER COUNTRY <name> | FILTER CITY <name> | FILTER RESET", "error");
      }
      return;
    }
    if (cmd==="GO") {
      const match = state.countries.find(f=>(f.properties.name||"").toLowerCase().includes(arg.toLowerCase()) || displayCountry(f.properties.name).includes(arg));
      if (match) selectCountry(match); else log("Country not found. Try COUNTRIES or search by name.","error");
      return;
    }
    if (cmd==="CITY") {
      const city = cities.find(c=>c.name.toLowerCase().includes(arg.toLowerCase()));
      if (city) { const country=state.countries.find(f=>f.properties.name===city.country); if(country && state.selectedCountry?.properties.name!==city.country) selectCountry(country); selectCity(city); }
      else log("City not found in demo city index.","error");
      return;
    }
    if (cmd==="CAM" || cmd==="FAV") {
      const camera=state.cameras.find(c=>c.id.toLowerCase()===arg.toLowerCase());
      if (!camera) { log("Camera ID not found. Try CAMERAS.", "error"); return; }
      if (cmd==="CAM") selectCamera(camera); else toggleFavorite(camera);
      return;
    }
    log("Unknown command: "+cmd+". Type HELP for available commands.","error");
  };
  const initGlobe = async () => {
    if (typeof Globe !== "function") throw new Error("Globe.gl library did not load");
    const globe = Globe()( $("globeViz") )
      .backgroundColor("rgba(0,0,0,0)")
      .showAtmosphere(true).atmosphereColor("#36b9d0").atmosphereAltitude(.16)
      .globeImageUrl("./node_modules/three-globe/example/img/earth-night.jpg")
      .bumpImageUrl("./node_modules/three-globe/example/img/earth-topology.png")
      .showGraticules(true)
      .graticuleColor(() => "rgba(66,177,197,.13)")
      .polygonCapColor(() => "rgba(28,113,133,.12)")
      .polygonSideColor(() => "rgba(20,80,101,.18)")
      .polygonStrokeColor(() => "rgba(65,205,220,.52)")
      .polygonAltitude(.006)
      .polygonsTransitionDuration(850)
      .onPolygonClick(feature => selectCountry(feature))
      .pointsData(state.cameras).pointLat(d=>d.lat).pointLng(d=>d.lng)
      .hexBinPointsData([]).hexBinPointWeight(()=>1).hexBinResolution(5).hexMargin(.18)
      .hexAltitude(d=>Math.min(.008+d.sumWeight*.004,.04))
      .hexTopColor(d=>d.sumWeight>=3?"rgba(255,83,107,.9)":d.sumWeight===2?"rgba(255,178,89,.84)":"rgba(54,217,232,.72)")
      .hexSideColor(d=>d.sumWeight>=3?"rgba(170,49,72,.82)":d.sumWeight===2?"rgba(156,93,48,.78)":"rgba(23,116,133,.8)")
      .hexLabel(d=>'<div class="globe-marker-tooltip"><strong>'+d.sumWeight+' نقطه ثبت‌شده</strong><span>'+d.points.map(point=>escapeHtml(point.name)).join(" · ")+'</span><small>تراکم داده‌های نمونه و محلی</small></div>')
      .hexTransitionDuration(650).hexBinMerge(false)
      .onHexClick(hex=>{const target=hex.points.reduce((best,point)=>!best||Math.hypot(point.lat-hex.center.lat,point.lng-hex.center.lng)<Math.hypot(best.lat-hex.center.lat,best.lng-hex.center.lng)?point:best,null);if(target)selectCamera(target);})
      .pointColor(d=>state.selectedCamera?.id===d.id?"#fff2a6":d.online?"#ff536b":"#48c7d8")
      .pointAltitude(d=>state.selectedCamera?.id===d.id ? .035 : d.online ? .019 : .012)
      .pointRadius(d=>state.selectedCamera?.id===d.id ? .34 : d.online ? .24 : .19)
      .pointResolution(12)
      .pointLabel(d=>'<div class="globe-marker-tooltip"><strong>'+escapeHtml(d.name)+'</strong><span>'+escapeHtml(d.id)+' · '+escapeHtml(d.city)+'</span><small>'+(d.online?'نمونه فعال':'نقطه ثبت‌شده / آفلاین')+'</small></div>')
      .ringsData([]).ringLat(d=>d.lat).ringLng(d=>d.lng)
      .ringColor(()=>t=>'rgba(80,220,235,'+(1-t)+')').ringMaxRadius(2.4).ringPropagationSpeed(1.8).ringRepeatPeriod(1050)
      .onPointHover(point=>{state.hoveredCameraId=point?.id||null;const el=$("globeViz");el.style.cursor=point?"pointer":"grab";})
      .onPointClick(point=>selectCamera(point));
    state.globe = globe;
    globe.pointOfView({lat:18,lng:12,altitude:2.35},0);
    const resize = () => { const box=$("globeViz").getBoundingClientRect(); globe.width(box.width).height(box.height); };
    window.addEventListener("resize",resize); resize();
    const response = await fetch("./node_modules/world-atlas/countries-110m.json");
    if (!response.ok) throw new Error("Country map request failed: "+response.status);
    const topology = await response.json();
    state.countries = topojson.feature(topology,topology.objects.countries).features.filter(f=>f.properties && f.properties.name);
    globe.polygonsData(state.countries);
    renderCountries(); renderCameras();
    log("MAP DATA READY: "+state.countries.length+" COUNTRIES","success");
  };
  $("densityToggle").addEventListener("click",()=>{
    state.showDensity=!state.showDensity;
    const button=$("densityToggle");
    button.setAttribute("aria-pressed",String(state.showDensity));
    button.classList.toggle("active",state.showDensity);
    button.textContent=state.showDensity?"◎ نمایش نقاط":"▥ تراکم نقاط";
    renderCameras();
    log(state.showDensity?"DENSITY VIEW ENABLED: REGISTERED SAMPLE / LOCAL POINTS":"INDIVIDUAL POINT VIEW ENABLED","success");
  });
  $("terminalForm").addEventListener("submit",event=>{
    event.preventDefault();
    const value=$("terminalInput").value;
    if (value.trim()) state.commandHistory.push(value);
    runCommand(value);
    $("terminalInput").value="";
    state.autocompleteIndex=0;
  });
  $("terminalInput").addEventListener("keydown",event=>{
    if (event.key!=="Tab") return;
    event.preventDefault();
    const input=$("terminalInput");
    const parts=input.value.trimStart().split(/\s+/);
    const command=(parts[0]||"").toUpperCase();
    const prefix=parts.slice(1).join(" ").toLowerCase();
    let options=[];
    if (parts.length<=1) options=["HELP","COUNTRIES","CITIES","GO","CITY","CAMERAS","CAM","FAV","FAVORITES","MULTIVIEW","CLOSEVIEW","STATUS","HOME","FILTER"];
    else if (command==="CAM" || command==="FAV") options=state.cameras.map(camera=>camera.id);
    else if (command==="CITY") options=cities.map(city=>city.name);
    else if (command==="GO") options=state.countries.map(country=>country.properties.name);
    else if (command==="FILTER") options=parts.length<=2?["COUNTRY","CITY","RESET"]:parts[1]?.toUpperCase()==="COUNTRY"?state.countries.map(country=>country.properties.name):parts[1]?.toUpperCase()==="CITY"?cities.map(city=>city.name):[];
    const matches=options.filter(option=>option.toLowerCase().startsWith(prefix));
    if (!matches.length) return;
    const next=matches[state.autocompleteIndex % matches.length];
    state.autocompleteIndex++;
    input.value=parts.length<=1?next:parts[0]+" "+next;
  });
  $("clearCameraSelection").addEventListener("click",clearCameraSelection);
  $("cameraSearch").addEventListener("input",event=>{state.cameraQuery=event.target.value;renderCameras();});
  $("cameraCountryFilter").addEventListener("change",event=>{
    const value=event.target.value;
    const country=value ? state.countries.find(feature=>feature.properties.name===value) : null;
    if (country) selectCountry(country); else resetWorld();
  });
  $("cameraCityFilter").addEventListener("change",event=>{
    const value=event.target.value;
    const city=value ? cities.find(item=>item.name===value) : null;
    if (city) {
      const country=state.countries.find(feature=>feature.properties.name===city.country);
      if (country && state.selectedCountry?.properties.name!==city.country) selectCountry(country);
      if (state.selectedCity?.name!==city.name) selectCity(city);
      else renderCameras();
    } else if (state.geoCountryFilter) {
      const country=state.countries.find(feature=>feature.properties.name===state.geoCountryFilter);
      if (country) selectCountry(country); else { state.geoCityFilter=""; clearCameraSelection(); }
    } else resetWorld();
  });
  $("openCameraManager").addEventListener("click", openCameraManager);
  $("closeCameraManager").addEventListener("click", closeCameraManager);
  $("cameraManagerOverlay").addEventListener("click",event=>{if(event.target.id==="cameraManagerOverlay")closeCameraManager();});
  $("cameraManagerForm").addEventListener("submit", saveManagedCamera);
  $("cameraCancelEdit").addEventListener("click", resetCameraForm);
  document.querySelectorAll("[data-camera-filter]").forEach(button=>button.addEventListener("click",()=>{
    state.cameraFilter=button.dataset.cameraFilter;
    renderCameras();
  }));
  $("multiviewBtn").addEventListener("click",()=>toggleMultiView());
  $("closeMultiview").addEventListener("click",()=>toggleMultiView(false));
  $("multiviewOverlay").addEventListener("click",event=>{if(event.target.id==="multiviewOverlay")toggleMultiView(false);});
  $("clearTerminal").addEventListener("click",()=>$("terminalOutput").innerHTML="");
  $("terminalToggle").addEventListener("click",()=>$("terminalDock").classList.toggle("collapsed"));
  $("locationSearch").addEventListener("input",event=>searchLocation(event.target.value));
  $("zoomIn").addEventListener("click",()=>{const p=state.globe?.pointOfView();if(p)state.globe.pointOfView({...p,altitude:Math.max(.12,p.altitude*.72)},500);});
  $("zoomOut").addEventListener("click",()=>{const p=state.globe?.pointOfView();if(p)state.globe.pointOfView({...p,altitude:Math.min(4,p.altitude*1.35)},500);});
  $("resetView").addEventListener("click",resetWorld);
  $("fullscreenBtn").addEventListener("click",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();});
  $("soundToggle").addEventListener("click",()=>{state.audio=!state.audio;$("soundToggle").style.color=state.audio?"var(--cyan)":"#a9c0cd";});
  document.addEventListener("keydown",event=>{if(event.key==="/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable){event.preventDefault();$("locationSearch").focus();}if(event.key==="Escape"){$("locationSearch").blur();if(!$("cameraManagerOverlay").classList.contains("hidden"))closeCameraManager();if(!$("multiviewOverlay").classList.contains("hidden"))toggleMultiView(false);}});
  setInterval(updateClock,1000); updateClock(); renderCameras();
  initGlobe().catch(error=>{console.error(error);$("countryList").innerHTML='<div class="loading-row">بارگذاری کره با خطا مواجه شد. فایل‌های محلی برنامه را بررسی کنید.</div>';log("BOOT ERROR: "+error.message,"error");});
})();