import Movie from '#models/movie'
import tmdb, { type TmdbService } from '#services/tmdb_service'
import { toMovieAttributes, type TmdbMovieAttributes } from '#services/tmdb_movie_mapper'
import { DateTime } from 'luxon'

export type TmdbMovieAttribute = keyof TmdbMovieAttributes
export type TmdbMovieAttributeValue = TmdbMovieAttributes[TmdbMovieAttribute]

export interface ChangedMovieColumn {
  column: TmdbMovieAttribute
  oldValue: TmdbMovieAttributeValue
  newValue: TmdbMovieAttributeValue
}

export interface TmdbDetailsProvider {
  details(tmdbId: number): ReturnType<TmdbService['details']>
}

const MOVIE_COLUMNS = [
  'tmdbId',
  'title',
  'originalTitle',
  'overview',
  'posterPath',
  'backdropPath',
  'releaseDate',
  'voteAverage',
  'voteCount',
  'popularity',
  'originalLanguage',
] as const satisfies readonly TmdbMovieAttribute[]

function isSameValue(
  oldValue: TmdbMovieAttributeValue,
  newValue: TmdbMovieAttributeValue
): boolean {
  if (oldValue instanceof DateTime && newValue instanceof DateTime) {
    return oldValue.toISODate() === newValue.toISODate()
  }

  return oldValue === newValue
}

export class TmdbMovieSyncService {
  constructor(private readonly tmdbService: TmdbDetailsProvider = tmdb) {}

  /**
   * Met à jour un film local à partir du détail TMDB.
   */
  async sync(tmdbId: number): Promise<ChangedMovieColumn[]> {
    const remoteMovie = await this.tmdbService.details(tmdbId)
    const remoteAttributes = toMovieAttributes(remoteMovie)
    const localMovie = await Movie.findBy('tmdbId', tmdbId)

    if (!localMovie) {
      return []
    }

    const changedColumns: ChangedMovieColumn[] = []
    const changedAttributes: Partial<TmdbMovieAttributes> = {}

    for (const column of MOVIE_COLUMNS) {
      const oldValue = localMovie[column]
      const newValue = remoteAttributes[column]

      if (isSameValue(oldValue, newValue)) {
        continue
      }

      changedColumns.push({ column, oldValue, newValue })
      Object.assign(changedAttributes, { [column]: newValue })
    }

    if (changedColumns.length === 0) {
      return []
    }

    localMovie.merge(changedAttributes)
    await localMovie.save()

    return changedColumns
  }
}

export default new TmdbMovieSyncService()
