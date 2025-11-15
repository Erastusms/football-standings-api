# Football Standings API

API untuk mendapatkan klasemen sepak bola dari berbagai liga dengan sistem caching menggunakan PostgreSQL.

## 🚀 Features

- ✅ Clean Architecture dengan separation of concerns
- ✅ PostgreSQL caching untuk performa optimal
- ✅ Reusable service layer
- ✅ Environment variables untuk sensitive data
- ✅ Error handling yang comprehensive
- ✅ RESTful API design
- ✅ Support multiple leagues (Serie A, Ligue 1, Premier League, dll)
- ✅ Auto-refresh cache setelah durasi tertentu
- ✅ Fallback ke stale cache jika external API down

## 📋 Prerequisites

- Node.js >= 14.x
- PostgreSQL >= 12.x
- npm atau yarn

## 🛠️ Installation

### 1. Clone atau setup project

```bash
# Install dependencies
npm install
```

### 2. Setup Environment Variables

Salin file `.env.example` ke `.env`:

```bash
cp .env.example .env
```

Edit `.env` dengan konfigurasi Anda:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=football_standings
DB_USER=postgres
DB_PASSWORD=your_password

# External API Configuration
EXTERNAL_API_URL=http://football-standings-api-pqotco6hc-azharimm.vercel.app

# Cache Configuration (in hours)
CACHE_DURATION=24
```

### 3. Setup Database

Buat database PostgreSQL:

```sql
CREATE DATABASE football_standings;
```

Jalankan migration untuk membuat tables:

```bash
npm run migrate
```

### 4. Start Server

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

## 📚 API Endpoints

### 1. Health Check

```http
GET /api/health
```

**Response:**

```json
{
  "success": true,
  "message": "API is running",
  "data": {
    "status": "OK",
    "timestamp": "2025-11-15T10:55:15.170Z",
    "uptime": 123.45
  }
}
```

### 2. Get Supported Leagues

```http
GET /api/leagues
```

**Response:**

```json
{
  "success": true,
  "message": "List of supported leagues retrieved successfully",
  "data": {
    "leagues": [
      {
        "code": "ita.1",
        "name": "Serie A",
        "country": "Italy"
      },
      {
        "code": "fra.1",
        "name": "Ligue 1",
        "country": "France"
      }
    ],
    "metadata": {
      "total": 5,
      "timestamp": "2025-11-15T10:55:15.170Z"
    }
  }
}
```

### 3. Get League Standings (Universal Endpoint)

```http
GET /api/standings/:leagueCode?season=2025&refresh=false
```

**Query Parameters:**

- `season` (optional): Season year, default: `2025`
- `refresh` (optional): Force refresh from external API, default: `false`

**Examples:**

```bash
# Serie A
GET /api/standings/ita.1

# Ligue 1
GET /api/standings/fra.1

# Premier League
GET /api/standings/eng.1

# La Liga
GET /api/standings/esp.1

# Bundesliga
GET /api/standings/ger.1

