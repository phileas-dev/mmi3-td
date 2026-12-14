import UpdateAllMoviesJob from '#jobs/update_all_movies_job'
import UpdateMovieJob from '#jobs/update_movie_job'
import type { JobContext } from '@adonisjs/queue/types'
import { test } from '@japa/runner'

const JOB_CONTEXT: JobContext = {
  jobId: 'job-id',
  name: 'TestJob',
  attempt: 1,
  queue: 'tmdb',
  priority: 5,
  acquiredAt: new Date(),
  stalledCount: 0,
}

class TestUpdateMovieJob extends UpdateMovieJob {
  error: Error | undefined
  warned = false
  failedError: Error | undefined

  protected async syncMovie(): Promise<void> {
    if (this.error) {
      throw this.error
    }
  }

  protected warnMovieNotFound(): void {
    this.warned = true
  }

  protected logFinalFailure(_movieId: number, error: Error): void {
    this.failedError = error
  }
}

class TestUpdateAllMoviesJob extends UpdateAllMoviesJob {
  dispatchedIds: number[] = []

  protected async findMovieIds(): Promise<number[]> {
    return [11, 22, 33]
  }

  protected async dispatchMovieJobs(movieIds: number[]): Promise<void> {
    this.dispatchedIds = movieIds
  }
}

test.group('Jobs TMDB', () => {
  test('le délai de nouvelle tentative augmente', ({ assert }) => {
    const backoff = UpdateMovieJob.options.retry?.backoff?.()

    assert.isDefined(backoff)

    const before = Date.now()
    const firstRetryAt = backoff!.getNextRetryAt(1).getTime()
    const secondRetryAt = backoff!.getNextRetryAt(2).getTime()

    assert.isAbove(firstRetryAt - before, 4_000)
    assert.isAbove(secondRetryAt - firstRetryAt, 4_000)
  })

  test('404 est traité comme une absence sans nouvelle tentative', async ({ assert }) => {
    const job = new TestUpdateMovieJob()
    job.error = Object.assign(new Error('404'), {
      name: 'HTTPError',
      response: { status: 404 },
    })
    job.$hydrate({ movieId: 42 }, JOB_CONTEXT)

    await job.execute()

    assert.isTrue(job.warned)
  })

  test('une erreur 5xx est propagée pour être retentée', async ({ assert }) => {
    const error = Object.assign(new Error('503'), {
      name: 'HTTPError',
      response: { status: 503 },
    })
    const job = new TestUpdateMovieJob()
    job.error = error
    job.$hydrate({ movieId: 42 }, JOB_CONTEXT)

    await assert.rejects(() => job.execute(), /503/)
  })

  test('un échec définitif est journalisé', async ({ assert }) => {
    const error = new Error('Échec définitif')
    const job = new TestUpdateMovieJob()
    job.$hydrate({ movieId: 42 }, JOB_CONTEXT)

    await job.failed(error)

    assert.strictEqual(job.failedError, error)
  })

  test('la mise à jour complète met en file un job par film', async ({ assert }) => {
    const job = new TestUpdateAllMoviesJob()
    job.$hydrate({}, JOB_CONTEXT)

    await job.execute()

    assert.deepEqual(job.dispatchedIds, [11, 22, 33])
  })
})
