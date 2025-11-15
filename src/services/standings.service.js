const pool = require('../config/database');
const externalApiService = require('./externalApi.service');
const AppError = require('../utils/AppError');

class StandingsService {
    /**
     * Check if cache is valid
     * @param {string} leagueCode - League code
     * @param {string} season - Season year
     * @returns {Promise<boolean>}
     */
    async isCacheValid(leagueCode, season) {
        const client = await pool.connect();
        try {
            const query = `
        SELECT last_fetched, cache_duration_hours
        FROM cache_metadata
        WHERE league_code = $1 AND season = $2
      `;
            const result = await client.query(query, [leagueCode, season]);

            if (result.rows.length === 0) {
                return false;
            }

            const { last_fetched, cache_duration_hours } = result.rows[0];
            const now = new Date();
            const cacheAge = (now - new Date(last_fetched)) / (1000 * 60 * 60); // hours

            return cacheAge < cache_duration_hours;
        } finally {
            client.release();
        }
    }

    /**
     * Get standings from database
     * @param {string} leagueCode - League code
     * @param {string} season - Season year
     * @returns {Promise<Object|null>}
     */
    async getFromDatabase(leagueCode, season) {
        const client = await pool.connect();
        try {
            // Get league info
            const leagueQuery = `
        SELECT * FROM leagues
        WHERE code = $1 AND season = $2
      `;
            const leagueResult = await client.query(leagueQuery, [leagueCode, season]);

            if (leagueResult.rows.length === 0) {
                return null;
            }

            const league = leagueResult.rows[0];

            // Get standings
            const standingsQuery = `
        SELECT * FROM standings
        WHERE league_id = $1
        ORDER BY rank ASC
      `;
            const standingsResult = await client.query(standingsQuery, [league.id]);

            return this.formatDatabaseResponse(league, standingsResult.rows);
        } finally {
            client.release();
        }
    }

    /**
     * Save standings to database
     * @param {string} leagueCode - League code
     * @param {Object} data - Standings data from external API
     * @returns {Promise<void>}
     */
    async saveToDatabase(leagueCode, data) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            const { name, abbreviation, season, seasonDisplay, standings } = data.data;

            // Insert or update league
            const leagueQuery = `
        INSERT INTO leagues (code, name, abbreviation, season, season_display, updated_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (code)
        DO UPDATE SET
          name = EXCLUDED.name,
          abbreviation = EXCLUDED.abbreviation,
          season = EXCLUDED.season,
          season_display = EXCLUDED.season_display,
          updated_at = CURRENT_TIMESTAMP
        RETURNING id
      `;
            const leagueResult = await client.query(leagueQuery, [
                leagueCode,
                name,
                abbreviation,
                season,
                seasonDisplay
            ]);
            const leagueId = leagueResult.rows[0].id;

            // Delete old standings for this league
            await client.query('DELETE FROM standings WHERE league_id = $1', [leagueId]);

            // Insert new standings
            for (const standing of standings) {
                const { team, note, stats } = standing;

                const getStatValue = (statName) => {
                    const stat = stats.find(s => s.name === statName);
                    return stat ? stat.value : 0;
                };

                const standingQuery = `
          INSERT INTO standings (
            league_id, team_id, team_name, team_display_name, team_abbreviation,
            team_logo_url, rank, games_played, wins, draws, losses,
            goals_for, goals_against, goal_difference, points,
            note_color, note_description, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, CURRENT_TIMESTAMP)
        `;

                await client.query(standingQuery, [
                    leagueId,
                    team.id,
                    team.name,
                    team.displayName,
                    team.abbreviation,
                    team.logos && team.logos[0] ? team.logos[0].href : null,
                    getStatValue('rank'),
                    getStatValue('gamesPlayed'),
                    getStatValue('wins'),
                    getStatValue('ties'),
                    getStatValue('losses'),
                    getStatValue('pointsFor'),
                    getStatValue('pointsAgainst'),
                    getStatValue('pointDifferential'),
                    getStatValue('points'),
                    note ? note.color : null,
                    note ? note.description : null
                ]);
            }

            // Update cache metadata
            const cacheQuery = `
        INSERT INTO cache_metadata (league_code, season, last_fetched, cache_duration_hours)
        VALUES ($1, $2, CURRENT_TIMESTAMP, $3)
        ON CONFLICT (league_code)
        DO UPDATE SET
          season = EXCLUDED.season,
          last_fetched = CURRENT_TIMESTAMP
      `;
            await client.query(cacheQuery, [
                leagueCode,
                season,
                parseInt(process.env.CACHE_DURATION) || 24
            ]);

