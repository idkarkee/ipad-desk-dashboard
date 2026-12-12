const https = require('https');

// ============================================================
// USER CONFIGURATION (Set in Vercel Environment Variables)
// ============================================================
const LAT = process.env.LAT || 26.9124;
const LON = process.env.LON || 75.7873;
const CITY_LABEL = process.env.CITY_LABEL || 'Jaipur';

const VALORANT_REGION = process.env.VALORANT_REGION || 'ap';
const VALORANT_PLATFORM = process.env.VALORANT_PLATFORM || 'pc';
const VALORANT_NAME = process.env.VALORANT_NAME || 'ARKEE';
const VALORANT_TAG = process.env.VALORANT_TAG || 'FTW';
const HENRIK_API_KEY = (process.env.HENRIK_API_KEY || '').trim();
// ============================================================

const CACHE_TTL_MS = 60 * 1000;
let cachedPayload = null;
let lastFetchTime = 0;
let inFlightPromise = null;

function fetchDetailed(url, options) {
  const opts = options || {};
  const timeoutMs = opts.timeout || 6000;
  const headers = Object.assign(
    {
      'User-Agent': 'Mozilla/5.0 (compatible; iPadDeskClock/2.2)',
      'Accept': 'application/json, application/rss+xml, text/xml;q=0.9, */*;q=0.8'
    },
    opts.headers || {}
  );

  return new Promise(function (resolve) {
    const req = https.get(url, { headers: headers }, function (res) {
      if (
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        fetchDetailed(res.headers.location, opts).then(resolve);
        return;
      }

      let body = '';
      res.on('data', function (chunk) {
        body += chunk;
      });
      res.on('end', function () {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          body: body
        });
      });
    });

    req.setTimeout(timeoutMs, function () {
      req.destroy();
      resolve({ ok: false, status: 408, body: '', error: 'Timeout' });
    });

    req.on('error', function (err) {
      resolve({
        ok: false,
        status: 0,
        body: '',
        error: err && err.message ? err.message : 'Network error'
      });
    });
  });
}

function fetchUrl(url, options) {
  return fetchDetailed(url, options).then(function (res) {
    return res.ok ? res.body : null;
  });
}

function fetchJson(url, options) {
  const opts = typeof options === 'number' ? { timeout: options } : options;
  return fetchUrl(url, opts).then(function (text) {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      return null;
    }
  });
}

