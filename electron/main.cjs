const { app, BrowserWindow, shell, ipcMain, safeStorage } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");

const CONNECTION_FILE = "backend-connection.json";
const TOKEN_PATTERN = /^[A-Za-z0-9._~-]{32,256}$/;
let mainWindow;

function normalizeBaseUrl(value) {
  if (typeof value !== "string" || value.length > 500) throw new Error("Enter a valid backend URL.");
  let parsed;
  try { parsed = new URL(value.trim()); } catch { throw new Error("Enter a valid backend URL."); }
  const localHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);
  const isLocalHttp = parsed.protocol === "http:" && localHosts.has(parsed.hostname);
  if (parsed.protocol !== "https:" && !isLocalHttp) {
    throw new Error("Backend URLs must use HTTPS. HTTP is allowed only for localhost development.");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash ||
      (parsed.pathname !== "/" && parsed.pathname !== "")) {
    throw new Error("Enter only the backend origin, without credentials, path, query, or fragment.");
  }
  return parsed.origin;
}

function assertTrustedSender(event) {
  if (!mainWindow || event.sender.id !== mainWindow.webContents.id || event.senderFrame !== event.sender.mainFrame) {
    throw new Error("Untrusted application frame.");
  }
  const frameUrl = event.senderFrame?.url || event.sender.getURL();
  let parsed;
  try { parsed = new URL(frameUrl); } catch { throw new Error("Untrusted application frame."); }
  if (parsed.protocol !== "file:" || !parsed.pathname.toLowerCase().endsWith("/index.html")) {
    throw new Error("Untrusted application frame.");
  }
}

function connectionPath() {
  return path.join(app.getPath("userData"), CONNECTION_FILE);
}

async function readConnection() {
  try {
    const stored = JSON.parse(await fs.readFile(connectionPath(), "utf8"));
    if (typeof stored.baseUrl !== "string" || typeof stored.tokenEncrypted !== "string") return null;
    if (!await safeStorage.isAsyncEncryptionAvailable()) throw new Error("Secure credential storage is unavailable.");
    const decrypted = await safeStorage.decryptStringAsync(Buffer.from(stored.tokenEncrypted, "base64"));
    if (decrypted.shouldReEncrypt) await saveConnection(normalizeBaseUrl(stored.baseUrl), decrypted.result);
    return {
      baseUrl: normalizeBaseUrl(stored.baseUrl),
      token: decrypted.result
    };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error("The saved backend connection could not be read securely.");
  }
}

async function saveConnection(baseUrl, token) {
  if (!await safeStorage.isAsyncEncryptionAvailable()) {
    throw new Error("Windows secure credential storage is unavailable. The token was not saved.");
  }
  const tokenEncrypted = (await safeStorage.encryptStringAsync(token)).toString("base64");
  const target = connectionPath();
  const temporary = target + ".tmp";
  await fs.writeFile(temporary, JSON.stringify({ baseUrl, tokenEncrypted, version: 1 }), { mode: 0o600 });
  await fs.rename(temporary, target);
}

