import { Job, exponentialBackoff } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import tmdbMovieSync from '#services/tmdb_movie_sync_service'
import { isHTTPError } from 'ky'

interface UpdateMoviePayload {
  movieId: number
}

export default class UpdateMovieJob extends Job<UpdateMoviePayload> {
  static options: JobOptions = {
    queue: 'tmdb',
    retry: {
      maxRetries: 5,
      backoff: exponentialBackoff({
        baseDelay: '5s',
        maxDelay: '5m',
        jitter: false,
      }),
    },
  }

  protected async syncMovie(movieId: number): Promise<void> {
    await tmdbMovieSync.sync(movieId)
  }

  protected warnMovieNotFound(movieId: number): void {
    logger.warn({ movieId }, 'Film introuvable chez TMDB, synchronisation ignorée')
  }

  protected logFinalFailure(movieId: number, error: Error): void {
    logger.error({ err: error, movieId }, 'Échec définitif de la synchronisation du film')
  }

  async execute(): Promise<void> {
    try {
      await this.syncMovie(this.payload.movieId)
    } catch (error) {
      if (isHTTPError(error) && error.response.status === 404) {
        this.warnMovieNotFound(this.payload.movieId)
        return
      }

      throw error
    }
  }

  async failed(error: Error): Promise<void> {
    this.logFinalFailure(this.payload.movieId, error)
  }
}
