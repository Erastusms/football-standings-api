const standingsService = require('../services/standings.service');
const externalApiService = require('../services/externalApi.service');
const responseHelper = require('../utils/response.helper');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

class StandingsController {
    /**
     * Get standings for a specific league
     * @route GET /api/standings/:leagueCode
     */
    getStandings = asyncHandler(async (req, res) => {
        const { leagueCode } = req.params;
        const { season = '2025', refresh = 'false' } = req.query;

        const forceRefresh = refresh === 'true';

        const result = await standingsService.getStandings(
            leagueCode,
            season,
            forceRefresh
        );

        const { data, source, warning } = result;

        return responseHelper.success(
            res,
            'List standings retrieved successfully',
            {
                name: data.name,
                abbreviation: data.abbreviation,
                seasonDisplay: data.seasonDisplay,
                season: data.season,
                standings: data.standings,
                metadata: {
                    league: data.name,
                    leagueCode: leagueCode,
                    season: season,
                    source: source,
                    warning: warning || null,
                    timestamp: new Date().toISOString()
                }
            }
        );
    });

    /**
     * Clear cache for a specific league
     * @route DELETE /api/standings/:leagueCode/cache
     */
    clearCache = asyncHandler(async (req, res) => {
        const { leagueCode } = req.params;

        await standingsService.clearCache(leagueCode);

        return responseHelper.success(
            res,
            `Cache cleared successfully for ${leagueCode}`,
            {
                leagueCode: leagueCode,
                clearedAt: new Date().toISOString()
            }
        );
    });

    /**
     * Get list of supported leagues
     * @route GET /api/leagues
     */
    getLeagues = asyncHandler(async (req, res) => {
        const leagues = externalApiService.getSupportedLeagues();

        return responseHelper.success(
            res,
            'List of supported leagues retrieved successfully',
            {
                leagues: leagues,
                metadata: {
                    total: leagues.length,
                    timestamp: new Date().toISOString()
                }
            }
        );
    });

    /**
     * Health check endpoint
     * @route GET /api/health
     */
    healthCheck = asyncHandler(async (req, res) => {
        return responseHelper.success(
            res,
            'API is running',
            {
                status: 'OK',
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            }
        );
    });

    /**
     * Get combined standings from multiple leagues
     * @route POST /api/standings/combined
     */
    getCombinedStandings = asyncHandler(async (req, res) => {
        const {
            leagues = [],
            showTeamsPerLeague = 5,
            season = '2025',
            refresh = false
        } = req.body;

        // Validation
        if (!Array.isArray(leagues) || leagues.length === 0) {
            throw AppError.validation('Leagues must be a non-empty array');
        }

        if (leagues.length > 5) {
            throw AppError.validation('Maximum 5 leagues allowed');
        }

        if (showTeamsPerLeague < 1 || showTeamsPerLeague > 20) {
            throw AppError.validation('showTeamsPerLeague must be between 1 and 20');
        }

        const result = await standingsService.getCombinedStandings(
            leagues,
            showTeamsPerLeague,
            season,
            refresh
        );

        return responseHelper.success(
            res,
            'Combined standings retrieved successfully',
            {
                seasonDisplay: `${season}-${parseInt(season) + 1}`,
                season: season,
                standings: result.standings,
                leaguesInfo: result.leaguesInfo,
                summary: result.summary,
                errors: result.errors,
                timestamp: new Date().toISOString()
            }
        );
    });
}

module.exports = new StandingsController();