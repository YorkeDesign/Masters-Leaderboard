# Data Pipeline Research

## Recommended Approach: Masters.com Public JSON Feeds

After evaluating 7+ data sources, the Masters.com public JSON feeds are the best option for a personal dashboard:

### Primary Endpoints (2026)
- Leaderboard: `https://www.masters.com/en_US/scores/feeds/2026/scores.json`
- Player Track (hole-by-hole): `https://www.masters.com/en_US/scores/feeds/2026/track/{playerId}.json`
- Player Meta: `https://www.masters.com/en_US/cms/feeds/players/2026/players.json`

### Why This Source
- Free, no API key required
- Real-time updates during the tournament (same data powering the official site)
- Hole-by-hole scoring data available via track endpoint
- Comprehensive player metadata

### CORS Limitation
Browser cannot fetch masters.com directly due to CORS. Solution: lightweight server-side proxy (Cloudflare Worker or Node.js express server).

### Alternatives Evaluated
| Source | Hole-by-hole | Free | Real-time | Verdict |
|--------|-------------|------|-----------|---------|
| Masters.com feeds | Yes | Yes | Yes | **Best choice** |
| DataGolf API | Yes | No (paid) | Yes | Good but costs money |
| ESPN | No public API | N/A | N/A | Would require scraping |
| SportsDataIO | Yes | No (paid) | Yes | Overkill for personal use |
| PGA Tour feeds | Limited | Yes | Partial | Doesn't cover Masters specifically |

### Limitations
- Feeds only active during tournament week (typically Thu-Sun of Masters week)
- URL pattern may change year to year (update year in config)
- Rate limiting unknown — keep polling interval reasonable (30-60s)
- No guaranteed SLA — it's unofficial public data
