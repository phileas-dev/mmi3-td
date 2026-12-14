import Movie from '#models/movie'
import { TmdbMovieSyncService, type TmdbDetailsProvider } from '#services/tmdb_movie_sync_service'
import type { TmdbMovie } from '#services/tmdb_service'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

const REMOTE_MOVIE: TmdbMovie = {
  id: 123,
  title: 'Nouveau titre',
  original_title: 'Original title',
  overview: 'Nouveau synopsis',
  poster_path: '/poster.jpg',
  backdrop_path: '/backdrop.jpg',
  release_date: '2026-07-14',
  vote_average: 8.7,
  vote_count: 1500,
  popularity: 42.5,
  original_language: 'en',
}

function provider(remoteMovie: TmdbMovie): TmdbDetailsProvider {
  return {
    async details() {
      return remoteMovie
    },
  }
}

test.group('TmdbMovieSyncService', (group) => {
  group.each.setup(async () => {
    await Movie.query().delete()
  })

  test('met à jour uniquement les colonnes modifiées', async ({ assert }) => {
    await Movie.create({
      tmdbId: REMOTE_MOVIE.id,
      title: 'Ancien titre',
      originalTitle: 'Old original title',
      overview: 'Ancien synopsis',
      posterPath: '/old-poster.jpg',
      backdropPath: '/old-backdrop.jpg',
      releaseDate: DateTime.fromISO('2025-01-01'),
      voteAverage: 1,
      voteCount: 10,
      popularity: 2,
      originalLanguage: 'fr',
    })

    const service = new TmdbMovieSyncService(provider(REMOTE_MOVIE))
    const changes = await service.sync(REMOTE_MOVIE.id)

    assert.deepEqual(
      changes.map(({ column }) => column),
      [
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
      ]
    )
    assert.deepInclude(changes, {
      column: 'title',
      oldValue: 'Ancien titre',
      newValue: 'Nouveau titre',
    })

    const movie = await Movie.findByOrFail('tmdbId', REMOTE_MOVIE.id)
    assert.equal(movie.title, REMOTE_MOVIE.title)
    assert.equal(movie.overview, REMOTE_MOVIE.overview)
    assert.equal(movie.releaseDate?.toISODate(), REMOTE_MOVIE.release_date)
    assert.equal(movie.voteAverage, REMOTE_MOVIE.vote_average)
  })

  test("n'écrit pas en base si les données sont identiques", async ({ assert }) => {
    const movie = await Movie.create({
      tmdbId: REMOTE_MOVIE.id,
      title: REMOTE_MOVIE.title,
      originalTitle: REMOTE_MOVIE.original_title,
      overview: REMOTE_MOVIE.overview,
      posterPath: REMOTE_MOVIE.poster_path,
      backdropPath: REMOTE_MOVIE.backdrop_path,
      releaseDate: DateTime.fromISO(REMOTE_MOVIE.release_date),
      voteAverage: REMOTE_MOVIE.vote_average,
      voteCount: REMOTE_MOVIE.vote_count,
      popularity: REMOTE_MOVIE.popularity,
      originalLanguage: REMOTE_MOVIE.original_language,
    })
    await movie.refresh()
    const previousUpdatedAt = movie.updatedAt?.toISO()

    const service = new TmdbMovieSyncService(provider(REMOTE_MOVIE))
    const changes = await service.sync(REMOTE_MOVIE.id)

    assert.deepEqual(changes, [])

    await movie.refresh()
    assert.equal(movie.updatedAt?.toISO(), previousUpdatedAt)
  })

  test('ignore un film supprimé localement', async ({ assert }) => {
    let detailsCalls = 0
    const service = new TmdbMovieSyncService({
      async details() {
        detailsCalls++
        return REMOTE_MOVIE
      },
    })

    assert.deepEqual(await service.sync(REMOTE_MOVIE.id), [])
    assert.equal(detailsCalls, 0)
  })
})