# Force refresh
GET /api/standings/ita.1?refresh=true
```

**Response:**

```json
{
  "success": true,
  "message": "List standings retrieved successfully",
  "data": {
    "name": "Italian Serie A",
    "abbreviation": "Serie A",
    "seasonDisplay": "2025-2026",
    "season": "2025",
    "standings": [
      {
        "team": {
          "id": "110",
          "name": "Internazionale",
          "displayName": "Internazionale",
          "abbreviation": "INT",
          "logos": [
            {
              "href": "https://a.espncdn.com/i/teamlogos/soccer/500/110.png"
            }
          ]
        },
        "note": {
          "color": "#81D6AC",
          "description": "Champions League"
        },
        "stats": [
          {
            "name": "rank",
            "value": 1
          },
          {
            "name": "gamesPlayed",
            "value": 11
          },
          {
            "name": "wins",
            "value": 8
          },
          {
            "name": "ties",
            "value": 0
          },
          {
            "name": "losses",
            "value": 3
          },
          {
            "name": "pointsFor",
            "value": 26
          },
          {
            "name": "pointsAgainst",
            "value": 12
          },
          {
            "name": "pointDifferential",
            "value": 14
          },
          {
            "name": "points",
            "value": 24
          }
        ]
      }
    ],
    "metadata": {
      "league": "Italian Serie A",
      "leagueCode": "ita.1",
      "season": "2025",
      "source": "cache",
      "warning": null,
      "timestamp": "2025-11-15T10:55:15.170Z"
    }
  }
}
```

### 4. Clear Cache

```http
DELETE /api/standings/:leagueCode/cache
```

**Example:**

```bash
DELETE /api/standings/ita.1/cache
```

**Response:**

```json
{
  "success": true,
  "message": "Cache cleared successfully for ita.1",
  "data": {
    "leagueCode": "ita.1",
    "clearedAt": "2025-11-15T10:55:15.170Z"
  }
}
```

### 5. Get Combined Standings from Multiple Leagues ⭐ NEW

```http
POST /api/standings/combined
Content-Type: application/json
```

**Request Body:**

```json
{
  "leagues": ["ita.1", "ger.1", "fra.1"],
  "showTeamsPerLeague": 5,
  "season": "2025",
  "refresh": false
}
```

**Parameters:**

- `leagues` (required): Array of league codes (1-5 leagues)
- `showTeamsPerLeague` (optional): Number of top teams to show per league (1-20), default: `5`
- `season` (optional): Season year, default: `2025`
- `refresh` (optional): Force refresh from external API, default: `false`

**Response:**

```json
{
  "success": true,
  "message": "Combined standings retrieved successfully",
  "data": {
    "seasonDisplay": "2025-2026",
    "season": "2025",
    "standings": [
      {
        "team": {
          "id": "110",
          "name": "Internazionale",
          "displayName": "Internazionale",
          "abbreviation": "INT",
          "logos": [
            {
              "href": "https://a.espncdn.com/i/teamlogos/soccer/500/110.png"
            }
          ]
        },
        "note": {
          "color": "#81D6AC",
          "description": "Champions League"
        },
        "stats": [
          { "name": "rank", "value": 1 },
          { "name": "gamesPlayed", "value": 12 },
          { "name": "wins", "value": 8 },
          { "name": "ties", "value": 3 },
          { "name": "losses", "value": 1 },
          { "name": "pointsFor", "value": 24 },
          { "name": "pointsAgainst", "value": 11 },
          { "name": "pointDifferential", "value": 13 },
          { "name": "points", "value": 27 }
        ],
        "leagueInfo": {
          "leagueCode": "ita.1",
          "leagueName": "Italian Serie A",
          "leagueAbbreviation": "Serie A"
        }
      },
      {
        "team": {
          "id": "160",
          "name": "Paris Saint-Germain",
          "displayName": "Paris Saint-Germain",
          "abbreviation": "PSG",
          "logos": [...]
        },
        "stats": [
          { "name": "rank", "value": 1 },
          { "name": "points", "value": 27 },
          { "name": "pointDifferential", "value": 13 }
        ],
        "leagueInfo": {
          "leagueCode": "fra.1",
          "leagueName": "French Ligue 1",
          "leagueAbbreviation": "Ligue 1"
        }
      },
      {
        "team": {
          "id": "131",
          "name": "Bayern Munich",
          "displayName": "Bayern Munich",
          "abbreviation": "BAY",
          "logos": [...]
        },
        "stats": [
          { "name": "rank", "value": 1 },
          { "name": "points", "value": 26 },
          { "name": "pointDifferential", "value": 15 }
        ],
        "leagueInfo": {
          "leagueCode": "ger.1",
          "leagueName": "German Bundesliga",
          "leagueAbbreviation": "Bundesliga"
        }
      }
      // ... more teams from all leagues combined and sorted
    ],
    "leaguesInfo": [
      {
        "leagueCode": "ita.1",
        "leagueName": "Italian Serie A",
        "teamsIncluded": 5,
        "source": "cache"
      },
      {
        "leagueCode": "ger.1",
        "leagueName": "German Bundesliga",
        "teamsIncluded": 5,
        "source": "cache"
      },
      {
        "leagueCode": "fra.1",
        "leagueName": "French Ligue 1",
        "teamsIncluded": 5,
        "source": "cache"
      }
    ],
    "summary": {
      "totalLeagues": 3,
      "successfulLeagues": 3,
      "failedLeagues": 0,
      "teamsPerLeague": 5,
      "totalTeams": 15
    },
    "errors": null,
    "timestamp": "2025-11-15T10:55:15.170Z"
  }
}
```

**Note:**

- All teams from different leagues are combined into a **single `standings` array**
- Teams are sorted by: **rank (ascending)** → **points (descending)** → **goal difference (descending)**
- Each team has `leagueInfo` to identify which league they belong to
- `name` and `abbreviation` at top level are removed as requested

## 🏗️ Project Structure

```
football-standings-api/
├── src/
│   ├── config/
│   │   └── database.js          # Database configuration
│   ├── controllers/
│   │   └── standings.controller.js  # Request handlers (no try-catch!)
│   ├── database/
│   │   └── migrate.js           # Database migrations
│   ├── middleware/
│   │   └── errorHandler.js      # Centralized error handling
│   ├── routes/
│   │   └── standings.routes.js  # API routes
│   ├── services/
│   │   ├── externalApi.service.js   # External API calls
│   │   └── standings.service.js     # Business logic
│   ├── utils/
│   │   ├── AppError.js          # Custom error class
│   │   ├── asyncHandler.js      # Async wrapper (eliminates try-catch)
│   │   └── response.helper.js   # Response formatting helper
│   ├── app.js                   # Express app setup
│   └── server.js                # Server entry point
├── .env                         # Environment variables (don't commit!)
├── .env.example                 # Environment template
├── package.json
└── README.md
```

## 🔄 Caching Strategy

1. **Cache Hit**: Data diambil dari database jika masih valid (< CACHE_DURATION hours)
2. **Cache Miss**: Data diambil dari external API, lalu disimpan ke database
3. **Stale Cache**: Jika external API error, gunakan stale cache dengan warning
4. **Manual Refresh**: Gunakan `?refresh=true` untuk force refresh

## 🎯 Usage Examples

### Using cURL

```bash
# Get Serie A standings
curl http://localhost:3000/api/standings/serie-a

