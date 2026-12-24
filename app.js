(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"\']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\'":"&#39;"}[char]));
  const state = { countries: [], selectedCountry: null, selectedCity: null, selectedCamera: null, cameras: [], backendConnected: false, backendCountries: [], backendCountryFeatures: [], backendCities: [], backendAreas: [], backendAllCameras: [], backendCanWrite: false, globe: null, polygons: [], audio: false, favorites: [], commandHistory: [], autocompleteIndex: 0, cameraFilter: "all", cameraQuery: "", geoCountryFilter: "", geoCityFilter: "", editingCameraId: null, navigationSequence: 0, hoveredCameraId: null, showDensity: false, countryPage: 0, cameraPage: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem("worldview:favorites") || "[]");
    state.favorites = Array.isArray(saved) ? saved.filter(id => typeof id === "string") : [];
  } catch { state.favorites = []; }
  let cities = [
    { name:"تهران", country:"Iran", lat:35.6892, lng:51.3890, population:"9.1M" },
    { name:"اصفهان", country:"Iran", lat:32.6546, lng:51.6680, population:"2.2M" },
    { name:"شیراز", country:"Iran", lat:29.5918, lng:52.5837, population:"1.6M" },
    { name:"مشهد", country:"Iran", lat:36.2605, lng:59.6168, population:"3.4M" },
    { name:"نیویورک", country:"United States of America", lat:40.7128, lng:-74.0060, population:"8.3M" },
    { name:"اویستر بی", country:"United States of America", lat:40.865654, lng:-73.532068, population:"—" },
    { name:"گلاستر پوینت", country:"United States of America", lat:37.2482, lng:-76.5046, population:"—" },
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
    { name:"بروکسل", country:"Belgium", lat:50.8503, lng:4.3517, population:"—" },
    { name:"Solitaire", country:"Namibia", lat:-23.89365, lng:16.00632, population:"—" },
    { name:"Okaukuejo", country:"Namibia", lat:-19.1763, lng:15.9161, population:"—" },
    { name:"Rio de Janeiro", country:"Brazil", lat:-22.9068, lng:-43.1729, population:"—" }
  ];

  const cityIdentity = {
    "تهران":["IR","Tehran"],"اصفهان":["IR","Isfahan"],"شیراز":["IR","Shiraz"],"مشهد":["IR","Mashhad"],
    "نیویورک":["US","New York"],"اویستر بی":["US","Oyster Bay"],"گلاستر پوینت":["US","Gloucester Point"],"لس‌آنجلس":["US","Los Angeles"],"واشینگتن":["US","Washington"],
    "لندن":["GB","London"],"منچستر":["GB","Manchester"],"پاریس":["FR","Paris"],"مارسی":["FR","Marseille"],
    "برلین":["DE","Berlin"],"مونیخ":["DE","Munich"],"توکیو":["JP","Tokyo"],"اوساکا":["JP","Osaka"],
    "دبی":["AE","Dubai"],"ابوظبی":["AE","Abu Dhabi"],"استانبول":["TR","Istanbul"],"آنکارا":["TR","Ankara"],
    "تورنتو":["CA","Toronto"],"سئول":["KR","Seoul"],"سیدنی":["AU","Sydney"],"پکن":["CN","Beijing"],
    "دهلی نو":["IN","New Delhi"],"بمبئی":["IN","Mumbai"],"مسکو":["RU","Moscow"],"برازیلیا":["BR","Brasilia"],
    "سائوپائولو":["BR","Sao Paulo"],"مکزیکوسیتی":["MX","Mexico City"],"مادرید":["ES","Madrid"],"رم":["IT","Rome"],
    "آمستردام":["NL","Amsterdam"],"استکهلم":["SE","Stockholm"],"اسلو":["NO","Oslo"],"زوریخ":["CH","Zurich"],
    "ریاض":["SA","Riyadh"],"قاهره":["EG","Cairo"],"ژوهانسبورگ":["ZA","Johannesburg"],"لاگوس":["NG","Lagos"],
    "نایروبی":["KE","Nairobi"],"سنگاپور":["SG","Singapore"],"بانکوک":["TH","Bangkok"],"جاکارتا":["ID","Jakarta"],
    "کوالالامپور":["MY","Kuala Lumpur"],"هانوی":["VN","Hanoi"],"مانیل":["PH","Manila"],"کراچی":["PK","Karachi"],
    "داکا":["BD","Dhaka"],"بوئنوس آیرس":["AR","Buenos Aires"],"سانتیاگو":["CL","Santiago"],"بوگوتا":["CO","Bogota"],
    "لیما":["PE","Lima"],"آوکلند":["NZ","Auckland"],"آتن":["GR","Athens"],"ورشو":["PL","Warsaw"],
    "کی‌یف":["UA","Kyiv"],"لیسبون":["PT","Lisbon"],"دوبلین":["IE","Dublin"],"وین":["AT","Vienna"],"بروکسل":["BE","Brussels"],"Solitaire":["NA","Solitaire"],"Okaukuejo":["NA","Okaukuejo"],"Rio de Janeiro":["BR","Rio de Janeiro"]
  };
  const cityById = new Map();
  const cityByCanonicalName = new Map();
  const cityByDisplayName = new Map();
  cities.forEach(city => {
    const identity = cityIdentity[city.name];
    if (!identity) throw new Error("Missing canonical city identity: " + city.name);
    city.displayName = city.name;
    city.countryCode = identity[0];
    city.nameEn = identity[1];
    city.id = identity[0] + "-" + identity[1].normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
    city.countryId = identity[0];
    cityById.set(city.id, city);
    cityByCanonicalName.set(city.nameEn.toLowerCase(), city);
    cityByDisplayName.set(city.displayName, city);
  });
  const publicCameras = [
    { id:"PUBLIC-SMITHSONIAN-PANDA-CAM-1", name:"Giant Panda Cam — Camera 1", city:"Washington", cityId:"US-WASHINGTON", cityName:"Washington", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000011", areaName:"Smithsonian National Zoo / Giant Panda Habitat", areaCategory:"zoo", lat:38.9072, lng:-77.0369, source:"public", provider:"Smithsonian National Zoo / Official HLS", sourceUrl:"https://nationalzoo.si.edu/webcams/panda-cam", streamUrl:"https://nzp-wowza01.si.edu/live_edge_panda25/smil:panda125_01.smil/playlist.m3u8", locationPrecision:"city-level reference", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-SMITHSONIAN-PANDA-CAM-2", name:"Giant Panda Cam — Camera 2", city:"Washington", cityId:"US-WASHINGTON", cityName:"Washington", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000011", areaName:"Smithsonian National Zoo / Giant Panda Habitat", areaCategory:"zoo", lat:38.9072, lng:-77.0369, source:"public", provider:"Smithsonian National Zoo / Official HLS", sourceUrl:"https://nationalzoo.si.edu/webcams/panda-cam", streamUrl:"https://nzp-wowza01.si.edu/live_edge_panda25/smil:panda125_02.smil/playlist.m3u8", locationPrecision:"city-level reference", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-SMITHSONIAN-CHEETAH-CAM-1", name:"Cheetah Cub Cam — Camera 1", city:"Washington", cityId:"US-WASHINGTON", cityName:"Washington", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000012", areaName:"Smithsonian National Zoo / Cheetah Cub Habitat", areaCategory:"zoo", lat:38.9072, lng:-77.0369, source:"public", provider:"Smithsonian National Zoo / Official HLS", sourceUrl:"https://nationalzoo.si.edu/webcams/cheetah-cub-cam", streamUrl:"https://nzp-wowza01.si.edu/live_edge_cheetah_03/cheetah_y14_01_1080_all.smil/playlist.m3u8", locationPrecision:"city-level reference", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-SMITHSONIAN-CHEETAH-CAM-2", name:"Cheetah Cub Cam — Camera 2", city:"Washington", cityId:"US-WASHINGTON", cityName:"Washington", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000012", areaName:"Smithsonian National Zoo / Cheetah Cub Habitat", areaCategory:"zoo", lat:38.9072, lng:-77.0369, source:"public", provider:"Smithsonian National Zoo / Official HLS", sourceUrl:"https://nationalzoo.si.edu/webcams/cheetah-cub-cam", streamUrl:"https://nzp-wowza01.si.edu/live_edge_cheetah_04/cheetah_y14_02_1080_all.smil/playlist.m3u8", locationPrecision:"city-level reference", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-SMITHSONIAN-LION-CAM", name:"Lion Cam", city:"Washington", cityId:"US-WASHINGTON", cityName:"Washington", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000013", areaName:"Smithsonian National Zoo / Great Cats Habitat", areaCategory:"zoo", lat:38.9072, lng:-77.0369, source:"public", provider:"Smithsonian National Zoo / Official HLS", sourceUrl:"https://nationalzoo.si.edu/webcams/lion-cam", streamUrl:"https://nzp-wowza01.si.edu/live_edge_lion/smil:lion01_all.smil/playlist.m3u8", locationPrecision:"city-level reference", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-TIMES-SQUARE-STREET", name:"Times Square Street Cam", city:"New York", cityId:"US-NEW-YORK", cityName:"New York", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000021", areaName:"Times Square / Broadway Pedestrian District", areaCategory:"public-square", lat:40.7580, lng:-73.9855, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/usa/newyork/timessquare/?cam=tsstreet", playerUrl:"https://www.earthcam.com/usa/newyork/timessquare/?cam=tsstreet", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"landmark reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-BROOKLYN-BRIDGE", name:"Brooklyn Bridge Cam", city:"New York", cityId:"US-NEW-YORK", cityName:"New York", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000022", areaName:"Brooklyn Bridge / East River Waterfront", areaCategory:"waterfront", lat:40.7061, lng:-73.9969, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/usa/newyork/brooklynbridge/", playerUrl:"https://www.earthcam.com/usa/newyork/brooklynbridge/", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"landmark reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-WORLD-TRADE-CENTER", name:"World Trade Center Cam", city:"New York", cityId:"US-NEW-YORK", cityName:"New York", countryId:"US", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000023", areaName:"World Trade Center / Financial District", areaCategory:"cityscape", lat:40.7127, lng:-74.0134, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/usa/newyork/skyline/", playerUrl:"https://www.earthcam.com/usa/newyork/skyline/", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"landmark reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-DUBLIN-TEMPLE-BAR", name:"Temple Bar Street Cam", city:"Dublin", cityId:"IE-DUBLIN", cityName:"Dublin", countryId:"IE", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000024", areaName:"Temple Bar / Fleet Street Quarter", areaCategory:"neighborhood", lat:53.3454, lng:-6.2643, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/world/ireland/dublin/", playerUrl:"https://www.earthcam.com/world/ireland/dublin/", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"neighborhood reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-ABBEY-ROAD", name:"Abbey Road Crossing Cam", city:"London", cityId:"GB-LONDON", cityName:"London", countryId:"GB", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000025", areaName:"Abbey Road / St John's Wood", areaCategory:"street", lat:51.5320, lng:-0.1779, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/uk/england/london/abbeyroad/", playerUrl:"https://www.earthcam.com/uk/england/london/abbeyroad/", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"street-district reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" },
    { id:"PUBLIC-EARTHCAM-RIO-COPACABANA", name:"Copacabana South Cam", city:"Rio de Janeiro", cityId:"BR-RIO-DE-JANEIRO", cityName:"Rio de Janeiro", countryId:"BR", areaId:"2c11b8d2-7f64-4c1d-9e2a-000000000026", areaName:"Copacabana Beach / South Shore", areaCategory:"waterfront", lat:-22.9711, lng:-43.1823, source:"public", provider:"EarthCam / Official Website Player", sourceUrl:"https://www.earthcam.com/world/brazil/riodejaneiro/", playerUrl:"https://www.earthcam.com/world/brazil/riodejaneiro/", playbackMode:"provider-page", authorizationStatus:"pending", locationPrecision:"neighborhood reference; not exact camera installation", online:false, connectivityStatus:"unknown", operationalStatus:"active" }
  ];
  const publicHlsPlayers = new WeakMap();
  const disposePublicPlayers = root => {
    root?.querySelectorAll?.("video[data-public-hls]").forEach(video => {
      const player = publicHlsPlayers.get(video);
      try {
        if (player) player.destroy();
      } catch (error) {
        console.warn("Public HLS player teardown failed; removing the stale media element anyway.", error);
      } finally {
        if (player) publicHlsPlayers.delete(video);
        try { video.pause(); } catch {}
        video.removeAttribute("src");
        try { video.load(); } catch {}
      }
    });
  };
  const createPublicStreamFrame = (camera, className = "") => {
    if (camera.playbackMode === "provider-page") {
      if (camera.authorizationStatus !== "licensed-embed") {
        const pending = document.createElement("div");
        pending.className = "public-stream-pending " + className;
        const title = document.createElement("strong");
        title.textContent = "AUTHORIZATION PENDING";
        const detail = document.createElement("span");
        detail.textContent = "Official city camera registered. In-app embedding requires written permission that explicitly covers software framing/embedding.";
        const source = document.createElement("a");
        source.href = camera.sourceUrl;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.textContent = "OPEN OFFICIAL SOURCE";
        pending.append(title, detail, source);
        return pending;
      }
      const frame = document.createElement("iframe");
      frame.className = className;
      frame.title = camera.name + " / " + camera.provider;
      frame.src = camera.playerUrl;
      frame.allow = "autoplay; fullscreen; picture-in-picture";
      frame.allowFullscreen = true;
      frame.loading = "lazy";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      return frame;
    }
    const video = document.createElement("video");
    video.className = className;
    video.dataset.publicHls = "true";
    video.title = camera.name + " / " + camera.provider;
    video.controls = true;
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("crossorigin", "anonymous");
    if (window.Hls && window.Hls.isSupported()) {
      const player = new window.Hls({ enableWorker:true, lowLatencyMode:true, capLevelToPlayerSize:true, maxBufferLength:24 });
      publicHlsPlayers.set(video, player);
      player.attachMedia(video);
      player.on(window.Hls.Events.MEDIA_ATTACHED, () => player.loadSource(camera.streamUrl));
      player.on(window.Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
      player.on(window.Hls.Events.ERROR, (_event, data) => { if (data.fatal) { video.dataset.streamError = data.type || "fatal"; } });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = camera.streamUrl;
      video.play().catch(() => {});
    } else {
      video.dataset.streamError = "hls-unsupported";
    }
    return video;
  };
  const previewScreenTemplate = $("cameraPreview")?.querySelector(".preview-screen")?.innerHTML || "";
  const resolveCity = value => { const key = String(value || "").trim(); const normalized = key.toLowerCase(); const backendMatch = state.backendCities.find(city => city.id.toUpperCase() === key.toUpperCase() || city.nameEn.toLowerCase() === normalized || city.displayName.toLowerCase() === normalized); if (state.backendConnected) return backendMatch; return cityById.get(key.toUpperCase()) || cityByCanonicalName.get(normalized) || cityByDisplayName.get(key); };
  const findCity = value => { const query = String(value || "").trim().toLowerCase(); const source = state.backendConnected ? state.backendCities : cities; return resolveCity(query) || source.find(city => city.displayName.toLowerCase().includes(query) || city.nameEn.toLowerCase().includes(query) || city.id.toLowerCase().includes(query)); };
  state.cameras = [];
  const managedCameraKey = "worldview:user-cameras";
  try {
    const savedCameras = JSON.parse(localStorage.getItem(managedCameraKey) || "[]");
    if (Array.isArray(savedCameras)) {
      savedCameras.filter(camera => camera && typeof camera.id === "string" && typeof camera.name === "string" && (typeof camera.cityId === "string" || typeof camera.city === "string") && Number.isFinite(camera.lat) && Number.isFinite(camera.lng) && camera.lat >= -90 && camera.lat <= 90 && camera.lng >= -180 && camera.lng <= 180)
        .forEach(camera => { const location = resolveCity(camera.cityId || camera.cityName || camera.city); if (location) state.cameras.push({...camera, city:location.displayName, cityId:location.id, cityName:location.nameEn, countryId:location.countryId, online:false, connectivityStatus:"unknown", source:"user"}); });
    }
  } catch { /* Ignore invalid local camera data. */ }

  const flagMap = {Iran:"🇮🇷","United States of America":"🇺🇸","United Kingdom":"🇬🇧",France:"🇫🇷",Germany:"🇩🇪",Japan:"🇯🇵","United Arab Emirates":"🇦🇪",Turkey:"🇹🇷",Canada:"🇨🇦","South Korea":"🇰🇷",Australia:"🇦🇺",China:"🇨🇳",India:"🇮🇳",Russia:"🇷🇺",Brazil:"🇧🇷",Mexico:"🇲🇽",Spain:"🇪🇸",Italy:"🇮🇹",Netherlands:"🇳🇱",Sweden:"🇸🇪",Norway:"🇳🇴",Switzerland:"🇨🇭","Saudi Arabia":"🇸🇦",Egypt:"🇪🇬","South Africa":"🇿🇦",Nigeria:"🇳🇬",Kenya:"🇰🇪",Namibia:"🇳🇦",Singapore:"🇸🇬",Thailand:"🇹🇭",Indonesia:"🇮🇩",Malaysia:"🇲🇾",Vietnam:"🇻🇳",Philippines:"🇵🇭",Pakistan:"🇵🇰",Bangladesh:"🇧🇩",Argentina:"🇦🇷",Chile:"🇨🇱",Colombia:"🇨🇴",Peru:"🇵🇪","New Zealand":"🇳🇿",Greece:"🇬🇷",Poland:"🇵🇱",Ukraine:"🇺🇦",Portugal:"🇵🇹",Ireland:"🇮🇪",Austria:"🇦🇹",Belgium:"🇧🇪"};
  const flagForFeature = (feature) => {
    const code = feature?.properties?.backendCountryId;
    return flagMap[feature?.properties?.name] || (typeof code === "string" && /^[A-Z]{2}$/.test(code)
      ? String.fromCodePoint(...[...code].map(char => 127397 + char.charCodeAt(0))) : "◈");
  };
  const faNames = {Iran:"ایران","United States of America":"ایالات متحده","United Kingdom":"بریتانیا",France:"فرانسه",Germany:"آلمان",Japan:"ژاپن","United Arab Emirates":"امارات",Turkey:"ترکیه",Canada:"کانادا","South Korea":"کره جنوبی",Australia:"استرالیا",China:"چین",India:"هند",Russia:"روسیه",Brazil:"برزیل",Mexico:"مکزیک",Spain:"اسپانیا",Italy:"ایتالیا",Netherlands:"هلند",Sweden:"سوئد",Norway:"نروژ",Switzerland:"سوئیس","Saudi Arabia":"عربستان سعودی",Egypt:"مصر","South Africa":"آفریقای جنوبی",Nigeria:"نیجریه",Kenya:"کنیا",Singapore:"سنگاپور",Thailand:"تایلند",Indonesia:"اندونزی",Malaysia:"مالزی",Vietnam:"ویتنام",Philippines:"فیلیپین",Pakistan:"پاکستان",Bangladesh:"بنگلادش",Argentina:"آرژانتین",Chile:"شیلی",Colombia:"کلمبیا",Peru:"پرو","New Zealand":"نیوزیلند",Greece:"یونان",Poland:"لهستان",Ukraine:"اوکراین",Portugal:"پرتغال",Ireland:"ایرلند",Austria:"اتریش",Belgium:"بلژیک"};
  const availableCountryFeatures = () => state.countries;
  const displayCountry = (name) => state.backendCountryFeatures.find(feature => feature.properties.name === name)?.properties.backendDisplayNames?.en || name || "Unknown";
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
    const now = new Date().toISOString().slice(11,19);
    $("utcClock").textContent = "UTC " + now;
    const feedClock = $("previewFeedClock"); if (feedClock) feedClock.textContent = "UTC " + now;
  };
  const updateBreadcrumb = () => {
    $("breadcrumb").innerHTML = '<button data-level="world">جهان</button>' +
      (state.selectedCountry ? '<span>›</span><button data-level="country">'+escapeHtml(displayCountry(state.selectedCountry.properties.name))+'</button>' : '<span>›</span><span>نمای کلی</span>') +
      (state.selectedCity ? '<span>›</span><button data-level="city">'+escapeHtml(state.selectedCity.name)+'</button>' : "");
    $("breadcrumb").querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {
      if (btn.dataset.level === "world") resetWorld();
      else if (btn.dataset.level === "country" && state.selectedCountry) selectCountry(state.selectedCountry);
      else if (btn.dataset.level === "city" && state.selectedCity) selectCity(state.selectedCity);
    }));
  };
  const updateSelection = (name, meta, lat, lng) => {
    $("selectedName").textContent = name;
    $("selectedMeta").textContent = meta;
    const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lng);
    $("selectedCoords").textContent = hasCoordinates ? "LAT " + lat.toFixed(4) + " / LNG " + lng.toFixed(4) : "COORDINATES NOT PROVIDED";
    $("cameraPosition").textContent = hasCoordinates ? lat.toFixed(2) + "° / " + lng.toFixed(2) + "°" : "—";
  };
  const renderCountries = (query="") => {
    const list = $("countryList");
    list.innerHTML = "";
    const countrySource = availableCountryFeatures();
    const filtered = countrySource.filter(f => (f.properties.name || "").toLowerCase().includes(query.toLowerCase()) || displayCountry(f.properties.name).toLowerCase().includes(query.toLowerCase())).sort((a,b) => displayCountry(a.properties.name).localeCompare(displayCountry(b.properties.name), "en"));
    $("countryCount").textContent = String(filtered.length).padStart(2,"0");
    state.countryPage = 0;
    filtered.forEach(feature => {
      const name = feature.properties.name;
      const row = document.createElement("button");
      row.type = "button";
      row.className = "country-row" + (state.selectedCountry?.properties.name === name ? " active" : "");
      const flag = document.createElement("span"); flag.className = "country-flag"; flag.textContent = flagForFeature(feature);
      const label = document.createElement("span"); label.textContent = displayCountry(name);
      const count = document.createElement("span"); count.className = "row-count"; count.textContent = "↗";
      row.append(flag, label, count);
      row.addEventListener("click", () => selectCountry(feature));
      list.appendChild(row);
    });
    if (!filtered.length) list.innerHTML = '<div class="loading-row">' + (state.backendConnected ? 'کشوری در موجودی سازمانی ثبت نشده است.' : 'موردی پیدا نشد.') + '</div>';
  };
  const renderCities = (query="") => {
    const list = $("countryList");
    const name = state.selectedCountry?.properties.name;
    const q = query.trim().toLowerCase();
    const citySource = state.backendConnected ? state.backendCities : cities;
    const filtered = citySource.filter(c => c.country === name && (!q || c.name.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)));
    list.innerHTML = "";
    const switchCountry = document.createElement("button");
    switchCountry.type = "button"; switchCountry.className = "country-row country-switch";
    const switchIcon = document.createElement("span"); switchIcon.className = "country-flag"; switchIcon.textContent = "←";
    const switchLabel = document.createElement("span"); switchLabel.textContent = "تغییر کشور / فهرست کشورها";
    switchCountry.append(switchIcon, switchLabel); switchCountry.addEventListener("click", () => resetWorld()); list.appendChild(switchCountry);
    $("countryCount").textContent = String(filtered.length).padStart(2,"0");
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "loading-row";
      empty.textContent = state.backendConnected
        ? "در این کشور شهری در موجودی Backend ثبت نشده است."
        : "برای این کشور شهری در فهرست نمونه ثبت نشده است.";
      list.appendChild(empty);
      return;
    }
    filtered.forEach(city => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "country-row" + (state.selectedCity?.name === city.name ? " active" : "");
      const marker = document.createElement("span"); marker.className = "country-flag"; marker.textContent = "⌖";
      const label = document.createElement("span"); label.textContent = city.name;
      const count = document.createElement("span"); count.className = "row-count"; count.textContent = state.backendConnected ? String(city.activeCount).padStart(2,"0") + " ACTIVE" : city.population === "—" ? "CITY" : city.population;
      row.append(marker, label, count);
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
  const cameraCity = (camera) => resolveCity(camera.cityId || camera.cityName || camera.city);
  const cameraCountry = (camera) => { const city = cameraCity(camera); if (city?.country) return city.country; const backendCountry = state.backendCountries.find(country => country.id === camera.countryId); return backendCountry ? (backendCountryAliases[backendCountry.id] || backendCountry.name_en || "") : ""; };
  // The backend exposes both the currently scoped inventory and all_cameras. Use the complete inventory for global map and multi-view rendering.
  const getOrganizationCameraRecords = () => {
    const records = new Map();
    [...state.backendAllCameras, ...state.cameras].forEach(camera => { if (camera?.id) records.set(camera.id, camera); });
    return [...records.values()];
  };
  const getAllCameraRecords = () => [...getOrganizationCameraRecords(), ...publicCameras];
  const cameraMatchesScope = (camera) => {
    if (state.selectedCity) {
      const city = cameraCity(camera);
      return city?.id === state.selectedCity.id || city?.name === state.selectedCity.name || city?.nameEn === state.selectedCity.nameEn || camera.city === state.selectedCity.name || camera.cityName === state.selectedCity.nameEn || camera.cityName === state.selectedCity.name;
    }
    if (state.selectedCountry) {
      const countryName = state.selectedCountry.properties.name;
      const backendCountryId = state.selectedCountry.properties.backendCountryId;
      return cameraCountry(camera) === countryName || Boolean(backendCountryId && camera.countryId === backendCountryId) || cameraCity(camera)?.country === countryName;
    }
    return false;
  };
  const syncHeaderCameraViewButton = () => {
    const button = $("headerCameraViewBtn");
    if (button) {
      button.disabled = !(state.selectedCountry || state.selectedCity || state.selectedCamera);
      button.setAttribute("aria-disabled", String(button.disabled));
      button.title = state.selectedCity ? "نمایش دوربین‌های شهر در نمای چندگانه" : state.selectedCountry ? "نمایش دوربین‌های کشور در نمای چندگانه" : "ابتدا یک کشور، شهر یا دوربین انتخاب کنید";
    }
  };
  const renderCameras = () => {
    const activeCity = state.selectedCity?.name;
    const citySource = state.backendConnected ? state.backendCities : cities;
    const organizationCameras = getOrganizationCameraRecords();
    const mapScoped = state.selectedCity || state.selectedCountry ? organizationCameras.filter(cameraMatchesScope) : organizationCameras;
    const publicScoped = state.selectedCity ? publicCameras.filter(c => c.cityId === state.selectedCity.id || c.city === activeCity) : state.selectedCountry ? publicCameras.filter(c => c.countryId === (state.selectedCountry.properties.backendCountryId || state.selectedCountry.properties.iso_a2) || cameraCountry(c) === state.selectedCountry.properties.name) : publicCameras;

    const relevant = [...mapScoped, ...publicScoped].filter(camera => {
      const countryMatch = !state.geoCountryFilter || cameraCountry(camera) === state.geoCountryFilter || camera.countryId === state.selectedCountry?.properties.backendCountryId || camera.countryId === state.selectedCountry?.properties.iso_a2;
      const cityMatch = !state.selectedCity || camera.cityId === state.selectedCity.id || camera.city === state.geoCityFilter;
      return countryMatch && cityMatch;
    });
    const publicRelevant = publicScoped.filter(camera => {
      const countryMatch = !state.geoCountryFilter || cameraCountry(camera) === state.geoCountryFilter || camera.countryId === state.selectedCountry?.properties.backendCountryId || camera.countryId === state.selectedCountry?.properties.iso_a2;
      const cityMatch = !state.geoCityFilter || camera.city === state.geoCityFilter;
      return countryMatch && cityMatch;
    });
    $("cameraTotal").textContent = String(organizationCameras.length + publicCameras.length).padStart(2,"0");
    $("cameraOnline").textContent = String(state.cameras.filter(c=>c.online).length).padStart(2,"0");
    $("cameraCount").textContent = String(relevant.length).padStart(2,"0");
    const coveredCities = new Set(relevant.map(camera => camera.city).filter(Boolean));
    const coveredCountries = new Set(relevant.map(camera => cameraCountry(camera)).filter(Boolean));
    $("cameraScopeSummary").textContent = relevant.length
      ? relevant.length + " موقعیت ثبت‌شده · " + coveredCities.size + " شهر · " + coveredCountries.size + " کشور"
      : "در این محدوده موقعیتی ثبت نشده است";
    $("densitySummary").textContent = state.showDensity
      ? (relevant.length - publicRelevant.length) + " نقطه ثبت‌شده + " + publicRelevant.length + " فید عمومی در تراکم جغرافیایی"
      : (relevant.length - publicRelevant.length) + " نقطه ثبت‌شده + " + publicRelevant.length + " فید عمومی · نمایش منفرد";
    const filtered = relevant.filter(camera => {
      const matchesFilter = state.cameraFilter === "online" ? camera.online : state.cameraFilter === "favorites" ? isFavorite(camera) : true;
      const q = state.cameraQuery.trim().toLocaleLowerCase();
      const matchesQuery = !q || [camera.name,camera.id,camera.city,camera.cityName,camera.cityId,camera.countryId,camera.areaName,camera.areaCategory,camera.provider].filter(Boolean).some(value => value.toLocaleLowerCase().includes(q));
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
    const pageSize = Math.max(2, Math.min(10, Math.floor((list.clientHeight || 420) / 58) - 1));
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    state.cameraPage = Math.min(Math.max(0, state.cameraPage), pageCount - 1);
    const visibleCameras = filtered.slice(state.cameraPage * pageSize, (state.cameraPage + 1) * pageSize);
    visibleCameras.forEach(camera => {
      const row = document.createElement("button");
      const wrap = document.createElement("div");
      wrap.className = "camera-row-wrap";
      row.dataset.cameraId = camera.id;
      row.className = "camera-row" + (state.selectedCamera?.id === camera.id ? " active" : "");
      row.setAttribute("aria-pressed",String(state.selectedCamera?.id === camera.id));
      row.setAttribute("aria-label",camera.name+" · "+camera.city+" · "+(camera.source === "public" ? "فید عمومی رسمی" : camera.source === "backend" ? "موجودی Backend" : camera.source === "user" ? "نقطه محلی" : "داده نمونه"));
      const thumb = document.createElement("span");
      thumb.className = "camera-thumb";
      thumb.textContent = camera.source === "public" ? "◉" : "⌖";
      const copy = document.createElement("span");
      copy.className = "camera-copy";
      const name = document.createElement("strong");
      name.textContent = camera.name;
      const meta = document.createElement("small");
      meta.textContent = (camera.source === "public" ? "PUBLIC FEED / " + camera.provider + " / " : camera.id + " / ") + (camera.areaCategory ? camera.areaCategory.toUpperCase() + " / " : "") + (camera.areaName ? camera.areaName + " / " : "") + camera.city;
      copy.append(name, meta);
      const status = document.createElement("i");
      status.className = "camera-state" + (camera.source === "public" ? " public" : camera.online ? "" : " offline");
      if (camera.source === "public") status.title = camera.authorizationStatus === "pending" ? "Public city camera candidate; in-app playback awaits written embed permission" : "Public provider feed; provider status is not monitored";
      row.append(thumb, copy, status);
      row.addEventListener("click", () => { row.blur(); selectCamera(camera); });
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
      empty.className = "loading-row camera-empty-state";
      const message = document.createElement("p");
      const backendScopeEmpty = state.backendConnected && relevant.length === 0;
      message.textContent = backendScopeEmpty
        ? activeCity ? "No registered camera records in " + activeCity + "." : state.selectedCountry
          ? "No registered camera records in " + state.selectedCountry.properties.name + "."
          : "No camera records are registered in this organization yet."
        : relevant.length ? "No cameras match the current search or filters." : "Backend is not connected. Organization camera inventory is unavailable.";
      empty.appendChild(message);
      if (backendScopeEmpty && state.backendCanWrite) {
        const add = document.createElement("button");
        add.type = "button";
        add.className = "camera-empty-action";
        add.textContent = "ADD CAMERA RECORD";
        add.addEventListener("click", () => document.getElementById("backendManageButton")?.click());
        empty.appendChild(add);
      }
      list.appendChild(empty);
    } else if (pageCount > 1) {
      const pager = document.createElement("div"); pager.className = "camera-pagination";
      const previous = document.createElement("button"); previous.type = "button"; previous.textContent = "‹"; previous.disabled = state.cameraPage === 0; previous.setAttribute("aria-label", "Previous cameras page");
      const status = document.createElement("span"); status.textContent = "PAGE " + (state.cameraPage + 1) + " / " + pageCount;
      const next = document.createElement("button"); next.type = "button"; next.textContent = "›"; next.disabled = state.cameraPage >= pageCount - 1; next.setAttribute("aria-label", "Next cameras page");
      previous.addEventListener("click", () => { state.cameraPage--; renderCameras(); });
      next.addEventListener("click", () => { state.cameraPage++; renderCameras(); });
      pager.append(previous, status, next); list.appendChild(pager);
    }
    if (state.globe) {
      const mappableCameras = relevant.filter(camera => Number.isFinite(camera.lat) && Number.isFinite(camera.lng));
      const globeStage = $("globeViz");
      globeStage.dataset.cameraPointCount = String(mappableCameras.length);
      globeStage.dataset.cameraPointIds = mappableCameras.map(camera => camera.id).join(",");
      state.globe
        .pointsData(state.showDensity ? [] : mappableCameras)
        .hexBinPointsData(state.showDensity ? mappableCameras : [])
        .hexBinPointWeight(()=>1)
        .hexBinResolution(5)
        .hexMargin(.18)
        .hexAltitude(d=>Math.min(.008+d.sumWeight*.004,.04))
        .hexTopColor(d=>d.sumWeight>=3?"rgba(255,83,107,.9)":d.sumWeight===2?"rgba(255,178,89,.84)":"rgba(54,217,232,.72)")
        .hexSideColor(d=>d.sumWeight>=3?"rgba(170,49,72,.82)":d.sumWeight===2?"rgba(156,93,48,.78)":"rgba(23,116,133,.8)")
        .hexLabel(d=>'<div class="globe-marker-tooltip"><strong>'+d.sumWeight+' موقعیت</strong><span>'+d.points.map(point=>escapeHtml(point.name)).join(" · ")+'</span><small>ORGANIZATION + PUBLIC PARTNER LOCATIONS</small></div>')
        .hexTransitionDuration(650)
        .hexBinMerge(false)
        .pointColor(d => state.selectedCamera?.id === d.id ? "#fff2a6" : d.source === "public" ? "#8be0a4" : d.online ? "#ff536b" : "#48c7d8")
        .pointAltitude(d => state.selectedCamera?.id === d.id ? .05 : d.source === "public" ? .042 : d.online ? .035 : .03)
        .pointRadius(d => state.selectedCamera?.id === d.id ? 1.6 : d.source === "public" ? 1.15 : d.online ? .95 : .85)
        .pointResolution(12)
        .pointLabel(d => '<div class="globe-marker-tooltip"><strong>'+escapeHtml(d.name)+'</strong><span>'+escapeHtml(d.id)+' · '+escapeHtml(d.city)+'</span><small>'+(d.source === "public" ? (d.authorizationStatus === "pending" ? 'PUBLIC CITY CAMERA / AUTHORIZATION PENDING' : 'PUBLIC PARTNER STREAM / PROVIDER PLAYER') : state.backendConnected ? escapeHtml(d.operationalStatus)+' / '+escapeHtml(d.connectivityStatus) : d.online?'CONNECTIVITY NOT VERIFIED':'REGISTERED METADATA / NO STREAM')+'</small></div>')
        .ringsData(state.selectedCamera && [...relevant, ...publicRelevant].some(camera => camera.id === state.selectedCamera.id && Number.isFinite(camera.lat) && Number.isFinite(camera.lng)) ? [state.selectedCamera] : [])
        .ringLat(d => d.lat).ringLng(d => d.lng)
        .ringColor(() => t => 'rgba(80,220,235,'+(1-t)+')')
        .ringMaxRadius(2.4).ringPropagationSpeed(1.8).ringRepeatPeriod(1050);
    }
  };
  const selectCountry = (feature) => {
    state.selectedCountry = feature; state.selectedCity = null;
    $("locationBackButton").hidden = false; $("locationBackButton").textContent = "تغییر کشور";
    state.geoCountryFilter = feature.properties.name; state.geoCityFilter = "";
    clearCameraSelection({render:false});
    state.cameraPage = 0;
    const center = countryCentroid(feature);
    notify("در حال حرکت به " + displayCountry(feature.properties.name));
    flyTo({lat:center.lat,lng:center.lng,altitude:1.45},1900,"country");
    state.globe?.polygonsTransitionDuration(850);
    updateSelection(displayCountry(feature.properties.name),"کشور انتخاب شد · برای ادامه یک شهر را انتخاب کنید.",center.lat,center.lng);
    $("stageLabel").textContent = "COUNTRY / " + String(feature.properties.name).toUpperCase();
    updateBreadcrumb(); renderCities(); renderCameras();
    log("NAVIGATE COUNTRY: "+feature.properties.name,"success");
  };
  const selectCity = (city) => {
    state.selectedCity = city;
    $("locationBackButton").hidden = false; $("locationBackButton").textContent = "تغییر کشور";
    state.geoCountryFilter = city.country; state.geoCityFilter = city.name;
    clearCameraSelection({render:false});
    state.cameraPage = 0;
    notify("در حال نزدیک‌شدن به " + city.name);
    if (Number.isFinite(city.lat) && Number.isFinite(city.lng)) flyTo({lat:city.lat,lng:city.lng,altitude:.42},2050,"city");
    updateSelection(city.name,displayCountry(city.country)+(city.population === "—" ? " · موقعیت شهری" : " · جمعیت "+city.population),city.lat,city.lng);
    $("stageLabel").textContent = "CITY / " + city.name.toUpperCase();
    updateBreadcrumb(); renderCities(); renderCameras();
    log("NAVIGATE CITY: "+city.name+" ["+city.lat+", "+city.lng+"]","success");
  };
  const closeCameraPreview = () => {
    $("cameraPreview").classList.remove("camera-preview-selected");
    closeCameraView();
  };
  const clearCameraSelection = (options = {}) => {
    state.selectedCamera = null;
    $("cameraPreview").classList.remove("camera-preview-selected");
    $("cameraPreview").removeAttribute("data-selected-camera");
    document.querySelectorAll(".camera-row.active, .camera-row[aria-pressed=\"true\"]").forEach(row => { row.classList.remove("active"); row.setAttribute("aria-pressed", "false"); row.blur(); });
    syncHeaderCameraViewButton(); closeCameraView();
    $("previewName").textContent = "انتخاب دوربین";
    $("previewLocation").textContent = "برای مشاهده جزئیات، یک دوربین را انتخاب کنید.";
    $("previewCode").textContent = "NO SIGNAL SELECTED";
    $("previewStatus").textContent = "NO LIVE FEED";
    $("previewTelemetry").textContent = "LAT -- / LNG --";
    const previewScreen = $("cameraPreview")?.querySelector(".preview-screen");
    if (previewScreen && previewScreenTemplate) previewScreen.innerHTML = previewScreenTemplate;
    const channel = document.querySelector(".feed-channel"); if (channel) channel.textContent = "CH- -- / SECURE VIEW";
    $("inspectorId").textContent = "—";
    $("inspectorCountry").textContent = "—";
    $("inspectorCity").textContent = "—";
    $("inspectorCoordinates").textContent = "—";
    $("inspectorSource").textContent = "—";
    $("inspectorState").textContent = "بدون انتخاب";
    $("stageLabel").textContent = state.selectedCity ? "CITY / "+state.selectedCity.name.toUpperCase() : state.selectedCountry ? "COUNTRY / "+String(state.selectedCountry.properties.name).toUpperCase() : "EARTH / GLOBAL VIEW";
    if (options.render !== false) renderCameras();
  };
  const selectCamera = (camera) => {
    state.selectedCamera = camera;
    notify("در حال تمرکز روی نقطه دوربین");
    if (Number.isFinite(camera.lat) && Number.isFinite(camera.lng)) flyTo({lat:camera.lat,lng:camera.lng,altitude:.58},1450,"camera");
    const city = resolveCity(camera.cityId || camera.cityName || camera.city);
    updateSelection(camera.name,camera.id+" · "+camera.city,camera.lat,camera.lng);
    $("previewName").textContent = camera.name;
    const isPublicStream = camera.source === "public";
    const isAuthorizationPending = isPublicStream && camera.authorizationStatus === "pending";
    $("previewLocation").textContent = camera.id+" / "+(camera.areaName ? camera.areaName+" / " : "")+camera.city+" / "+(isPublicStream ? "PUBLIC PARTNER STREAM" : camera.source === "backend" ? camera.operationalStatus.toUpperCase() : "REGISTERED POINT");
    $("previewCode").textContent = isAuthorizationPending ? "PUBLIC CITY CAMERA // AUTHORIZATION PENDING" : isPublicStream ? "PUBLIC PARTNER // OFFICIAL PLAYER" : camera.source === "backend" ? "INVENTORY RECORD // NO LIVE FEED" : "POINT REGISTERED // NO LIVE FEED";
    $("previewStatus").textContent = isAuthorizationPending ? "PLAYER DISABLED / WRITTEN PERMISSION REQUIRED" : isPublicStream ? "PROVIDER PLAYER / STATUS NOT MONITORED" : "SIMULATED / NO LIVE";
    $("previewTelemetry").textContent = Number.isFinite(camera.lat) && Number.isFinite(camera.lng) ? "LAT " + camera.lat.toFixed(4) + " / LNG " + camera.lng.toFixed(4) : "COORDINATES NOT PROVIDED";
    const previewScreen = $("cameraPreview").querySelector(".preview-screen");
    if (isPublicStream) {
      disposePublicPlayers(previewScreen);
      previewScreen.querySelector(".preview-public-stream-frame")?.remove();
      previewScreen.querySelector(".feed-scene")?.remove();
      previewScreen.appendChild(createPublicStreamFrame(camera, "preview-public-stream-frame"));
    } else if (!previewScreen.querySelector(".feed-scene")) {
      disposePublicPlayers(previewScreen);
      previewScreen.querySelector(".preview-public-stream-frame")?.remove();
      previewScreen.innerHTML = previewScreenTemplate;
    }
    const channel = document.querySelector(".feed-channel"); if (channel) channel.textContent = camera.id + " / " + (isPublicStream ? "PUBLIC PARTNER" : camera.source === "backend" ? "INVENTORY" : camera.source === "user" ? "LOCAL POINT" : "REGISTERED POINT");
    $("inspectorId").textContent = camera.id;
    $("inspectorCountry").textContent = city ? displayCountry(city.country) : "ثبت نشده";
    $("inspectorCity").textContent = camera.city || "ثبت نشده";
    $("inspectorCoordinates").textContent = Number.isFinite(camera.lat) && Number.isFinite(camera.lng) ? camera.lat.toFixed(5)+" / "+camera.lng.toFixed(5) : "NOT PROVIDED";
    $("inspectorSource").textContent = isPublicStream ? camera.provider : camera.source === "backend" ? "BACKEND / ORGANIZATION INVENTORY" : camera.source === "user" ? "نقطه محلی کاربر" : "داده ثبت‌شده";
    $("inspectorState").textContent = isAuthorizationPending ? "PUBLIC CITY CAMERA / AUTHORIZATION PENDING" : isPublicStream ? "PUBLIC PLAYER / PROVIDER STATUS NOT MONITORED" : camera.source === "backend" ? camera.operationalStatus.toUpperCase()+" / "+camera.connectivityStatus.toUpperCase()+" · NO LIVE STREAM" : camera.source === "user" ? "ثبت‌شده؛ بدون استریم" : "ثبت‌شده؛ بدون استریم";
    const preview = $("cameraPreview");
    preview.classList.remove("camera-preview-selected");
    document.querySelectorAll(".camera-row.active").forEach(row => row.classList.remove("active"));
    preview.dataset.selectedCamera = camera.id;
    void preview.offsetWidth;
    requestAnimationFrame(() => {
      if (state.selectedCamera?.id === camera.id) preview.classList.add("camera-preview-selected");
    });
    $("cameraPreview").dataset.selectedCamera = camera.id; syncHeaderCameraViewButton(); ensureCameraView();
    $("stageLabel").textContent = "CAMERA / "+camera.id;
    renderCameras();
    if (!$("cameraViewOverlay").classList.contains("hidden")) {
      renderCameraView();
      requestAnimationFrame(() => { if (state.selectedCamera?.id === camera.id && !$("cameraViewOverlay").classList.contains("hidden")) renderCameraView(); });
    }
    log("CAMERA FOCUS: "+camera.id+" / "+camera.name, "success");
  };
  const resetWorld = () => {
    state.selectedCountry = null; state.selectedCity = null;
    $("locationBackButton").hidden = true;
    state.geoCountryFilter = ""; state.geoCityFilter = "";
    state.cameraFilter = "all"; state.cameraQuery = ""; state.cameraPage = 0;
    $("locationSearch").value = ""; $("cameraSearch").value = "";
    clearCameraSelection({render:false});
    state.navigationSequence += 1;
    window.clearTimeout(flyTo.timer); window.clearTimeout(flyTo.arrivalTimer);
    const stage = $("globeViz"); stage.classList.remove("navigation-flight", "navigation-arrival");
    stage.dataset.navigationLevel = "world";
    if (state.globe) state.globe.pointOfView({lat:18,lng:12,altitude:2.35},950);
    updateSelection("نمای جهانی","برای شروع، یک کشور را روی کره انتخاب کنید.",null,null);
    $("stageLabel").textContent = "EARTH / GLOBAL VIEW";
    updateBreadcrumb(); renderCountries($("locationSearch").value); renderCameras(); syncHeaderCameraViewButton();
    log("VIEW RESET: GLOBAL","success");
  };
  const searchLocation = (value) => {
    const q = value.trim().toLowerCase();
    if (!q) { state.selectedCountry ? renderCities() : renderCountries(); return; }
    const city = findCity(q);
    if (city) {
      const countrySource = availableCountryFeatures();
      const country = countrySource.find(f=>f.properties.name===city.country);
      if (country && state.selectedCountry?.properties.name!==city.country) selectCountry(country);
      selectCity(city); return;
    }
    const countrySource = availableCountryFeatures();
    const country = countrySource.find(f => (f.properties.name||"").toLowerCase().includes(q) || displayCountry(f.properties.name).includes(value.trim()));
    if (country) { selectCountry(country); return; }
    state.selectedCountry ? renderCities(value.trim()) : renderCountries(value.trim());
  };
  const backendCountryAliases = {
    US: "United States of America", GB: "United Kingdom", IR: "Iran", KR: "South Korea",
    AE: "United Arab Emirates", RU: "Russia", CZ: "Czechia", KR: "South Korea"
  };
  const applyBackendInventory = (payload) => {
    const features = [];
    for (const country of payload.countries) {
      const mapName = backendCountryAliases[country.id] || country.name_en;
      const numericCode = String(country.numeric_code || "").padStart(3, "0");
      const feature = state.countries.find(item => String(item.id ?? "").padStart(3, "0") === numericCode) ||
        state.countries.find(item => item.properties.name.toLowerCase() === mapName.toLowerCase());
      if (!feature) {
        log("COUNTRY NOT MAPPED TO GLOBE: " + country.id + " / " + country.name_en, "error");
        continue;
      }
      features.push({
        ...feature,
        properties: {
          ...feature.properties,
          backendCountryId: country.id,
          backendDisplayNames: country.display_names || {},
          backendNameEn: country.name_en
        }
      });
    }
    const countryFeatureById = new Map(features.map(feature => [feature.properties.backendCountryId, feature]));
    const backendCities = payload.cities.map(city => {
      const countryFeature = countryFeatureById.get(city.country_id);
      const displayName = city.display_names?.fa || city.name_en;
      return {
        id: city.id,
        countryId: city.country_id,
        countryCode: city.country_id,
        country: countryFeature?.properties.name || backendCountryAliases[city.country_id] || city.country_name_en,
        name: displayName,
        displayName,
        nameEn: city.name_en,
        lat: city.latitude === null || city.latitude === undefined ? null : Number(city.latitude),
        lng: city.longitude === null || city.longitude === undefined ? null : Number(city.longitude),
        population: "—",
        cameraCount: Number(city.camera_count || 0),
        activeCount: Number(city.active_count || 0),
        inactiveCount: Number(city.inactive_count || 0),
        maintenanceCount: Number(city.maintenance_count || 0),
        onlineCount: Number(city.online_count || 0),
        offlineCount: Number(city.offline_count || 0),
        unknownCount: Number(city.unknown_count || 0)
      };
    });
    const cityById = new Map(backendCities.map(city => [city.id, city]));
    const areaById = new Map(payload.areas.map(area => [area.id, area]));
    const mapBackendCamera = camera => {
      const city = cityById.get(camera.city_id);
      const area = camera.area_id ? areaById.get(camera.area_id) : null;
      return {
        id: camera.id,
        name: camera.display_names?.fa || camera.name_en,
        nameEn: camera.name_en,
        city: city?.name || camera.city_name_en,
        cityId: camera.city_id,
        cityName: camera.city_name_en,
        countryId: camera.country_id,
        lat: camera.latitude === null || camera.latitude === undefined ? null : Number(camera.latitude),
        lng: camera.longitude === null || camera.longitude === undefined ? null : Number(camera.longitude),
        online: camera.connectivity_status === "online",
        operationalStatus: camera.operational_status,
        connectivityStatus: camera.connectivity_status,
        areaId: camera.area_id,
        areaName: area?.display_names?.fa || area?.name_en || "",
        areaCategory: area?.category || "",
        source: "backend"
      };
    };
    const backendCameras = payload.cameras.map(mapBackendCamera);
    const backendAllCameras = (payload.all_cameras || payload.cameras).map(mapBackendCamera);

    state.backendCountries = payload.countries;
    state.backendCountryFeatures = features;
    state.backendCities = backendCities;
    state.backendAreas = payload.areas;
    state.backendAllCameras = backendAllCameras;
    state.backendCanWrite = payload.permissions?.includes("inventory:write") === true;
    // Inventory synchronization must not reset a navigation action made while the request was in flight.
    const selectedCountryName = state.selectedCountry?.properties?.name || null;
    const selectedCityId = state.selectedCity?.id || null;
    const selectedCityName = state.selectedCity?.name || null;
    const selectedCameraId = state.selectedCamera?.id || null;
    state.backendConnected = true;
    state.cameras = backendCameras;
    state.selectedCountry = selectedCountryName
      ? features.find(feature => feature.properties.name === selectedCountryName) || null
      : null;
    state.selectedCity = selectedCityId
      ? backendCities.find(city => city.id === selectedCityId) || backendCities.find(city => city.name === selectedCityName && city.country === selectedCountryName) || null
      : null;
    state.geoCountryFilter = state.selectedCountry?.properties.name || "";
    state.geoCityFilter = state.selectedCity?.name || "";
    state.cameraPage = 0;
    const refreshedCamera = selectedCameraId
      ? [...backendCameras, ...publicCameras].find(camera => camera.id === selectedCameraId) || null
      : null;
    if (refreshedCamera) state.selectedCamera = refreshedCamera;
    else if (selectedCameraId) clearCameraSelection({render:false});
    if (state.selectedCity) {
      updateSelection(state.selectedCity.name, displayCountry(state.selectedCity.country) + " / \u0627\u0637\u0644\u0627\u0639\u0627\u062a \u0634\u0647\u0631", state.selectedCity.lat, state.selectedCity.lng);
      $("stageLabel").textContent = "CITY / " + state.selectedCity.name.toUpperCase();
    } else if (state.selectedCountry) {
      const center = countryCentroid(state.selectedCountry);
      updateSelection(displayCountry(selectedCountryName), "\u0645\u0631\u06a9\u0632 \u06a9\u0634\u0648\u0631 / \u0646\u0645\u0627\u06cc \u0634\u0647\u0631\u0647\u0627 \u0648 \u062f\u0648\u0631\u0628\u06cc\u0646\u200c\u0647\u0627", center.lat, center.lng);
      $("stageLabel").textContent = "COUNTRY / " + String(selectedCountryName).toUpperCase();
    } else {
      $("locationBackButton").hidden = true;
      updateSelection("\u0646\u0645\u0627\u06cc \u062c\u0647\u0627\u0646\u06cc", "\u0646\u0642\u0634\u0647 \u062c\u0647\u0627\u0646\u06cc \u0648 \u062f\u0648\u0631\u0628\u06cc\u0646\u200c\u0647\u0627\u06cc \u062b\u0628\u062a\u200c\u0634\u062f\u0647", null, null);
      $("stageLabel").textContent = "EARTH / GLOBAL VIEW";
    }
    $("locationBackButton").hidden = !state.selectedCountry;
    updateBreadcrumb();
    if (state.selectedCountry) renderCities($("locationSearch").value);
    else renderCountries($("locationSearch").value);
    renderCameras();
    syncHeaderCameraViewButton();
    log("BACKEND INVENTORY SYNCED: " + payload.countries.length + " COUNTRIES / " +
      payload.cities.length + " CITIES / " + payload.cameras.length + " CAMERAS", "success");
    if (!features.length && payload.countries.length) {
      log("Some backend countries have no matching globe polygon alias. Their records are not shown on the map.", "error");
    }
    if (!payload.countries.length) log("BACKEND CONNECTED: ORGANIZATION INVENTORY IS EMPTY. NO SAMPLE CAMERAS ARE DISPLAYED.", "muted-line");
  };

  const setupBackendIntegration = async () => {
    const bridge = window.worldViewDesktop?.backend;
    if (!bridge) {
      log("DESKTOP BACKEND BRIDGE UNAVAILABLE; ORGANIZATION INVENTORY NOT LOADED.", "error");
      return;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.id = "backendConnectButton";
    button.className = "backend-connect-btn";
    button.textContent = "CONNECT API";
    button.title = "Connect or synchronize the secured backend. Shift-click to disconnect.";
    document.querySelector(".top-actions").prepend(button);

    const setButtonState = (status) => {
      button.dataset.connected = String(Boolean(status.connected));
      button.textContent = status.connected ? "API CONNECTED" : status.configured ? "API OFFLINE" : "CONNECT API";
      const linkStatus = $("backendLinkStatus");
      if (linkStatus) linkStatus.textContent = status.connected ? "CONNECTED" : status.configured ? "OFFLINE" : "NOT CONFIGURED";
    };
    const manageButton = document.createElement("button");
    manageButton.type = "button";
    manageButton.id = "backendManageButton";
    manageButton.className = "backend-connect-btn";
    manageButton.textContent = "INVENTORY ADMIN";
    manageButton.hidden = true;
    manageButton.title = "Manage organization camera metadata.";
    document.querySelector(".top-actions").prepend(manageButton);

    const synchronize = async () => {
      button.disabled = true;
      button.classList.add("busy");
      try {
        const payload = await bridge.sync();
        applyBackendInventory(payload);
        manageButton.hidden = !state.backendCanWrite;
        setButtonState({ configured: true, connected: true });
        notify("Backend inventory synchronized");
      } catch (error) {
        state.backendConnected = false;
        state.backendCountries = [];
        state.backendCountryFeatures = [];
        state.backendCities = [];
        state.backendAreas = [];
        state.backendAllCameras = [];
        state.backendCanWrite = false;
        state.cameras = [];
        // A failed background sync must not discard the user's current geographic navigation.
        state.geoCountryFilter = state.selectedCountry?.properties.name || "";
        state.geoCityFilter = state.selectedCity?.name || "";
        state.cameraPage = 0;
        manageButton.hidden = true;
        if (state.selectedCamera?.source === "backend") clearCameraSelection({render:false});
        if (state.selectedCity) {
          updateSelection(state.selectedCity.name, displayCountry(state.selectedCity.country) + " / \u0627\u0637\u0644\u0627\u0639\u0627\u062a \u0634\u0647\u0631", state.selectedCity.lat, state.selectedCity.lng);
          $("stageLabel").textContent = "CITY / " + state.selectedCity.name.toUpperCase();
        } else if (state.selectedCountry) {
          const center = countryCentroid(state.selectedCountry);
          updateSelection(displayCountry(state.selectedCountry.properties.name), "\u0645\u0631\u06a9\u0632 \u06a9\u0634\u0648\u0631 / \u0646\u0645\u0627\u06cc \u0634\u0647\u0631\u0647\u0627 \u0648 \u062f\u0648\u0631\u0628\u06cc\u0646\u200c\u0647\u0627", center.lat, center.lng);
          $("stageLabel").textContent = "COUNTRY / " + String(state.selectedCountry.properties.name).toUpperCase();
        } else {
          $("locationBackButton").hidden = true;
          updateSelection("\u0646\u0645\u0627\u06cc \u062c\u0647\u0627\u0646\u06cc", "\u0646\u0642\u0634\u0647 \u062c\u0647\u0627\u0646\u06cc \u0648 \u062f\u0648\u0631\u0628\u06cc\u0646\u200c\u0647\u0627\u06cc \u062b\u0628\u062a\u200c\u0634\u062f\u0647", null, null);
          $("stageLabel").textContent = "EARTH / GLOBAL VIEW";
        }
        $("locationBackButton").hidden = !state.selectedCountry;
        updateBreadcrumb();
        if (state.selectedCountry) renderCities($("locationSearch").value);
        else renderCountries($("locationSearch").value);
        renderCameras();
        syncHeaderCameraViewButton();
        setButtonState({ configured: true, connected: false });
        log("BACKEND SYNC FAILED; ORGANIZATION INVENTORY CLEARED TO PREVENT STALE DATA: " + error.message, "error");
        notify("Backend synchronization failed; inventory is unavailable");
        throw error;
      } finally {
        button.disabled = false;
        button.classList.remove("busy");
      }
    };


    const managerOverlay = document.createElement("div");
    managerOverlay.className = "backend-dialog-overlay backend-inventory-overlay";
    managerOverlay.hidden = true;
    managerOverlay.setAttribute("aria-hidden", "true");
    managerOverlay.innerHTML = '<section class="backend-dialog backend-inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="backendInventoryTitle"><h2 id="backendInventoryTitle">ORGANIZATION CAMERA INVENTORY</h2><p>Manage camera metadata only. This panel does not configure credentials or open live video streams.</p><form id="backendInventoryForm"><label for="backendCameraCity">CITY</label><select id="backendCameraCity" required></select><label for="backendCameraArea">AREA / PLACE</label><select id="backendCameraArea"><option value="">No area assigned</option></select><label for="backendCameraName">CAMERA NAME (ENGLISH)</label><input id="backendCameraName" maxlength="160" minlength="2" required><label for="backendCameraSource">SOURCE TYPE</label><select id="backendCameraSource"><option value="managed">Managed</option><option value="partner">Partner</option></select><label for="backendCameraReference">SOURCE REFERENCE</label><input id="backendCameraReference" maxlength="200" required><div class="backend-inventory-coordinates"><div><label for="backendCameraLat">LATITUDE</label><input id="backendCameraLat" type="number" min="-90" max="90" step="any"></div><div><label for="backendCameraLng">LONGITUDE</label><input id="backendCameraLng" type="number" min="-180" max="180" step="any"></div></div><label for="backendCameraOperational">OPERATIONAL STATUS</label><select id="backendCameraOperational"><option value="active">Active</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option></select><label for="backendCameraConnectivity">CONNECTIVITY STATUS</label><select id="backendCameraConnectivity"><option value="unknown">Unknown</option><option value="online">Online</option><option value="offline">Offline</option></select><p id="backendInventoryError" class="backend-dialog-status" role="alert" aria-live="polite"></p><div class="backend-dialog-actions"><button type="button" id="backendInventoryClose">CLOSE</button><button type="button" id="backendInventoryCancel" hidden>CANCEL EDIT</button><button type="submit" id="backendInventorySave">CREATE CAMERA</button></div></form><div class="managed-camera-heading"><h3>REGISTERED CAMERAS</h3><span id="backendInventoryCount" class="count">0</span></div><div id="backendInventoryList" class="managed-camera-list"></div></section>';
    document.body.appendChild(managerOverlay);
    const importToolbar = document.createElement("div");
    importToolbar.className = "inventory-import-toolbar";
    const templateButton = document.createElement("button");
    templateButton.type = "button";
    templateButton.textContent = "DOWNLOAD CSV TEMPLATE";
    const importButton = document.createElement("button");
    importButton.type = "button";
    importButton.textContent = "IMPORT CSV (MAX 100)";
    const importFile = document.createElement("input");
    importFile.type = "file";
    importFile.accept = ".csv,text/csv";
    importFile.hidden = true;
    const importStatus = document.createElement("p");
    importStatus.className = "inventory-import-status";
    importStatus.setAttribute("role", "status");
    importStatus.setAttribute("aria-live", "polite");
    importToolbar.append(templateButton, importButton, importFile, importStatus);
    managerOverlay.querySelector(".backend-inventory-dialog").insertBefore(importToolbar, managerOverlay.querySelector(".managed-camera-heading"));
    templateButton.addEventListener("click", () => {
      const csv = "\uFEFFcity_id,area_id,name_en,source_type,source_reference,latitude,longitude,operational_status,connectivity_status,name_fa\r\n";
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "pacawo-camera-inventory-template.csv";
      link.click();
      URL.revokeObjectURL(url);
    });
    importButton.addEventListener("click", () => {
      if (!state.backendConnected || !state.backendCanWrite) return;
      importFile.click();
    });
    const parseInventoryCsv = (source) => {
      const rows = [];
      let row = [], field = "", quoted = false;
      const input = source.replace(/^\uFEFF/, "");
      for (let index = 0; index < input.length; index += 1) {
        const char = input[index];
        if (quoted) {
          if (char === '"' && input[index + 1] === '"') { field += '"'; index += 1; }
          else if (char === '"') quoted = false;
          else field += char;
        } else if (char === '"' && field.length === 0) quoted = true;
        else if (char === ",") { row.push(field); field = ""; }
        else if (char === "\n" || char === "\r") {
          if (char === "\r" && input[index + 1] === "\n") index += 1;
          row.push(field); field = "";
          if (row.some(value => value.trim() !== "")) rows.push(row);
          row = [];
        } else field += char;
      }
      if (quoted) throw new Error("CSV contains an unclosed quoted field.");
      row.push(field);
      if (row.some(value => value.trim() !== "")) rows.push(row);
      if (rows.length < 2) throw new Error("CSV must contain a header and at least one camera row.");
      const headers = rows.shift().map(value => value.trim().toLowerCase());
      if (new Set(headers).size !== headers.length) throw new Error("CSV contains duplicate column names.");
      const required = ["city_id", "name_en", "source_type", "source_reference"];
      for (const key of required) if (!headers.includes(key)) throw new Error("Missing required CSV column: " + key);
      if (rows.length > 100) throw new Error("A single import is limited to 100 camera records.");
      return rows.map((values, index) => {
        if (values.length !== headers.length) throw new Error("CSV row " + (index + 2) + " has a different number of columns than the header.");
        const record = Object.fromEntries(headers.map((key, column) => [key, (values[column] || "").trim()]));
        const cityId = record.city_id;
        if (!state.backendCities.some(city => city.id === cityId)) throw new Error("Unknown city_id on CSV row " + (index + 2) + ": " + cityId);
        if (record.area_id && !state.backendAreas.some(area => area.id === record.area_id && area.city_id === cityId && area.status === "active")) throw new Error("Area does not belong to the selected city on CSV row " + (index + 2) + ".");
        if (record.source_type !== "managed" && record.source_type !== "partner") throw new Error("source_type must be managed or partner on CSV row " + (index + 2) + ".");
        if (record.name_en.length < 2 || record.name_en.length > 160 || !record.source_reference || record.source_reference.length > 200) throw new Error("Invalid name_en or source_reference on CSV row " + (index + 2) + ".");
        const latitude = record.latitude === "" ? null : Number(record.latitude);
        const longitude = record.longitude === "" ? null : Number(record.longitude);
        if ((latitude === null) !== (longitude === null) || (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180))) throw new Error("Invalid coordinate pair on CSV row " + (index + 2) + ".");
        const operational = record.operational_status || "active";
        const connectivity = record.connectivity_status || "unknown";
        if (!["active", "inactive", "maintenance"].includes(operational) || !["online", "offline", "unknown"].includes(connectivity)) throw new Error("Invalid status on CSV row " + (index + 2) + ".");
        const displayNames = record.name_fa ? { fa: record.name_fa } : {};
        return { city_id: cityId, area_id: record.area_id || null, name_en: record.name_en, source_type: record.source_type, source_reference: record.source_reference, latitude, longitude, operational_status: operational, connectivity_status: connectivity, display_names: displayNames };
      });
    };
    importFile.addEventListener("change", async () => {
      const file = importFile.files?.[0];
      importFile.value = "";
      if (!file) return;
      importButton.disabled = true;
      templateButton.disabled = true;
      importStatus.textContent = "READING CSV...";
      try {
        const items = parseInventoryCsv(await file.text());
        const preview = items.slice(0, 5).map((item, index) => (index + 1) + ". " + item.name_en + " / " + item.city_id).join("\n");
        const remaining = items.length > 5 ? "\n... and " + (items.length - 5) + " more records." : "";
        const approved = window.confirm("CSV IMPORT PREVIEW (" + items.length + " RECORDS)\n\n" + preview + remaining + "\n\nAll rows are validated together. If any row conflicts or is invalid, no rows are committed. No video streams are configured by this import.");
        if (!approved) { importStatus.textContent = "Import cancelled."; return; }
        importStatus.textContent = "IMPORTING " + items.length + " RECORDS...";
        const result = await bridge.importCameras(items);
        await synchronize();
        renderBackendManager();
        resetBackendManagerForm();
        importStatus.textContent = "IMPORTED " + (result.meta?.imported ?? result.data?.length ?? items.length) + " RECORDS. INVENTORY SYNCHRONIZED.";
        notify("Camera inventory imported");
      } catch (failure) {
        importStatus.textContent = failure.message;
      } finally {
        importButton.disabled = false;
        templateButton.disabled = false;
      }
    });
    const managerForm = managerOverlay.querySelector("#backendInventoryForm");
    const managerCity = managerOverlay.querySelector("#backendCameraCity");
    const managerArea = managerOverlay.querySelector("#backendCameraArea");
    let editingCameraId = null;
    const fillBackendAreas = (cityId, selected = "") => {
      managerArea.replaceChildren(new Option("No area assigned", ""));
      state.backendAreas.filter(area => area.city_id === cityId && area.status === "active")
        .forEach(area => managerArea.add(new Option(area.display_names?.en || area.display_names?.fa || area.name_en, area.id)));
      managerArea.value = selected;
    };
    const resetBackendManagerForm = () => {
      editingCameraId = null;
      managerForm.reset();
      managerCity.disabled = false;
      managerForm.querySelector("#backendCameraSource").disabled = false;
      managerForm.querySelector("#backendCameraReference").disabled = false;
      managerForm.querySelector("#backendInventorySave").textContent = "CREATE CAMERA";
      managerForm.querySelector("#backendInventoryCancel").hidden = true;
      managerForm.querySelector("#backendInventoryError").textContent = "";
      fillBackendAreas(managerCity.value);
    };
    const renderBackendManager = () => {
      managerCity.replaceChildren();
      state.backendCities.forEach(city => managerCity.add(new Option(city.nameEn + " / " + city.id, city.id)));
      const preferredCityId = state.selectedCity?.id;
      if (preferredCityId && state.backendCities.some(city => city.id === preferredCityId)) {
        managerCity.value = preferredCityId;
      } else if (managerCity.options.length) {
        managerCity.selectedIndex = 0;
      }
      fillBackendAreas(managerCity.value);
      const list = managerOverlay.querySelector("#backendInventoryList");
      list.replaceChildren();
      const cameras = state.backendAllCameras.filter(camera => camera.source === "backend");
      managerOverlay.querySelector("#backendInventoryCount").textContent = String(cameras.length);
      if (!cameras.length) {
        const empty = document.createElement("p");
        empty.className = "managed-empty";
        empty.textContent = "No camera records are registered in this organization.";
        list.appendChild(empty);
      }
      cameras.forEach(camera => {
        const row = document.createElement("div");
        row.className = "managed-camera-row";
        const info = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = camera.nameEn || camera.name;
        const meta = document.createElement("small");
        meta.textContent = [camera.id, camera.cityName || camera.city, camera.operationalStatus, camera.connectivityStatus].join(" / ");
        info.append(name, meta);
        const actions = document.createElement("div");
        actions.className = "managed-camera-actions";
        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "EDIT";
        edit.addEventListener("click", () => {
          editingCameraId = camera.id;
          managerCity.value = camera.cityId;
          fillBackendAreas(camera.cityId, camera.areaId || "");
          managerForm.querySelector("#backendCameraName").value = camera.nameEn || camera.name;
          managerForm.querySelector("#backendCameraSource").disabled = true;
          managerForm.querySelector("#backendCameraReference").disabled = true;
          managerCity.disabled = true;
          managerForm.querySelector("#backendCameraLat").value = Number.isFinite(camera.lat) ? String(camera.lat) : "";
          managerForm.querySelector("#backendCameraLng").value = Number.isFinite(camera.lng) ? String(camera.lng) : "";
          managerForm.querySelector("#backendCameraOperational").value = camera.operationalStatus || "active";
          managerForm.querySelector("#backendCameraConnectivity").value = camera.connectivityStatus || "unknown";
          managerForm.querySelector("#backendInventorySave").textContent = "SAVE CHANGES";
          managerForm.querySelector("#backendInventoryCancel").hidden = false;
          managerForm.querySelector("#backendInventoryError").textContent = "";
          managerForm.querySelector("#backendCameraName").focus();
        });
        const deactivate = document.createElement("button");
        deactivate.type = "button";
        deactivate.className = "danger";
        deactivate.textContent = "DEACTIVATE";
        deactivate.disabled = camera.operationalStatus === "inactive";
        deactivate.addEventListener("click", async () => {
          if (!window.confirm("Deactivate this camera record? Its audit history will be retained.")) return;
          deactivate.disabled = true;
          try {
            await bridge.deactivateCamera(camera.id);
            await synchronize();
            renderBackendManager();
          } catch (failure) {
            managerForm.querySelector("#backendInventoryError").textContent = failure.message;
            deactivate.disabled = false;
          }
        });
        actions.append(edit, deactivate);
        row.append(info, actions);
        list.appendChild(row);
      });
    };
    managerCity.addEventListener("change", () => fillBackendAreas(managerCity.value));
    managerForm.querySelector("#backendInventoryCancel").addEventListener("click", resetBackendManagerForm);
    managerOverlay.querySelector("#backendInventoryClose").addEventListener("click", () => {
      managerOverlay.hidden = true;
      managerOverlay.setAttribute("aria-hidden", "true");
      resetBackendManagerForm();
      manageButton.focus();
    });
    managerOverlay.addEventListener("click", event => {
      if (event.target === managerOverlay) {
        managerOverlay.hidden = true;
        resetBackendManagerForm();
      }
    });
    managerForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!state.backendConnected || !state.backendCanWrite) return;
      const error = managerForm.querySelector("#backendInventoryError");
      const latText = managerForm.querySelector("#backendCameraLat").value.trim();
      const lngText = managerForm.querySelector("#backendCameraLng").value.trim();
      if (Boolean(latText) !== Boolean(lngText)) {
        error.textContent = "Enter both coordinates, or leave both empty.";
        return;
      }
      const input = {
        name_en: managerForm.querySelector("#backendCameraName").value.trim(),
        area_id: managerArea.value || null,
        latitude: latText ? Number(latText) : null,
        longitude: lngText ? Number(lngText) : null,
        operational_status: managerForm.querySelector("#backendCameraOperational").value,
        connectivity_status: managerForm.querySelector("#backendCameraConnectivity").value
      };
      if (input.name_en.length < 2 || (latText && (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90 ||
          !Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180))) {
        error.textContent = "Check the camera name and coordinate pair.";
        return;
      }
      const save = managerForm.querySelector("#backendInventorySave");
      save.disabled = true;
      error.textContent = "SAVING...";
      try {
        if (editingCameraId) {
          await bridge.updateCamera(editingCameraId, input);
        } else {
          input.city_id = managerCity.value;
          input.source_type = managerForm.querySelector("#backendCameraSource").value;
          input.source_reference = managerForm.querySelector("#backendCameraReference").value.trim();
          if (!input.city_id || !input.source_reference) throw new Error("Select a city and enter the source reference.");
          await bridge.createCamera(input);
        }
        await synchronize();
        renderBackendManager();
        resetBackendManagerForm();
        notify("Camera inventory updated");
      } catch (failure) {
        error.textContent = failure.message;
      } finally {
        save.disabled = false;
      }
    });
    manageButton.addEventListener("click", () => {
      if (!state.backendCanWrite || !state.backendConnected) return;
      renderBackendManager();
      managerOverlay.hidden = false;
      managerOverlay.setAttribute("aria-hidden", "false");
      resetBackendManagerForm();
      managerForm.querySelector("#backendCameraName").focus();
    });

    const openConnectDialog = (defaultUrl) => {
      const overlay = document.createElement("div");
      overlay.className = "backend-dialog-overlay";
      overlay.setAttribute("role", "presentation");
      const panel = document.createElement("section");
      panel.className = "backend-dialog";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-labelledby", "backendDialogTitle");
      const heading = document.createElement("h2");
      heading.id = "backendDialogTitle";
      heading.textContent = "SECURE BACKEND CONNECTION";
      const description = document.createElement("p");
      description.textContent = "The API token is encrypted by Windows secure storage and is never saved in the renderer.";
      const form = document.createElement("form");
      const urlLabel = document.createElement("label");
      urlLabel.textContent = "BACKEND URL";
      urlLabel.htmlFor = "backendUrlInput";
      const urlInput = document.createElement("input");
      urlInput.id = "backendUrlInput";
      urlInput.type = "url";
      urlInput.required = true;
      urlInput.autocomplete = "url";
      urlInput.value = defaultUrl;
      urlInput.placeholder = "https://api.example.com";
      const tokenLabel = document.createElement("label");
      tokenLabel.textContent = "BEARER TOKEN";
      tokenLabel.htmlFor = "backendTokenInput";
      const tokenInput = document.createElement("input");
      tokenInput.id = "backendTokenInput";
      tokenInput.type = "password";
      tokenInput.required = true;
      tokenInput.minLength = 32;
      tokenInput.maxLength = 256;
      tokenInput.autocomplete = "off";
      tokenInput.spellcheck = false;
      tokenInput.placeholder = "Paste development or organization token";
      const status = document.createElement("p");
      status.className = "backend-dialog-status";
      status.setAttribute("aria-live", "polite");
      const actions = document.createElement("div");
      actions.className = "backend-dialog-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "CANCEL";
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.textContent = "CONNECT";
      actions.append(cancel, submit);
      form.append(urlLabel, urlInput, tokenLabel, tokenInput, status, actions);
      panel.append(heading, description, form);
      overlay.appendChild(panel);
      document.body.appendChild(overlay);
      const close = () => overlay.remove();
      cancel.addEventListener("click", close);
      overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        status.textContent = "VALIDATING CREDENTIALS…";
        const token = tokenInput.value;
        tokenInput.value = "";
        try {
          const connected = await bridge.connect(urlInput.value.trim(), token);
          setButtonState(connected);
          close();
          await synchronize();
          log("SECURE BACKEND CONNECTION ESTABLISHED: " + connected.baseUrl, "success");
        } catch (error) {
          status.textContent = error.message;
          log("BACKEND CONNECTION FAILED: " + error.message, "error");
          submit.disabled = false;
        }
      });
      urlInput.focus();
    };

    button.addEventListener("click", async (event) => {
      if (button.disabled) return;
      if (event.shiftKey && window.confirm("Disconnect the backend and clear organization inventory?")) {
        button.disabled = true;
        try {
          await bridge.disconnect();
          state.backendConnected = false;
          state.backendCountries = [];
          state.backendCountryFeatures = [];
          state.backendCities = [];
          state.backendAreas = [];
          state.backendAllCameras = [];
          state.backendCanWrite = false;
          manageButton.hidden = true;
          state.cameras = [];
          state.selectedCountry = null;
          state.selectedCity = null;
          state.geoCountryFilter = "";
          state.geoCityFilter = "";
          clearCameraSelection();
          updateBreadcrumb();
          renderCountries();
          renderCameras();
          setButtonState({ configured: false, connected: false });
          log("BACKEND DISCONNECTED; ORGANIZATION INVENTORY CLEARED.", "success");
        } catch (error) {
          log("BACKEND DISCONNECT FAILED: " + error.message, "error");
        } finally { button.disabled = false; }
        return;
      }

      try {
        const current = await bridge.status();
        if (current.connected) {
          await synchronize();
          return;
        }
        if (current.configured) {
          try {
            await synchronize();
            setButtonState({ configured: true, connected: true });
            return;
          } catch { /* Allow the operator to replace an expired or rotated token. */ }
        }
        openConnectDialog(current.baseUrl || "http://127.0.0.1:4317");
      } catch (error) {
        log("BACKEND CONNECTION FAILED: " + error.message, "error");
        notify("Backend connection failed");
      }
    });

    try {
      const status = await bridge.status();
      setButtonState(status);
      if (status.connected) await synchronize();
      else if (status.configured) log("BACKEND CONFIGURED BUT UNAVAILABLE; ORGANIZATION INVENTORY NOT LOADED.", "muted-line");
    } catch (error) {
      setButtonState({ configured: false, connected: false });
      log("BACKEND STATUS CHECK FAILED: " + error.message, "error");
    }
  };

  const renderMultiView = () => {
    const grid = $("multiviewGrid");
    disposePublicPlayers(grid); grid.innerHTML = "";
    const selected = getAllCameraRecords().filter(camera => state.favorites.includes(camera.id));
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
      if (camera.source === "public") {
        screen.appendChild(createPublicStreamFrame(camera, "multiview-public-stream-frame"));
      } else {
        const stateLabel = document.createElement("span");
        stateLabel.className = "multiview-demo-label";
        stateLabel.textContent = "SIMULATED PREVIEW";
        screen.appendChild(stateLabel);
      }
      const name = document.createElement("strong");
      name.textContent = camera.name;
      const meta = document.createElement("small");
      meta.textContent = camera.id + " / " + camera.city;
      const open = document.createElement("button");
      open.type = "button";
      open.textContent = "تمرکز روی دوربین";
      open.addEventListener("click", () => { toggleMultiView(false); selectCamera(camera); });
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
  // Camera viewing mode: automatic cinematic preview plus advanced focus/split layouts.
  const cameraViewMode = { value: "focus" };
  const ensureCameraView = () => {
    const info = $("cameraPreview")?.querySelector(".preview-info");
    if (!$("cameraViewOverlay")) { const o=document.createElement("section"); o.id="cameraViewOverlay"; o.className="camera-view-overlay hidden"; o.innerHTML='<div class="camera-view-panel"><header><div><small>PACAWO / ADVANCED VIEWING</small><h2 id="cameraViewTitle">CAMERA FOCUS</h2><p id="cameraViewMeta"></p></div><span>OFFICIAL PARTNER PLAYER / OTHER SOURCES SIMULATED</span><button id="closeCameraView" type="button">×</button></header><nav><button data-layout="focus" class="active">FOCUS</button><button data-layout="split2">SPLIT 2</button><button data-layout="split4">SPLIT 4</button><button data-layout="split9">SPLIT 9</button></nav><div id="cameraViewGrid" class="camera-view-grid focus"></div><footer>PUBLIC PARTNER FEEDS USE THE PROVIDER PLAYER · ORGANIZATION STREAMS REQUIRE AUTHORIZED SOURCE CONFIGURATION</footer></div>'; document.body.appendChild(o); o.querySelector("#closeCameraView").addEventListener("click",closeCameraView); o.addEventListener("click",e=>{if(e.target===o)closeCameraView();}); o.querySelectorAll("[data-layout]").forEach(b=>b.addEventListener("click",()=>{cameraViewMode.value=b.dataset.layout;renderCameraView();})); }
  };
  const openCameraView = () => { syncHeaderCameraViewButton(); if (!state.selectedCountry && !state.selectedCity && !state.selectedCamera) { notify("ابتدا یک کشور، شهر یا دوربین انتخاب کنید"); return; } ensureCameraView(); cameraViewMode.value = cameraViewMode.value || "split2"; $("cameraViewOverlay").classList.remove("hidden"); renderCameraView(); };
  const closeCameraView = () => { if($("cameraViewOverlay"))$("cameraViewOverlay").classList.add("hidden"); };
  const renderCameraView = () => {
    const n = cameraViewMode.value === "focus" ? 1 : Number(cameraViewMode.value.slice(5));
    const allCameras = getAllCameraRecords();
    const scoped = state.selectedCity || state.selectedCountry ? allCameras.filter(cameraMatchesScope) : allCameras;
    const candidates = state.selectedCamera
      ? [state.selectedCamera, ...scoped.filter(c => c.id !== state.selectedCamera.id)]
      : scoped;
    const pool = candidates.slice(0, n);
    const grid = $("cameraViewGrid");
    grid.className = "camera-view-grid " + (n === 1 ? "focus" : "split-" + n);
    disposePublicPlayers(grid);
    grid.dataset.renderedCameraIds = pool.map(camera => camera.id).join("|");
    grid.dataset.selectedCameraId = state.selectedCamera?.id || "";
    grid.replaceChildren();
    pool.forEach(camera => {
      const tile = document.createElement("article");
      tile.className = "camera-view-tile";
      const screen = document.createElement("div");
      screen.className = "camera-view-screen";
      if (camera.source === "public") {
        screen.appendChild(createPublicStreamFrame(camera, "camera-view-public-stream-frame"));
      } else {
        screen.innerHTML = '<span>SIMULATED PREVIEW / NO LIVE FEED</span><b>+</b>';
      }
      const meta = document.createElement("div"); meta.className = "camera-view-meta";
      const name = document.createElement("strong"); name.textContent = camera.name;
      const id = document.createElement("small"); id.textContent = camera.id + " / " + (camera.cityName || camera.city || "LOCATION UNKNOWN");
      meta.append(name, id); tile.append(screen, meta); grid.append(tile);
    });
    if (!pool.length) {
      const empty = document.createElement("div"); empty.className = "camera-view-empty";
      empty.textContent = "NO REGISTERED CAMERAS IN THIS AREA / در این محدوده دوربینی ثبت نشده است";
      grid.append(empty);
    }
    const scopeType = state.selectedCity ? "CITY" : state.selectedCountry ? "COUNTRY" : "PUBLIC FEED";
    const scopeLabel = state.selectedCity ? state.selectedCity.name : state.selectedCountry ? displayCountry(state.selectedCountry.properties.name) : state.selectedCamera?.name || "PUBLIC NATURE CAMERAS";
    $("cameraViewTitle").textContent = scopeType + " MULTI-CAMERA VIEW";
    $("cameraViewMeta").textContent = scopeLabel + " / " + scoped.length + " AVAILABLE CAMERAS";
    $("cameraViewOverlay").querySelectorAll("[data-layout]").forEach(button => button.classList.toggle("active", button.dataset.layout === cameraViewMode.value));
  };
  ensureCameraView();
  const commands = {
    HELP: () => ["AVAILABLE COMMANDS:","HELP                 show this help","COUNTRIES            list loaded countries","CITIES               list cities in selected country","GO <country>         fly to a country","CITY <city>          zoom to a city","CAMERAS              list registered camera points","CAM <camera-id>      focus a camera point","FAV <camera-id>      toggle camera favorite","FAVORITES            list favorite cameras","MULTIVIEW            open favorite camera grid","CLOSEVIEW            close multi-view","HOME                 reset globe to world view","FILTER COUNTRY <name> filter camera points by country","FILTER CITY <name>    filter camera points by city","FILTER RESET         clear geographic filters","STATUS               show current selection"],
    COUNTRIES: () => availableCountryFeatures().slice(0,30).map(f=>f.properties.name).concat(availableCountryFeatures().length>30?["... "+(availableCountryFeatures().length-30)+" more"]:[]),
    CITIES: () => state.selectedCountry ? (state.backendConnected ? state.backendCities : cities).filter(c=>c.country===state.selectedCountry.properties.name).map(c=>c.nameEn+" / "+(state.backendConnected ? c.activeCount+" ACTIVE" : c.population)) : ["Select a country first: GO Iran"],
    CAMERAS: () => [...state.cameras, ...publicCameras].map(c=>c.id+" | "+c.name+" | "+(c.cityName || c.city)+" | "+(c.source === "public" ? (c.authorizationStatus === "pending" ? "PUBLIC CITY / AUTHORIZATION PENDING" : "PUBLIC PARTNER / PROVIDER PLAYER") : c.source === "backend" ? c.connectivityStatus.toUpperCase() : "UNKNOWN / NO STREAM")),
    STATUS: () => ["VIEW: "+(state.selectedCamera?.id || state.selectedCity?.name || state.selectedCountry?.properties.name || "GLOBAL"),"COUNTRIES LOADED: "+availableCountryFeatures().length,"ORGANIZATION CAMERAS: "+state.cameras.length,"PUBLIC CAMERA RECORDS: "+publicCameras.length,"CITY EMBED PERMISSIONS PENDING: "+publicCameras.filter(camera=>camera.authorizationStatus==="pending").length,"FAVORITES: "+state.favorites.length],
    FAVORITES: () => [...state.cameras, ...publicCameras].filter(camera => isFavorite(camera)).map(camera => camera.id+" | "+camera.name+" | "+(camera.cityName || camera.city)).concat(state.favorites.length ? [] : ["No favorites yet. Use FAV <camera-id> or the star beside a camera."]),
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
        const country = availableCountryFeatures().find(feature => (feature.properties.name || "").toLowerCase().includes(filterValue.toLowerCase()) || displayCountry(feature.properties.name).includes(filterValue));
        if (!country) { log("Country not found. Try COUNTRIES.", "error"); return; }
        selectCountry(country);
        log("CAMERA FILTER: COUNTRY / " + displayCountry(country.properties.name), "success");
      } else if (filterType==="CITY" && filterValue) {
        const city = findCity(filterValue);
        if (!city) { log("City not found in the active inventory source.", "error"); return; }
        const country = availableCountryFeatures().find(feature => feature.properties.name === city.country);
        if (country && state.selectedCountry?.properties.name !== city.country) selectCountry(country);
        selectCity(city);
        log("CAMERA FILTER: CITY / " + city.name, "success");
      } else {
        log("Usage: FILTER COUNTRY <name> | FILTER CITY <name> | FILTER RESET", "error");
      }
      return;
    }
    if (cmd==="GO") {
      const match = availableCountryFeatures().find(f=>(f.properties.name||"").toLowerCase().includes(arg.toLowerCase()) || displayCountry(f.properties.name).includes(arg));
      if (match) selectCountry(match); else log("Country not found. Try COUNTRIES or search by name.","error");
      return;
    }
    if (cmd==="CITY") {
      const city = findCity(arg);
      if (city) { const country=availableCountryFeatures().find(f=>f.properties.name===city.country); if(country && state.selectedCountry?.properties.name!==city.country) selectCountry(country); selectCity(city); }
      else log("City not found in the active inventory source.","error");
      return;
    }
    if (cmd==="CAM" || cmd==="FAV") {
      const camera=[...state.cameras, ...publicCameras].find(c=>c.id.toLowerCase()===arg.toLowerCase());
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
      .globeImageUrl("./assets/earth-night.jpg")
      .bumpImageUrl("./assets/earth-topology.png")
      .showGraticules(true)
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
      .hexLabel(d=>'<div class="globe-marker-tooltip"><strong>'+d.sumWeight+' نقطه ثبت‌شده</strong><span>'+d.points.map(point=>escapeHtml(point.name)).join(" · ")+'</span><small>تراکم نقاط محلی ثبت‌شده</small></div>')
      .hexTransitionDuration(650).hexBinMerge(false)
      .onHexClick(hex=>{const target=hex.points.reduce((best,point)=>!best||Math.hypot(point.lat-hex.center.lat,point.lng-hex.center.lng)<Math.hypot(best.lat-hex.center.lat,best.lng-hex.center.lng)?point:best,null);if(target)selectCamera(target);})
      .pointColor(d=>state.selectedCamera?.id===d.id?"#fff2a6":d.source==="public"?"#8be0a4":d.online?"#ff536b":"#48c7d8")
      .pointAltitude(d=>state.selectedCamera?.id===d.id ? .05 : d.source==="public" ? .042 : d.online ? .035 : .03)
      .pointRadius(d=>state.selectedCamera?.id===d.id ? 1.6 : d.source==="public" ? 1.15 : d.online ? .95 : .85)
      .pointResolution(12)
      .pointLabel(d=>'<div class="globe-marker-tooltip"><strong>'+escapeHtml(d.name)+'</strong><span>'+escapeHtml(d.id)+' · '+escapeHtml(d.city)+'</span><small>'+(d.online?'CONNECTIVITY NOT VERIFIED':'REGISTERED METADATA / NO STREAM')+'</small></div>')
      .ringsData([]).ringLat(d=>d.lat).ringLng(d=>d.lng)
      .ringColor(()=>t=>'rgba(80,220,235,'+(1-t)+')').ringMaxRadius(2.4).ringPropagationSpeed(1.8).ringRepeatPeriod(1050)
      .onPointHover(point=>{state.hoveredCameraId=point?.id||null;const el=$("globeViz");el.style.cursor=point?"pointer":"grab";})
      .onPointClick(point=>selectCamera(point));
    state.globe = globe;
    globe.pointOfView({lat:18,lng:12,altitude:2.35},0);
    const resize = () => { const box=$("globeViz").getBoundingClientRect(); globe.width(box.width).height(box.height); if (!state.selectedCountry) renderCountries($("locationSearch").value); };
    window.addEventListener("resize",resize); resize();
    const response = await fetch("./node_modules/world-atlas/countries-110m.json");
    if (!response.ok) throw new Error("Country map request failed: "+response.status);
    const topology = await response.json();
    state.countries = topojson.feature(topology,topology.objects.countries).features.filter(f=>f.properties && f.properties.name);
    globe.polygonsData(state.countries).onPolygonClick(feature => {
      // Geography selection is global; an empty organization inventory must not block map navigation.
      selectCountry(feature);
    });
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
    log(state.showDensity?"DENSITY VIEW ENABLED: REGISTERED POINTS / LOCAL POINTS":"INDIVIDUAL POINT VIEW ENABLED","success");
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
    else if (command==="CITY") options=(state.backendConnected ? state.backendCities : cities).map(city=>city.nameEn);
    else if (command==="GO") options=availableCountryFeatures().map(country=>country.properties.name);
    else if (command==="FILTER") options=parts.length<=2?["COUNTRY","CITY","RESET"]:parts[1]?.toUpperCase()==="COUNTRY"?availableCountryFeatures().map(country=>country.properties.name):parts[1]?.toUpperCase()==="CITY"?(state.backendConnected ? state.backendCities : cities).map(city=>city.nameEn):[];
    const matches=options.filter(option=>option.toLowerCase().startsWith(prefix));
    if (!matches.length) return;
    const next=matches[state.autocompleteIndex % matches.length];
    state.autocompleteIndex++;
    input.value=parts.length<=1?next:parts[0]+" "+next;
  });
  $("clearCameraSelection").addEventListener("click",closeCameraPreview);
  $("headerCameraViewBtn").addEventListener("click",openCameraView);
  $("cameraSearch").addEventListener("input",event=>{state.cameraQuery=event.target.value;state.cameraPage=0;renderCameras();});
  $("locationBackButton").addEventListener("click", () => resetWorld());
  document.querySelector(".brand")?.addEventListener("click", event => { event.preventDefault(); resetWorld(); });
  document.querySelectorAll("[data-camera-filter]").forEach(button=>button.addEventListener("click",()=>{
    state.cameraFilter=button.dataset.cameraFilter;
    state.cameraPage=0;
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
  $("resetView").addEventListener("click",event=>{event.preventDefault();event.stopPropagation();resetWorld();});
  $("fullscreenBtn").addEventListener("click",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();});
  $("soundToggle").addEventListener("click",()=>{state.audio=!state.audio;$("soundToggle").style.color=state.audio?"var(--cyan)":"#a9c0cd";});
  document.addEventListener("keydown",event=>{if(event.key==="/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable){event.preventDefault();$("locationSearch").focus();}if(event.key==="Escape"){$("locationSearch").blur();document.querySelector(".backend-inventory-overlay:not([hidden])")?.querySelector("#backendInventoryClose")?.click();if(!$("multiviewOverlay").classList.contains("hidden"))toggleMultiView(false);closeCameraView();}});
  setInterval(updateClock,1000); updateClock(); renderCameras();
  initGlobe().then(setupBackendIntegration).catch(error=>{console.error(error);$("countryList").innerHTML='<div class="loading-row">بارگذاری کره با خطا مواجه شد. فایل‌های محلی برنامه را بررسی کنید.</div>';log("BOOT ERROR: "+error.message,"error");});
})();