function getAqiCategory(aqi) {
  if (aqi == null) return '';
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Sensitive';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

function getWeatherText(code) {
  if (code == null) return 'Clear';
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

function formatIsoClock12(isoStr) {
  if (!isoStr || isoStr.indexOf('T') === -1) return '--:--';
  const timePart = isoStr.split('T')[1];
  const parts = timePart.split(':');
  let h = parseInt(parts[0], 10);
  const m = parts[1] || '00';
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return (h < 10 ? '0' + h : '' + h) + ':' + m + ' ' + suffix;
}

function decodeXmlEntities(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;|&#038;/g, '&')
    .replace(/&quot;|&ldquo;|&rdquo;|&#8220;|&#8221;/g, '"')
    .replace(/&#039;|&apos;|&lsquo;|&rsquo;|&#8216;|&#8217;/g, "'")
    .replace(/&ndash;|&mdash;|&#8211;|&#8212;/g, '-')
    .replace(/&hellip;|&#8230;/g, '...')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, function (_, dec) {
      return String.fromCharCode(parseInt(dec, 10));
    })
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatRelativeAge(pubMs, nowMs) {
  if (!pubMs || isNaN(pubMs)) return 'LIVE WIRE';
  const diffMin = Math.max(1, Math.floor((nowMs - pubMs) / 60000));
  if (diffMin < 60) return diffMin + 'M AGO';
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr + 'H AGO';
  const diffDay = Math.floor(diffHr / 24);
  return diffDay + 'D AGO';
}

function parseRssHeadlines(xmlText, sourceLabel, nowMs) {
  if (!xmlText) return [];
  const items = [];
  const itemRegex = /<item[\s\S]*?<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xmlText)) !== null && items.length < 7) {
    const block = match[0];
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(block);
    const dateMatch = /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i.exec(block);

    if (titleMatch && titleMatch[1]) {
      const cleanTitle = decodeXmlEntities(titleMatch[1]);
      if (cleanTitle && cleanTitle.length > 14) {
        const pubMs = dateMatch && dateMatch[1] ? Date.parse(dateMatch[1].trim()) : 0;
        items.push({
          title: cleanTitle,
          source: sourceLabel,
          pubMs: isNaN(pubMs) ? 0 : pubMs,
          age: formatRelativeAge(pubMs, nowMs)
        });
      }
    }
  }
  return items;
}

async function fetchLiveGamingNews() {
  const nowMs = Date.now();
  const feeds = [
    { url: 'https://dotesports.com/feed', label: 'Dot Esports' },
    { url: 'https://www.pcgamer.com/rss/', label: 'PC Gamer' },
    { url: 'https://feeds.feedburner.com/ign/games-all', label: 'IGN Gaming' }
  ];

  const rawXmlList = await Promise.all(
    feeds.map(function (f) {
      return fetchUrl(f.url, { timeout: 4500 });
    })
  );

  let combined = [];
  for (let i = 0; i < feeds.length; i++) {
    const parsed = parseRssHeadlines(rawXmlList[i], feeds[i].label, nowMs);
    combined = combined.concat(parsed);
  }

  // Deduplicate by normalized title and sort newest first
  const seen = {};
  const unique = [];
  combined.sort(function (a, b) {
    return (b.pubMs || 0) - (a.pubMs || 0);
  });

  for (let j = 0; j < combined.length; j++) {
    const key = combined[j].title.toLowerCase().slice(0, 48);
    if (!seen[key]) {
      seen[key] = true;
      unique.push({
        title: combined[j].title,
        source: combined[j].source,
        age: combined[j].age
      });
    }
    if (unique.length >= 18) break;
  }

  return unique;
}

async function fetchTopSteamGame() {
  const candidates = [
    { appid: 730, name: 'Counter-Strike 2' },
    { appid: 570, name: 'Dota 2' },
    { appid: 578080, name: 'PUBG: BATTLEGROUNDS' },
    { appid: 1172470, name: 'Apex Legends' }
  ];

  const responses = await Promise.all(
    candidates.map(function (game) {
      const url =
        'https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=' +
        game.appid;
      return fetchJson(url, { timeout: 4500 }).then(function (data) {
        const count =
          data && data.response && typeof data.response.player_count === 'number'
            ? data.response.player_count
            : 0;
        return { name: game.name, players: count };
      });
    })
  );

  responses.sort(function (a, b) {
    return b.players - a.players;
  });

  if (responses[0] && responses[0].players > 0) {
    return {
      topName: responses[0].name,
      topPlayers: responses[0].players,
      runnerUpName: responses[1] ? responses[1].name : '',
      runnerUpPlayers: responses[1] ? responses[1].players : 0
    };
  }
  return null;
}

async function fetchValorantRank() {
  const riotId = VALORANT_NAME + '#' + VALORANT_TAG;

  if (!HENRIK_API_KEY) {
    return {
      configured: false,
      riotId: riotId,
      rank: 'Missing API Key',
      rr: 0,
      peak: '',
      note: 'Add HENRIK_API_KEY in Vercel & Redeploy'
    };
  }

  const url =
    'https://api.henrikdev.xyz/valorant/v3/mmr/' +
    encodeURIComponent(VALORANT_REGION) +
    '/' +
    encodeURIComponent(VALORANT_PLATFORM) +
    '/' +
    encodeURIComponent(VALORANT_NAME) +
    '/' +
    encodeURIComponent(VALORANT_TAG);

  const resp = await fetchDetailed(url, {
    timeout: 9000,
    headers: { Authorization: HENRIK_API_KEY }
  });

  let parsed = null;
  if (resp.body) {
    try {
      parsed = JSON.parse(resp.body);
    } catch (e) {
      parsed = null;
    }
  }

  if (resp.ok && parsed && parsed.data) {
    const cur = parsed.data.current || {};
    const tierName =
      cur.tier && cur.tier.name ? cur.tier.name : 'Unranked';
    const peakName =
      parsed.data.peak && parsed.data.peak.tier && parsed.data.peak.tier.name
        ? parsed.data.peak.tier.name
        : '';

    return {
      configured: true,
      riotId: riotId,
      rank: tierName,
      rr: typeof cur.rr === 'number' ? cur.rr : 0,
      lastChange:
        typeof cur.last_change === 'number' ? cur.last_change : null,
      peak: peakName,
      note: tierName === 'Unranked' && peakName ? 'Peak: ' + peakName : ''
    };
  }

  let reason = 'HTTP ' + resp.status;
  if (resp.status === 401 || resp.status === 403) {
    reason = 'Invalid API Key (401)';
  } else if (resp.status === 404) {
    reason = 'Account/Region Not Found (404)';
  } else if (resp.status === 429) {
    reason = 'Rate Limited (429)';
  } else if (resp.status === 408) {
    reason = 'Riot Upstream Timeout';
  } else if (
    parsed &&
    parsed.errors &&
    parsed.errors[0] &&
    parsed.errors[0].message
  ) {
    reason = parsed.errors[0].message;
  }

  return {
    configured: true,
    riotId: riotId,
    rank: 'Rank Unavailable',
    rr: 0,
    peak: '',
    note: reason
  };
}

async function refreshAllStats() {
  const weatherUrl =
    'https://api.open-meteo.com/v1/forecast?latitude=' +
    LAT +
    '&longitude=' +
    LON +
    '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m' +
    '&daily=sunrise,sunset&timezone=auto&forecast_days=1';

  const aqiUrl =
    'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' +
    LAT +
    '&longitude=' +
    LON +
    '&current=us_aqi,pm2_5';

  const fxUrl = 'https://open.er-api.com/v6/latest/USD';
  const cryptoUrl =
    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,pax-gold&vs_currencies=usd,inr&include_24hr_change=true';
  const goldUrl = 'https://api.gold-api.com/price/XAU';

  const results = await Promise.all([
    fetchJson(weatherUrl, 5000),
    fetchJson(aqiUrl, 5000),
    fetchJson(fxUrl, 5000),
    fetchJson(cryptoUrl, 5000),
    fetchJson(goldUrl, 4500),
    fetchValorantRank(),
    fetchTopSteamGame(),
    fetchLiveGamingNews()
  ]);

  const weather = results[0];
  const aqi = results[1];
  const fx = results[2];
  const crypto = results[3];
  const goldSpot = results[4];
  const valorant = results[5];
  const steamTop = results[6];
  const liveNews = results[7];

  const prev = cachedPayload || {};

  const usdInr =
    fx && fx.rates && typeof fx.rates.INR === 'number'
      ? Math.round(fx.rates.INR * 100) / 100
      : prev.fx
      ? prev.fx.usdInr
      : 84.85;

  let goldUsdOz = null;
  if (goldSpot && typeof goldSpot.price === 'number' && goldSpot.price > 500) {
    goldUsdOz = Math.round(goldSpot.price * 100) / 100;
  } else if (
    crypto &&
    crypto['pax-gold'] &&
    typeof crypto['pax-gold'].usd === 'number'
  ) {
    goldUsdOz = Math.round(crypto['pax-gold'].usd * 100) / 100;
  } else if (prev.gold && prev.gold.usdOz) {
    goldUsdOz = prev.gold.usdOz;
  }

  const goldInr10g =
    goldUsdOz && usdInr
      ? Math.round((goldUsdOz / 31.1034768) * 10 * usdInr)
      : prev.gold
      ? prev.gold.inr10g
      : null;

  let btcBlock = prev.btc || null;
  if (crypto && crypto.bitcoin && typeof crypto.bitcoin.usd === 'number') {
    const btcUsd = Math.round(crypto.bitcoin.usd);
    const btcInr =
      typeof crypto.bitcoin.inr === 'number'
        ? Math.round(crypto.bitcoin.inr)
        : Math.round(btcUsd * usdInr);
    btcBlock = {
      usd: btcUsd,
      inr: btcInr,
      change24h: Math.round((crypto.bitcoin.usd_24h_change || 0) * 10) / 10
    };
  }

  let sunBlock = prev.sun || null;
  if (
    weather &&
    weather.daily &&
    weather.daily.sunrise &&
    weather.daily.sunrise[0] &&
    weather.daily.sunset &&
    weather.daily.sunset[0]
  ) {
    sunBlock = {
      sunrise: formatIsoClock12(weather.daily.sunrise[0]),
      sunset: formatIsoClock12(weather.daily.sunset[0])
    };
  }

  const headlines =
    liveNews && liveNews.length > 0
      ? liveNews
      : prev.news || [
          {
            title: 'Counter-Strike 2 & Valorant lead global PC esports viewership',
            source: 'Esports Wire',
            age: 'LIVE'
          }
        ];

  const nextPayload = {
    updatedAt: Date.now(),
    city: CITY_LABEL,
    weather:
      weather && weather.current
        ? {
            tempC: Math.round(weather.current.temperature_2m * 10) / 10,
            feelsC: Math.round(weather.current.apparent_temperature * 10) / 10,
            windKmh: Math.round(weather.current.wind_speed_10m),
            condition: getWeatherText(weather.current.weather_code)
          }
        : prev.weather || null,
    air:
      aqi && aqi.current
        ? {
            usAqi: Math.round(aqi.current.us_aqi),
            pm25: Math.round(aqi.current.pm2_5 * 10) / 10,
            label: getAqiCategory(aqi.current.us_aqi)
          }
        : prev.air || null,
    sun: sunBlock,
    fx: {
      usdInr: usdInr,
      inrPer100Usd: Math.round(usdInr * 100)
    },
    btc: btcBlock,
    gold: goldUsdOz
      ? {
          usdOz: goldUsdOz,
          inr10g: goldInr10g
        }
      : prev.gold || null,
    valorant: valorant || prev.valorant || null,
    steam: steamTop || prev.steam || null,
    news: headlines
  };

  cachedPayload = nextPayload;
  lastFetchTime = Date.now();
  return nextPayload;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const now = Date.now();
  if (cachedPayload && now - lastFetchTime < CACHE_TTL_MS) {
    res.statusCode = 200;
    res.end(JSON.stringify(cachedPayload));
    return;
  }

  if (!inFlightPromise) {
    inFlightPromise = refreshAllStats().finally(function () {
      inFlightPromise = null;
    });
  }

  try {
    const data = await inFlightPromise;
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 200;
    res.end(JSON.stringify(cachedPayload || { error: 'Upstream unavailable' }));
  }
};