# Force refresh
curl http://localhost:3000/api/standings/serie-a?refresh=true

# Get Ligue 1
curl http://localhost:3000/api/standings/fra.1

# Clear cache
curl -X DELETE http://localhost:3000/api/standings/ita.1/cache
```

### Using JavaScript/Fetch

```javascript
// Get Serie A standings
const response = await fetch('http://localhost:3000/api/standings/ita.1');
const data = await response.json();
console.log(data);

// Output:
// {
//   "success": true,
//   "message": "List standings retrieved successfully",
//   "data": {
//     "name": "Italian Serie A",
//     "abbreviation": "Serie A",
//     "standings": [...],
//     "metadata": {...}
//   }
// }

// Get Ligue 1 with force refresh
const freshData = await fetch(
  'http://localhost:3000/api/standings/fra.1?refresh=true'
);
const ligue1 = await freshData.json();

// Clear cache
const clearResponse = await fetch(
  'http://localhost:3000/api/standings/ita.1/cache',
  {
    method: 'DELETE',
  }
);

// Get combined standings (NEW)
const combinedResponse = await fetch(
  'http://localhost:3000/api/standings/combined',
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      leagues: ['ita.1', 'ger.1', 'fra.1'],
      showTeamsPerLeague: 5,
      season: '2025',
      refresh: false,
    }),
  }
);
const combinedData = await combinedResponse.json();
console.log(combinedData);

