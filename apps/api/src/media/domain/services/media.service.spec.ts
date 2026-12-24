import { Media } from '@lobetrotter/media/domain/model';
import { MEDIA_REPOSITORY } from '@lobetrotter/media/domain/repositories';
import { MediaService } from '@lobetrotter/media/domain/services/media.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('MediaService', () => {
  let mediaService: MediaService;
  let mediaRepository: { create: jest.Mock };

  const persisted = Media.reconstitute({
    id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    createdAt: new Date('2026-12-23T23:21:05.341Z'),
    status: Media.Status.Pending,
    type: Media.Type.Audio,
  });

  beforeEach(async () => {
    mediaRepository = { create: jest.fn().mockResolvedValue(persisted) };

    const app: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        { provide: MEDIA_REPOSITORY, useValue: mediaRepository },
      ],
    }).compile();

    mediaService = app.get(MediaService);
  });

  it('persists a new media and returns the repository result', async () => {
    const result = await mediaService.create();
    const created = mediaRepository.create.mock.calls[0][0] as Media;

    const snapshot = created.snapshot();

    expect(mediaRepository.create).toHaveBeenCalledTimes(1);
    expect(snapshot.id).toBeUndefined();
    expect(snapshot.status).toBe(Media.Status.Pending);
    expect(snapshot.type).toBe(Media.Type.Audio);
    expect(result).toBe(persisted);
  });

  it('bubbles a repository failure', async () => {
    mediaRepository.create.mockRejectedValue(
      new Error('Media insert returned no row'),
    );

    await expect(mediaService.create()).rejects.toThrow(
      'Media insert returned no row',
    );
  });
});