            await client.query('COMMIT');
            console.log(`✅ Saved standings for ${leagueCode} to database`);
        } catch (error) {
            await client.query('ROLLBACK');
            console.error('❌ Error saving to database:', error);
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Get standings (from cache or external API)
     * @param {string} leagueCode - League code
     * @param {string} season - Season year
     * @param {boolean} forceRefresh - Force refresh from external API
     * @returns {Promise<Object>}
     */
    async getStandings(leagueCode, season = '2025', forceRefresh = false) {
        try {
            // Check if we should use cache
            if (!forceRefresh && await this.isCacheValid(leagueCode, season)) {
                console.log(`📦 Using cached data for ${leagueCode}`);
                const cachedData = await this.getFromDatabase(leagueCode, season);
                if (cachedData) {
                    return {
                        data: cachedData.data,
                        source: 'cache'
                    };
                }
            }

            // Fetch from external API
            console.log(`🌐 Fetching fresh data for ${leagueCode}`);
            const freshData = await externalApiService.fetchStandings(leagueCode, season);

            // Save to database
            await this.saveToDatabase(leagueCode, freshData);

            // Get formatted data from database to ensure consistency
            const formattedData = await this.getFromDatabase(leagueCode, season);

            return {
                data: formattedData.data,
                source: 'api'
            };
        } catch (error) {
            console.error(`❌ Error in getStandings:`, error);

            // If external API fails, try to return stale cache
            console.log(`⚠️ Attempting to use stale cache for ${leagueCode}`);
            const staleData = await this.getFromDatabase(leagueCode, season);
            if (staleData) {
                return {
                    data: staleData.data,
                    source: 'stale_cache',
                    warning: 'Using outdated data due to API unavailability'
                };
            }

            throw error;
        }
    }

    /**
     * Format database response to match API structure
     * @param {Object} league - League data
     * @param {Array} standings - Standings data
     * @returns {Object}
     */
    formatDatabaseResponse(league, standings) {
        return {
            status: true,
            data: {
                name: league.name,
                abbreviation: league.abbreviation,
                seasonDisplay: league.season_display,
                season: league.season,
                standings: standings.map(s => ({
                    team: {
                        id: s.team_id,
                        name: s.team_name,
                        displayName: s.team_display_name,
                        abbreviation: s.team_abbreviation,
                        logos: s.team_logo_url ? [{ href: s.team_logo_url }] : []
                    },
                    note: s.note_description ? {
                        color: s.note_color,
                        description: s.note_description
                    } : null,
                    stats: [
                        { name: 'rank', value: s.rank },
                        { name: 'gamesPlayed', value: s.games_played },
                        { name: 'wins', value: s.wins },
                        { name: 'ties', value: s.draws },
                        { name: 'losses', value: s.losses },
                        { name: 'pointsFor', value: s.goals_for },
                        { name: 'pointsAgainst', value: s.goals_against },
                        { name: 'pointDifferential', value: s.goal_difference },
                        { name: 'points', value: s.points }
                    ]
                }))
            }
        };
    }

    /**
     * Clear cache for a specific league
     * @param {string} leagueCode - League code
     * @returns {Promise<void>}
     */
    async clearCache(leagueCode) {
        const client = await pool.connect();
        try {
            await client.query('DELETE FROM cache_metadata WHERE league_code = $1', [leagueCode]);
            console.log(`🗑️ Cache cleared for ${leagueCode}`);
        } finally {
            client.release();
        }
    }

    /**
     * Get combined standings from multiple leagues
     * @param {Array<string>} leagueCodes - Array of league codes
     * @param {number} teamsPerLeague - Number of teams to show per league
     * @param {string} season - Season year
     * @param {boolean} forceRefresh - Force refresh from external API
     * @returns {Promise<Object>}
     */
    async getCombinedStandings(leagueCodes, teamsPerLeague = 5, season = '2025', forceRefresh = false) {
        // Validate inputs
        if (!Array.isArray(leagueCodes) || leagueCodes.length === 0) {
            throw AppError.validation('League codes must be a non-empty array');
        }

        if (leagueCodes.length > 5) {
            throw AppError.validation('Maximum 5 leagues allowed');
        }

        if (teamsPerLeague < 1 || teamsPerLeague > 20) {
            throw AppError.validation('Teams per league must be between 1 and 20');
        }

        const allTeams = [];
        const leagueInfo = [];
        const errors = [];

        // Fetch data for each league
        for (const leagueCode of leagueCodes) {
            try {
                const result = await this.getStandings(leagueCode, season, forceRefresh);

                // Get top N teams from this league
                const topTeams = result.data.standings.slice(0, teamsPerLeague);

                // Add league info to each team
                topTeams.forEach(team => {
                    allTeams.push({
                        ...team,
                        leagueInfo: {
                            leagueCode: leagueCode,
                            leagueName: result.data.name,
                            leagueAbbreviation: result.data.abbreviation
                        }
                    });
                });

                leagueInfo.push({
                    leagueCode: leagueCode,
                    leagueName: result.data.name,
                    teamsIncluded: topTeams.length,
                    source: result.source
                });
            } catch (error) {
                console.error(`Failed to fetch ${leagueCode}:`, error.message);
                errors.push({
                    leagueCode: leagueCode,
                    error: error.message
                });
            }
        }

        // Sort all teams by: rank (asc), then points (desc), then goal difference (desc)
        allTeams.sort((a, b) => {
            const getRank = (team) => team.stats.find(s => s.name === 'rank')?.value || 999;
            const getPoints = (team) => team.stats.find(s => s.name === 'points')?.value || 0;
            const getGoalDiff = (team) => team.stats.find(s => s.name === 'pointDifferential')?.value || 0;

            const rankA = getRank(a);
            const rankB = getRank(b);

            if (rankA !== rankB) {
                return rankA - rankB; // Lower rank first
            }

            const pointsA = getPoints(a);
            const pointsB = getPoints(b);

            if (pointsA !== pointsB) {
                return pointsB - pointsA; // Higher points first
            }

            const gdA = getGoalDiff(a);
            const gdB = getGoalDiff(b);

            return gdB - gdA; // Higher goal difference first
        });

        return {
            standings: allTeams,
            leaguesInfo: leagueInfo,
            errors: errors.length > 0 ? errors : null,
            summary: {
                totalLeagues: leagueCodes.length,
                successfulLeagues: leagueInfo.length,
                failedLeagues: errors.length,
                teamsPerLeague: teamsPerLeague,
                totalTeams: allTeams.length
            }
        };
    }
}

module.exports = new StandingsService();