// Output:
// {
//   "success": true,
//   "message": "Combined standings retrieved successfully",
//   "data": {
//     "seasonDisplay": "2025-2026",
//     "season": "2025",
//     "standings": [
//       {
//         "team": { ... },
//         "stats": [ ... ],
//         "leagueInfo": {
//           "leagueCode": "ita.1",
//           "leagueName": "Italian Serie A",
//           "leagueAbbreviation": "Serie A"
//         }
//       },
//       // All teams from all leagues combined and sorted
//     ],
//     "leaguesInfo": [ ... ],
//     "summary": {
//       "totalLeagues": 3,
//       "successfulLeagues": 3,
//       "totalTeams": 15
//     }
//   }
// }
```

## 🔒 Security Features

- ✅ Helmet.js untuk security headers
- ✅ CORS configuration
- ✅ Environment variables untuk sensitive data
- ✅ Input validation dengan AppError
- ✅ SQL injection prevention (parameterized queries)
- ✅ Centralized error handling
- ✅ Response helpers untuk konsistensi

## 🎯 Code Quality Features

### **1. Centralized Error Handling**

Tidak ada try-catch berulang! Semua error di-handle otomatis oleh middleware:

```javascript
// ❌ OLD WAY - Try-catch di setiap controller
async getStandings(req, res) {
  try {
    const data = await service.getData();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// ✅ NEW WAY - Clean & simple
getStandings = asyncHandler(async (req, res) => {
  const data = await service.getData();
  return responseHelper.success(res, 'Success', data);
});
```

### **2. Response Helper**

Format response yang konsisten:

```javascript
// Success response
responseHelper.success(res, 'Data retrieved', data);

// Error response
responseHelper.error(res, 'Failed', error, 400);

// Validation error
responseHelper.validationError(res, 'Invalid input', errors);

// Not found
responseHelper.notFound(res, 'Resource not found');
```

### **3. Custom AppError**

Error handling yang lebih spesifik:

```javascript
// Throw custom errors
throw AppError.validation('Invalid league code');
throw AppError.notFound('League not found');
throw AppError.badRequest('Invalid parameters');
throw AppError.internal('Something went wrong');
```

### **4. Async Handler Wrapper**

Otomatis catch error tanpa try-catch:

```javascript
// Wrap semua async controller
const myController = asyncHandler(async (req, res) => {
  // Jika ada error, otomatis di-catch dan di-handle
  const data = await service.fetchData();
  return responseHelper.success(res, 'Success', data);
});
```

## 📊 Database Schema

### leagues

- `id`: Primary key
- `code`: Unique league code (e.g., 'ita.1')
- `name`: League name
- `abbreviation`: Short name
- `season`: Season year
- `season_display`: Display format
- `created_at`, `updated_at`: Timestamps

### standings

- `id`: Primary key
- `league_id`: Foreign key to leagues
- `team_id`: Team identifier
- `team_name`: Team name
- `rank`: Current position
- `games_played`, `wins`, `draws`, `losses`: Statistics
- `goals_for`, `goals_against`, `goal_difference`: Goal stats
- `points`: Total points
- `note_color`, `note_description`: Qualification notes
- `created_at`, `updated_at`: Timestamps

### cache_metadata

- `id`: Primary key
- `league_code`: League code
- `season`: Season year
- `last_fetched`: Last update time
- `cache_duration_hours`: Cache validity period

## 🧪 Testing

```bash
# Test health check
curl http://localhost:3000/api/health

# Test leagues list
curl http://localhost:3000/api/leagues

# Test Serie A endpoint
curl http://localhost:3000/api/standings/ita.1

# Test Ligue 1 endpoint
curl http://localhost:3000/api/standings/fra.1

# Test with refresh
curl http://localhost:3000/api/standings/ita.1?refresh=true

# Clear cache
curl -X DELETE http://localhost:3000/api/standings/ita.1/cache

# Test combined standings (NEW)
curl -X POST http://localhost:3000/api/standings/combined \
  -H "Content-Type: application/json" \
  -d '{
    "leagues": ["ita.1", "ger.1", "fra.1"],
    "showTeamsPerLeague": 5,
    "season": "2025"
  }'

# Combined with only top 3 teams
curl -X POST http://localhost:3000/api/standings/combined \
  -H "Content-Type: application/json" \
  -d '{
    "leagues": ["eng.1", "esp.1"],
    "showTeamsPerLeague": 3,
    "season": "2025"
  }'
```

## 🚀 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000
DB_HOST=your-production-db-host
DB_NAME=your-production-db-name
DB_USER=your-production-db-user
DB_PASSWORD=your-production-db-password
ALLOWED_ORIGINS=https://yourdomain.com
CACHE_DURATION=24
```

### PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start src/server.js --name football-api

# Monitor
pm2 monit

# Logs
pm2 logs football-api
```

## 📝 Notes

- Cache duration default adalah 24 jam, bisa diubah di `.env`
- External API URL bisa diganti sesuai kebutuhan
- Support multiple leagues dengan league code yang berbeda
- Fallback mechanism jika external API down

## 🤝 Contributing

Jika ingin menambahkan fitur atau memperbaiki bug:

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

ISC

## 👨‍💻 Author

Dibuat dengan ❤️ untuk keperluan belajar dan development
