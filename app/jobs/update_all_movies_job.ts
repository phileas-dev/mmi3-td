import Movie from '#models/movie'
import UpdateMovieJob from '#jobs/update_movie_job'
import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'

interface UpdateAllMoviesPayload {}

export default class UpdateAllMoviesJob extends Job<UpdateAllMoviesPayload> {
  static options: JobOptions = {
    queue: 'tmdb',
  }

  protected async findMovieIds(): Promise<number[]> {
    const movies = await Movie.query().select('id')
    return movies.map(({ id }) => id)
  }

  protected async dispatchMovieJobs(movieIds: number[]): Promise<void> {
    await UpdateMovieJob.dispatchMany(movieIds.map((movieId) => ({ movieId })))
      .toQueue('tmdb')
      .run()
  }

  async execute(): Promise<void> {
    const movieIds = await this.findMovieIds()

    if (movieIds.length === 0) {
      return
    }

    await this.dispatchMovieJobs(movieIds)
  }
}