async function apiRequest(connection, endpoint, options = {}) {
  const response = await fetch(connection.baseUrl + endpoint, {
    method: options.method || "GET",
    headers: { authorization: "Bearer " + connection.token, accept: "application/json", ...(options.body ? { "content-type": "application/json" } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(10000)
  });
  let payload;
  try { payload = await response.json(); } catch { throw new Error("Backend returned an invalid response."); }
  if (!response.ok) {
    const code = payload?.error?.code;
    if (response.status === 401) throw new Error("Backend authentication failed. Check the API token.");
    if (response.status === 403) throw new Error("This account does not have the required inventory permission.");
    if (response.status === 429) throw new Error("Backend rate limit reached. Try again shortly.");
    throw new Error("Backend request failed (" + response.status + (typeof code === "string" ? ", " + code : "") + ").");
  }
  return payload;
}

async function getAllPages(connection, endpoint) {
  const rows = [];
  let cursor = null;
  for (let page = 0; page < 1000; page += 1) {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const separator = endpoint.includes("?") ? "&" : "?";
    const result = await apiRequest(connection, endpoint + separator + query.toString());
    if (!Array.isArray(result.data) || !result.page) throw new Error("Backend returned an invalid collection.");
    rows.push(...result.data);
    cursor = result.page.next_cursor;
    if (!cursor) return rows;
  }
  throw new Error("Backend pagination exceeded the safety limit.");
}

async function syncInventory(connection) {
  const [session, geography, cameras, inactiveCameras, maintenanceCameras] = await Promise.all([
    apiRequest(connection, "/api/v1/session"),
    apiRequest(connection, "/api/v1/geography"),
    getAllPages(connection, "/api/v1/cameras?operational_status=active"),
    getAllPages(connection, "/api/v1/cameras?operational_status=inactive"),
    getAllPages(connection, "/api/v1/cameras?operational_status=maintenance")
  ]);
  const countries = geography.data?.countries;
  const cities = geography.data?.cities;
  const areas = geography.data?.areas;
  if (!Array.isArray(countries) || !Array.isArray(cities) || !Array.isArray(areas)) {
    throw new Error("Backend returned an invalid geography collection.");
  }
  const countryById = new Map(countries.map(country => [country.id, country]));
  const cityById = new Map(cities.map(city => [city.id, city]));
  const enrichCamera = camera => {
    const city = cityById.get(camera.city_id);
    const country = city ? countryById.get(city.country_id) : null;
    return { ...camera, country_id: city?.country_id || null, country_name_en: country?.name_en || "",
      city_name_en: city?.name_en || "", city_display_names: city?.display_names || {} };
  };
  const active = cameras.map(enrichCamera);
  const allCameras = [...cameras, ...inactiveCameras, ...maintenanceCameras].map(enrichCamera);
  return { source: "backend", permissions: Array.isArray(session.data?.permissions) ? session.data.permissions : [],
    fetched_at: new Date().toISOString(), countries, cities, areas, cameras: active, all_cameras: allCameras };
}

function registerBackendIpc() {
  ipcMain.handle("worldview:backend:status", async (event) => {
    assertTrustedSender(event);
    const connection = await readConnection();
    if (!connection) return { configured: false, connected: false };
    try {
      const healthResponse = await fetch(connection.baseUrl + "/health/ready", {
        redirect: "error", signal: AbortSignal.timeout(5000)
      });
      if (!healthResponse.ok) return { configured: true, connected: false, baseUrl: connection.baseUrl };
      await apiRequest(connection, "/api/v1/countries?limit=1");
      return { configured: true, connected: true, baseUrl: connection.baseUrl };
    } catch {
      return { configured: true, connected: false, baseUrl: connection.baseUrl };
    }
  });

  ipcMain.handle("worldview:backend:connect", async (event, input) => {
    assertTrustedSender(event);
    const baseUrl = normalizeBaseUrl(input?.baseUrl);
    const token = input?.token;
    if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
      throw new Error("The API token format is invalid.");
    }
    const candidate = { baseUrl, token };
    const health = await fetch(baseUrl + "/health/ready", {
      redirect: "error", signal: AbortSignal.timeout(8000)
    });
    if (!health.ok) throw new Error("Backend health check failed (" + health.status + ").");
    await apiRequest(candidate, "/api/v1/countries?limit=1");
    await saveConnection(baseUrl, token);
    return { configured: true, connected: true, baseUrl };
  });

  ipcMain.handle("worldview:backend:sync", async (event) => {
    assertTrustedSender(event);
    const connection = await readConnection();
    if (!connection) throw new Error("Connect to a backend before synchronizing inventory.");
    return syncInventory(connection);
  });

  ipcMain.handle("worldview:backend:create-camera", async (event, input) => {
    assertTrustedSender(event);
    const connection = await readConnection();
    if (!connection) throw new Error("Connect to a backend before managing inventory.");
    return apiRequest(connection, "/api/v1/cameras", { method: "POST", body: input });
  });

  ipcMain.handle("worldview:backend:import-cameras", async (event, items) => {
    assertTrustedSender(event);
    if (!Array.isArray(items) || items.length < 1 || items.length > 100) throw new Error("Import must contain between 1 and 100 camera records.");
    const connection = await readConnection();
    if (!connection) throw new Error("Connect to a backend before managing inventory.");
    return apiRequest(connection, "/api/v1/cameras/bulk", { method: "POST", body: { items } });
  });
  ipcMain.handle("worldview:backend:update-camera", async (event, cameraId, input) => {
    assertTrustedSender(event);
    if (typeof cameraId !== "string" || !/^[0-9a-f-]{36}$/i.test(cameraId)) throw new Error("Invalid camera identifier.");
    const connection = await readConnection();
    if (!connection) throw new Error("Connect to a backend before managing inventory.");
    return apiRequest(connection, "/api/v1/cameras/" + encodeURIComponent(cameraId), { method: "PATCH", body: input });
  });

  ipcMain.handle("worldview:backend:deactivate-camera", async (event, cameraId) => {
    assertTrustedSender(event);
    if (typeof cameraId !== "string" || !/^[0-9a-f-]{36}$/i.test(cameraId)) throw new Error("Invalid camera identifier.");
    const connection = await readConnection();
    if (!connection) throw new Error("Connect to a backend before managing inventory.");
    return apiRequest(connection, "/api/v1/cameras/" + encodeURIComponent(cameraId), { method: "DELETE" });
  });

  ipcMain.handle("worldview:backend:disconnect", async (event) => {
    assertTrustedSender(event);
    await fs.rm(connectionPath(), { force: true });
    return { configured: false, connected: false };
  });
}

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1600,
    height: 960,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#070b12",
    title: "Pacawo | Global Command",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow = window;
  window.once("ready-to-show", () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (url.split("#")[0] !== window.webContents.getURL().split("#")[0]) event.preventDefault();
  });
  window.loadFile(path.join(__dirname, "..", "index.html"));
};

registerBackendIpc();

app.whenReady().then(() => {
  app.setAppUserModelId("com.parsel.pacawo");
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
