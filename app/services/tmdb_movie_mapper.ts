import type { TmdbMovie } from '#services/tmdb_service'
import { DateTime } from 'luxon'

export interface TmdbMovieAttributes {
  tmdbId: number
  title: string
  originalTitle: string | null
  overview: string | null
  posterPath: string | null
  backdropPath: string | null
  releaseDate: DateTime | null
  voteAverage: number
  voteCount: number
  popularity: number
  originalLanguage: string | null
}

/**
 * Convertit les données TMDB vers les attributs persistés par le modèle Movie.
 */
export function toMovieAttributes(movie: TmdbMovie): TmdbMovieAttributes {
  return {
    tmdbId: movie.id,
    title: movie.title,
    originalTitle: movie.original_title || null,
    overview: movie.overview || null,
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    releaseDate: movie.release_date ? DateTime.fromISO(movie.release_date) : null,
    voteAverage: movie.vote_average,
    voteCount: movie.vote_count,
    popularity: movie.popularity,
    originalLanguage: movie.original_language || null,
  }
}
