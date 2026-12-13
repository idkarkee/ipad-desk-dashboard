const https = require('https');

// ============================================================
// USER CONFIGURATION (Set in Vercel Environment Variables)
// ============================================================
const LAT = Number(process.env.LAT || 26.9124);
const LON = Number(process.env.LON || 75.7873);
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
  const timeoutMs = opts.timeout || 5500;
  const headers = Object.assign(
    {
      'User-Agent': 'Mozilla/5.0 (compatible; iPadDeskConsole/3.1)',
      'Accept': 'application/json, application/rss+xml, application/atom+xml, text/xml;q=0.9, */*;q=0.8'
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
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        fetchDetailed(nextUrl, opts).then(resolve);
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

function cleanText(str) {
  if (!str) return '';
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;|&#038;/g, '&')
    .replace(/&quot;|&ldquo;|&rdquo;|&#8220;|&#8221;/g, '"')
    .replace(/&#039;|&apos;|&lsquo;|&rsquo;|&#8216;|&#8217;/g, "'")
    .replace(/&ndash;|&mdash;|&#8211;|&#8212;/g, '-')
    .replace(/&hellip;|&#8230;/g, '...')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, function (_, dec) {
      const code = parseInt(dec, 10);
      return code > 31 && code < 65535 ? String.fromCharCode(code) : ' ';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, hex) {
      const code = parseInt(hex, 16);
      return code > 31 && code < 65535 ? String.fromCharCode(code) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateSmart(str, maxLen) {
  if (!str) return '';
  if (str.length <= maxLen) return str;
  const cut = str.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + '...';
}

function formatRelativeAge(pubMs, nowMs) {
  if (!pubMs || isNaN(pubMs)) return 'LIVE';
  const diffMin = Math.max(1, Math.floor((nowMs - pubMs) / 60000));
  if (diffMin < 60) return diffMin + 'M AGO';
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr + 'H AGO';
  const diffDay = Math.floor(diffHr / 24);
  return diffDay + 'D AGO';
}

function buildFallbackBrief(title, source, fallbackContext, maxLen) {
  return truncateSmart(
    fallbackContext + ' Reported via ' + source + ' — use PREV/NEXT BRIEF to cycle additional live reports in this feed.',
    maxLen
  );
}

function parseFeedItems(xmlText, defaultSource, nowMs, fallbackContext) {
  if (!xmlText) return [];
  const items = [];
  const entryRegex = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi;
  let match;

  while ((match = entryRegex.exec(xmlText)) !== null && items.length < 10) {
    const block = match[0];
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(block);
    const descMatch =
      /<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i.exec(block) ||
      /<description[^>]*>([\s\S]*?)<\/description>/i.exec(block) ||
      /<summary[^>]*>([\s\S]*?)<\/summary>/i.exec(block) ||
      /<content[^>]*>([\s\S]*?)<\/content>/i.exec(block);
    const dateMatch =
      /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i.exec(block) ||
      /<updated[^>]*>([\s\S]*?)<\/updated>/i.exec(block) ||
      /<published[^>]*>([\s\S]*?)<\/published>/i.exec(block);
    const sourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(block);
    const linkMatch =
      /<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i.exec(block) ||
      /<link[^>]*>([\s\S]*?)<\/link>/i.exec(block);

    if (titleMatch && titleMatch[1]) {
      let rawTitle = cleanText(titleMatch[1]);
      let itemSource = sourceMatch && sourceMatch[1] ? cleanText(sourceMatch[1]) : defaultSource;
      const itemLink = linkMatch && linkMatch[1] ? cleanText(linkMatch[1]) : '';

      const dashIdx = rawTitle.lastIndexOf(' - ');
      if (dashIdx > 18 && rawTitle.length - dashIdx < 42) {
        if (!sourceMatch) {
          itemSource = rawTitle.slice(dashIdx + 3).trim();
        }
        rawTitle = rawTitle.slice(0, dashIdx).trim();
      }

      if (rawTitle && rawTitle.length > 12) {
        let rawDesc = descMatch && descMatch[1] ? cleanText(descMatch[1]) : '';
        if (
          rawDesc.toLowerCase().indexOf(rawTitle.toLowerCase().slice(0, 28)) === 0 &&
          rawDesc.length <= rawTitle.length + itemSource.length + 12
        ) {
          rawDesc = '';
        }

        const brief =
          rawDesc && rawDesc.length >= 28
            ? truncateSmart(rawDesc, 148)
            : buildFallbackBrief(rawTitle, itemSource, fallbackContext, 148);

        const fullBrief =
          rawDesc && rawDesc.length >= 28
            ? truncateSmart(rawDesc, 760)
            : buildFallbackBrief(rawTitle, itemSource, fallbackContext, 420);

        const pubMs = dateMatch && dateMatch[1] ? Date.parse(dateMatch[1].trim()) : 0;
        items.push({
          title: truncateSmart(rawTitle, 92),
          fullTitle: truncateSmart(rawTitle, 220),
          brief: brief,
          fullBrief: fullBrief,
          link: itemLink,
          source: itemSource || defaultSource,
          pubMs: isNaN(pubMs) ? 0 : pubMs,
          age: formatRelativeAge(pubMs, nowMs)
        });
      }
    }
  }
  return items;
}

function dedupeAndSort(list, limit) {
  const seen = {};
  const out = [];
  list.sort(function (a, b) {
    return (b.pubMs || 0) - (a.pubMs || 0);
  });
  for (let i = 0; i < list.length; i++) {
    const key = list[i].title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
    if (key && !seen[key]) {
      seen[key] = true;
      out.push(list[i]);
    }
    if (out.length >= limit) break;
  }
  return out;
}

// ============================================================
// GROUP 01: TECH AROUND WORLD (TECH UPDATES, GIVEAWAYS, HACKERS)
// ============================================================
async function fetchTechUpdates(nowMs) {
  const feeds = [
    { url: 'https://www.technologyreview.com/feed/', label: 'MIT Tech Review' },
    { url: 'https://feeds.arstechnica.com/arstechnica/technology-lab', label: 'Ars Technica' },
    { url: 'https://spectrum.ieee.org/feeds/feed.rss', label: 'IEEE Spectrum' },
    { url: 'https://www.theverge.com/rss/index.xml', label: 'The Verge' }
  ];
  const xmls = await Promise.all(
    feeds.map(function (f) {
      return fetchUrl(f.url, { timeout: 4500 });
    })
  );
  let merged = [];
  for (let i = 0; i < feeds.length; i++) {
    merged = merged.concat(
      parseFeedItems(
        xmls[i],
        feeds[i].label,
        nowMs,
        'Global technology breakthrough, research finding, invention, or major platform update.'
      )
    );
  }
  return dedupeAndSort(merged, 16);
}

async function fetchUniversalGiveaways(nowMs) {
  const gpUrl = 'https://www.gamerpower.com/api/giveaways?sort-by=date';
  const rssFeeds = [
    {
      url: 'https://www.reddit.com/r/FreeGameFindings/new/.rss',
      label: 'FreeGameFindings',
      tag: 'GAME / KEY',
      ctx: 'Limited-time digital game, software key, or beta access claimable free.'
    },
    {
      url: 'https://www.reddit.com/r/freestuff/new/.rss',
      label: 'FreeStuff Wire',
      tag: 'PHYSICAL / FREE',
      ctx: 'Public physical sample, free item, or zero-cost promo offer.'
    },
    {
      url: 'https://news.google.com/rss/search?q=free+giveaway+OR+free+cloud+credits+OR+free+AI+pro+OR+crypto+airdrop+claim&hl=en-US&gl=US&ceid=US:en',
      label: 'Tech & Cloud Perks',
      tag: 'TECH / CLOUD / AI',
      ctx: 'Open giveaway, cloud/server credits, AI tool perk, or crypto claim.'
    }
  ];

  const results = await Promise.all([
    fetchJson(gpUrl, { timeout: 4500 }),
    fetchUrl(rssFeeds[0].url, { timeout: 4500 }),
    fetchUrl(rssFeeds[1].url, { timeout: 4500 }),
    fetchUrl(rssFeeds[2].url, { timeout: 4500 })
  ]);

  const gpData = results[0];
  let merged = [];

  if (Array.isArray(gpData)) {
    for (let i = 0; i < Math.min(8, gpData.length); i++) {
      const g = gpData[i];
      if (g && g.title) {
        const pubMs = g.published_date ? Date.parse(g.published_date) : nowMs;
        const worthStr = g.worth && g.worth !== 'N/A' ? 'Original Value: ' + g.worth + '. ' : '';
        const platStr = g.platforms ? 'Platforms: ' + g.platforms + '. ' : '';
        const endStr = g.end_date && g.end_date !== 'N/A' ? 'Ends: ' + g.end_date + '. ' : '';
        const descClean = cleanText(g.description || '');
        const instrClean = cleanText(g.instructions || '');
        const fullText =
          (descClean ? descClean + ' ' : '') +
          worthStr +
          platStr +
          endStr +
          (instrClean ? 'How to claim: ' + instrClean : '');

        merged.push({
          title: truncateSmart(cleanText(g.title), 90),
          fullTitle: cleanText(g.title),
          brief: truncateSmart(fullText || 'Claimable free digital giveaway.', 148),
          fullBrief: truncateSmart(fullText || 'Claimable free digital giveaway.', 760),
          link: g.open_giveaway_url || '',
          source: (g.platforms ? g.platforms.split(',')[0].trim() : 'GamerPower') + ' Freebie',
          tag: (g.type || 'FREE CLAIM').toUpperCase(),
          pubMs: isNaN(pubMs) ? nowMs : pubMs,
          age: formatRelativeAge(pubMs, nowMs)
        });
      }
    }
  }

  for (let j = 0; j < rssFeeds.length; j++) {
    const parsed = parseFeedItems(
      results[j + 1],
      rssFeeds[j].label,
      nowMs,
      rssFeeds[j].ctx
    );
    for (let k = 0; k < parsed.length; k++) {
      parsed[k].tag = rssFeeds[j].tag;
    }
    merged = merged.concat(parsed);
  }

  return dedupeAndSort(merged, 18);
}

async function fetchHackersStats(nowMs) {
  const kevMirrorUrl =
    'https://raw.githubusercontent.com/cisagov/kev-data/refs/heads/develop/known_exploited_vulnerabilities.json';
  const secFeeds = [
    {
      url: 'https://feeds.feedburner.com/TheHackersNews',
      label: 'The Hacker News',
      tag: 'BREACH / INTEL',
      ctx: 'Active cyberattack campaign, breach report, or threat actor update.'
    },
    {
      url: 'https://www.bleepingcomputer.com/feed/',
      label: 'BleepingComputer',
      tag: 'MALWARE / OPS',
      ctx: 'Real-time ransomware, zero-day exploit, or security incident briefing.'
    },
    {
      url: 'https://news.google.com/rss/search?q=open+source+pentesting+OR+cybersecurity+tool+release+github+hacking&hl=en-US&gl=US&ceid=US:en',
      label: 'SecTools Wire',
      tag: 'OSS TOOL / KIT',
      ctx: 'Open-source offensive/defensive security framework or tool release.'
    }
  ];

  const results = await Promise.all([
    fetchJson(kevMirrorUrl, { timeout: 4500 }),
    fetchUrl(secFeeds[0].url, { timeout: 4500 }),
    fetchUrl(secFeeds[1].url, { timeout: 4500 }),
    fetchUrl(secFeeds[2].url, { timeout: 4500 })
  ]);

  let merged = [];
  const kev = results[0];
  if (kev && Array.isArray(kev.vulnerabilities) && kev.vulnerabilities.length > 0) {
    const recentKev = kev.vulnerabilities.slice(-5).reverse();
    for (let i = 0; i < recentKev.length; i++) {
      const v = recentKev[i];
      const pubMs = v.dateAdded ? Date.parse(v.dateAdded) : nowMs;
      const fullTitle = v.cveID + ': ' + (v.vulnerabilityName || v.product);
      const detailedDesc =
        (v.shortDescription ||
          'Actively exploited vulnerability affecting ' + v.vendorProject + ' ' + v.product + '.') +
        (v.requiredAction ? ' Required Action: ' + v.requiredAction : '') +
        (v.dueDate ? ' (Remediation Due: ' + v.dueDate + ')' : '');

      merged.push({
        title: truncateSmart(fullTitle, 90),
        fullTitle: fullTitle,
        brief: truncateSmart(detailedDesc, 148),
        fullBrief: truncateSmart(detailedDesc, 760),
        link: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
        source: 'CISA KEV (' + (v.vendorProject || 'Active') + ')',
        tag: 'ACTIVE EXPLOIT',
        pubMs: isNaN(pubMs) ? nowMs : pubMs,
        age: formatRelativeAge(pubMs, nowMs)
      });
    }
  }

  for (let j = 0; j < secFeeds.length; j++) {
    const parsed = parseFeedItems(
      results[j + 1],
      secFeeds[j].label,
      nowMs,
      secFeeds[j].ctx
    );
    for (let k = 0; k < parsed.length; k++) {
      parsed[k].tag = secFeeds[j].tag;
    }
    merged = merged.concat(parsed);
  }

  return dedupeAndSort(merged, 18);
}

// ============================================================
// GROUP 03: IRL ALERTS (CRIME/MAN-MADE, NATURAL DISASTERS, GOV)
// ============================================================
async function fetchCrimeAndManMadeAlerts(nowMs) {
  const queries = {
    jaipur:
      'https://news.google.com/rss/search?q=Jaipur+(crime+OR+arrest+OR+fire+OR+accident+OR+blast+OR+collapse+OR+police)&hl=en-IN&gl=IN&ceid=IN:en',
    india:
      'https://news.google.com/rss/search?q=India+(major+crime+OR+industrial+fire+OR+train+accident+OR+blast+OR+man-made+disaster)&hl=en-IN&gl=IN&ceid=IN:en',
    asia:
      'https://news.google.com/rss/search?q=Asia+(industrial+disaster+OR+explosion+OR+major+accident+OR+security+incident)&hl=en-US&gl=US&ceid=US:en',
    world:
      'https://news.google.com/rss/search?q=world+(industrial+disaster+OR+chemical+spill+OR+major+fire+OR+infrastructure+collapse)&hl=en-US&gl=US&ceid=US:en'
  };

  const results = await Promise.all([
    fetchUrl(queries.jaipur, { timeout: 4500 }),
    fetchUrl(queries.india, { timeout: 4500 }),
    fetchUrl(queries.asia, { timeout: 4500 }),
    fetchUrl(queries.world, { timeout: 4500 })
  ]);

  return {
    jaipur: dedupeAndSort(
      parseFeedItems(
        results[0],
        'Jaipur Alert',
        nowMs,
        'Local Jaipur law-enforcement, fire, or civic man-made incident report.'
      ),
      8
    ),
    india: dedupeAndSort(
      parseFeedItems(
        results[1],
        'India Incident',
        nowMs,
        'National crime, transport, or industrial man-made incident across India.'
      ),
      8
    ),
    asia: dedupeAndSort(
      parseFeedItems(
        results[2],
        'Asia Alert',
        nowMs,
        'Regional Asian industrial, transport, or public safety incident update.'
      ),
      8
    ),
    world: dedupeAndSort(
      parseFeedItems(
        results[3],
        'Global Alert',
        nowMs,
        'International man-made disaster, infrastructure failure, or safety alert.'
      ),
      8
    )
  };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyGeoRegion(lat, lon, text) {
  const t = (text || '').toLowerCase();
  if (
    (typeof lat === 'number' && typeof lon === 'number' && haversineKm(LAT, LON, lat, lon) <= 380) ||
    t.indexOf('jaipur') !== -1 ||
    t.indexOf('rajasthan') !== -1
  ) {
    return 'jaipur';
  }
  if (
    (typeof lat === 'number' && typeof lon === 'number' && lat >= 6 && lat <= 37 && lon >= 68 && lon <= 98) ||
    t.indexOf('india') !== -1 ||
    t.indexOf('delhi') !== -1 ||
    t.indexOf('mumbai') !== -1 ||
    t.indexOf('gujarat') !== -1 ||
    t.indexOf('uttarakhand') !== -1 ||
    t.indexOf('himachal') !== -1
  ) {
    return 'india';
  }
  if (
    (typeof lat === 'number' && typeof lon === 'number' && lat >= -10 && lat <= 55 && lon >= 26 && lon <= 150) ||
    t.indexOf('japan') !== -1 ||
    t.indexOf('indonesia') !== -1 ||
    t.indexOf('philippines') !== -1 ||
    t.indexOf('taiwan') !== -1 ||
    t.indexOf('china') !== -1 ||
    t.indexOf('nepal') !== -1 ||
    t.indexOf('bangladesh') !== -1 ||
    t.indexOf('thailand') !== -1 ||
    t.indexOf('vietnam') !== -1 ||
    t.indexOf('pakistan') !== -1
  ) {
    return 'asia';
  }
  return 'world';
}

async function fetchNaturalDisasters(nowMs) {
  const usgsUrl = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
  const gdacsUrl = 'https://www.gdacs.org/xml/rss.xml';
  const jaipurDisasterUrl =
    'https://news.google.com/rss/search?q=(Jaipur+OR+Rajasthan)+(earthquake+OR+flood+OR+cyclone+OR+heatwave+OR+storm+OR+landslide)&hl=en-IN&gl=IN&ceid=IN:en';
  const indiaDisasterUrl =
    'https://news.google.com/rss/search?q=India+(earthquake+OR+cyclone+OR+flood+OR+landslide+OR+IMD+red+alert)&hl=en-IN&gl=IN&ceid=IN:en';

  const results = await Promise.all([
    fetchJson(usgsUrl, { timeout: 4500 }),
    fetchUrl(gdacsUrl, { timeout: 4500 }),
    fetchUrl(jaipurDisasterUrl, { timeout: 4500 }),
    fetchUrl(indiaDisasterUrl, { timeout: 4500 })
  ]);

  const buckets = { jaipur: [], india: [], asia: [], world: [] };

  const jNews = parseFeedItems(
    results[2],
    'Jaipur Hazard',
    nowMs,
    'Local meteorological or natural hazard advisory for Jaipur and Rajasthan.'
  );
  for (let i = 0; i < jNews.length; i++) {
    jNews[i].regionLabel = 'JAIPUR';
    buckets.jaipur.push(jNews[i]);
  }

  const iNews = parseFeedItems(
    results[3],
    'India Disaster',
    nowMs,
    'National natural hazard, cyclone, flood, or severe weather warning in India.'
  );
  for (let i = 0; i < iNews.length; i++) {
    iNews[i].regionLabel = 'INDIA';
    buckets.india.push(iNews[i]);
  }

  const usgs = results[0];
  if (usgs && Array.isArray(usgs.features)) {
    for (let i = 0; i < Math.min(25, usgs.features.length); i++) {
      const f = usgs.features[i];
      if (!f || !f.properties || !f.geometry) continue;
      const mag = typeof f.properties.mag === 'number' ? f.properties.mag.toFixed(1) : '?';
      const place = f.properties.place || 'Unknown region';
      const coords = f.geometry.coordinates || [];
      const lon = coords[0];
      const lat = coords[1];
      const depth = typeof coords[2] === 'number' ? Math.round(coords[2]) + ' km' : 'N/A';
      const tsunamiTxt = f.properties.tsunami === 1 ? 'Tsunami Advisory Issued.' : 'No Tsunami Warning.';
      const coordTxt =
        typeof lat === 'number' && typeof lon === 'number'
          ? ' Coordinates: ' + lat.toFixed(2) + ', ' + lon.toFixed(2) + '.'
          : '';
      const pubMs = f.properties.time || nowMs;
      const region = classifyGeoRegion(lat, lon, place);
      const fullTitle = 'M' + mag + ' Earthquake - ' + place;
      const fullDetail =
        'USGS real-time seismic telemetry recorded a magnitude ' +
        mag +
        ' earthquake at a depth of ' +
        depth +
        ' near ' +
        place +
        '. ' +
        tsunamiTxt +
        coordTxt;

      buckets[region].push({
        title: truncateSmart(fullTitle, 90),
        fullTitle: fullTitle,
        brief: truncateSmart(fullDetail, 148),
        fullBrief: fullDetail,
        link: f.properties.url || 'https://earthquake.usgs.gov/',
        source: 'USGS Seismic',
        regionLabel: region === 'world' ? 'WORLDWIDE' : region.toUpperCase(),
        pubMs: pubMs,
        age: formatRelativeAge(pubMs, nowMs)
      });
    }
  }

  const gdacsItems = parseFeedItems(
    results[1],
    'GDACS Alert',
    nowMs,
    'UN/EC Global Disaster Alert and Coordination System hazard bulletin.'
  );
  for (let i = 0; i < gdacsItems.length; i++) {
    const item = gdacsItems[i];
    const reg = classifyGeoRegion(null, null, item.title + ' ' + item.brief);
    item.regionLabel = reg === 'world' ? 'WORLDWIDE' : reg.toUpperCase();
    buckets[reg].push(item);
  }

  return {
    jaipur: dedupeAndSort(buckets.jaipur, 6),
    india: dedupeAndSort(buckets.india, 8),
    asia: dedupeAndSort(buckets.asia, 8),
    world: dedupeAndSort(buckets.world, 10)
  };
}

async function fetchWorldGovActions(nowMs) {
  const govFeeds = [
    {
      url: 'https://news.google.com/rss/search?q=(government+OR+prime+minister+OR+president+OR+ministry+OR+parliament)+(policy+OR+sanctions+OR+treaty+OR+decree+OR+summit+OR+statement)&hl=en-US&gl=US&ceid=US:en',
      label: 'Gov Policy Wire'
    },
    {
      url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
      label: 'BBC World'
    },
    {
      url: 'https://reliefweb.int/updates/rss.xml',
      label: 'UN ReliefWeb'
    }
  ];

  const xmls = await Promise.all(
    govFeeds.map(function (f) {
      return fetchUrl(f.url, { timeout: 4500 });
    })
  );

  const excludeRegex =
    /\b(indigenous|tribal|first nations|aboriginal|native tribe|adivasi|panchayat|ward councillor|municipal corporator|zoning board|school board)\b/i;

  let merged = [];
  for (let i = 0; i < govFeeds.length; i++) {
    const parsed = parseFeedItems(
      xmls[i],
      govFeeds[i].label,
      nowMs,
      'Official national or international government policy action, decree, or diplomatic statement.'
    );
    for (let j = 0; j < parsed.length; j++) {
      const combinedText = parsed[j].title + ' ' + parsed[j].brief;
      if (!excludeRegex.test(combinedText)) {
        merged.push(parsed[j]);
      }
    }
  }

  return dedupeAndSort(merged, 16);
}

// ============================================================
// GROUP 04: GAMING (VALORANT, STEAM, LIVE GAMING BRIEFINGS)
// ============================================================
async function fetchLiveGamingNews(nowMs) {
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
    combined = combined.concat(
      parseFeedItems(
        rawXmlList[i],
        feeds[i].label,
        nowMs,
        'Global video game release, esports tournament result, or studio update.'
      )
    );
  }

  return dedupeAndSort(combined, 18);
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
    const tierName = cur.tier && cur.tier.name ? cur.tier.name : 'Unranked';
    const peakName =
      parsed.data.peak && parsed.data.peak.tier && parsed.data.peak.tier.name
        ? parsed.data.peak.tier.name
        : '';

    return {
      configured: true,
      riotId: riotId,
      rank: tierName,
      rr: typeof cur.rr === 'number' ? cur.rr : 0,
      lastChange: typeof cur.last_change === 'number' ? cur.last_change : null,
      peak: peakName,
      note: tierName === 'Unranked' && peakName ? 'Peak: ' + peakName : ''
    };
  }

  let reason = 'HTTP ' + resp.status;
  if (resp.status === 401 || resp.status === 403) reason = 'Invalid API Key (401)';
  else if (resp.status === 404) reason = 'Account/Region Not Found (404)';
  else if (resp.status === 429) reason = 'Rate Limited (429)';
  else if (resp.status === 408) reason = 'Riot Upstream Timeout';
  else if (parsed && parsed.errors && parsed.errors[0] && parsed.errors[0].message) {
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
  const nowMs = Date.now();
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

  const results = await Promise.all([
    fetchJson(weatherUrl, 5000),
    fetchJson(aqiUrl, 5000),
    fetchTechUpdates(nowMs),
    fetchUniversalGiveaways(nowMs),
    fetchHackersStats(nowMs),
    fetchCrimeAndManMadeAlerts(nowMs),
    fetchNaturalDisasters(nowMs),
    fetchWorldGovActions(nowMs),
    fetchValorantRank(),
    fetchTopSteamGame(),
    fetchLiveGamingNews(nowMs)
  ]);

  const weather = results[0];
  const aqi = results[1];
  const techUpdates = results[2];
  const giveaways = results[3];
  const hackersStats = results[4];
  const crimeBuckets = results[5];
  const disasterBuckets = results[6];
  const govUpdates = results[7];
  const valorant = results[8];
  const steamTop = results[9];
  const gamingNews = results[10];

  const prev = cachedPayload || {};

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

  const nextPayload = {
    updatedAt: nowMs,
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
    tech: {
      updates: techUpdates.length > 0 ? techUpdates : (prev.tech && prev.tech.updates) || [],
      giveaways: giveaways.length > 0 ? giveaways : (prev.tech && prev.tech.giveaways) || [],
      hackers: hackersStats.length > 0 ? hackersStats : (prev.tech && prev.tech.hackers) || []
    },
    irl: {
      crime: crimeBuckets,
      disasters: disasterBuckets,
      gov: govUpdates.length > 0 ? govUpdates : (prev.irl && prev.irl.gov) || []
    },
    valorant: valorant || prev.valorant || null,
    steam: steamTop || prev.steam || null,
    news:
      gamingNews && gamingNews.length > 0
        ? gamingNews
        : prev.news || [
            {
              title: 'Counter-Strike 2 & Valorant lead global PC esports viewership',
              fullTitle: 'Counter-Strike 2 & Valorant lead global PC esports viewership',
              brief: 'Competitive tactical shooters continue to top daily concurrent player charts worldwide.',
              fullBrief: 'Competitive tactical shooters continue to top daily concurrent player charts worldwide.',
              source: 'Esports Wire',
              age: 'LIVE'
            }
          ]
  };

  cachedPayload = nextPayload;
  lastFetchTime = nowMs;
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