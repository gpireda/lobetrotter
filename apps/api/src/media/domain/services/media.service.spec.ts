import { Media } from '@lobetrotter/media/domain/model';
import { MEDIA_REPOSITORY } from '@lobetrotter/media/domain/repositories';
import { MediaService } from '@lobetrotter/media/domain/services/media.service';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

describe('MediaService', () => {
  let mediaService: MediaService;
  let mediaRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findById: jest.Mock;
    findAll: jest.Mock;
  };
  let fileUploader: { upload: jest.Mock };

  const persisted = Media.reconstitute({
    id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    createdAt: new Date('2026-12-23T23:21:05.341Z'),
    status: Media.Status.Pending,
    title: 'Standup',
    type: Media.Type.Audio,
  });
  const fileBuffer = Buffer.from('audio');
  const contentType = 'audio/x-m4a';

  beforeEach(async () => {
    mediaRepository = {
      create: jest.fn().mockResolvedValue(persisted),
      save: jest.fn().mockImplementation(async (media: Media) => media),
      findById: jest.fn().mockResolvedValue(
        Media.reconstitute({
          id: persisted.snapshot().id,
          createdAt: persisted.snapshot().createdAt,
          status: Media.Status.Pending,
          title: 'Standup',
          type: Media.Type.Audio,
        }),
      ),
      findAll: jest.fn().mockResolvedValue([persisted]),
    };

    fileUploader = {
      upload: jest.fn().mockResolvedValue({ path: persisted.snapshot().id }),
    };

    const app: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        { provide: MEDIA_REPOSITORY, useValue: mediaRepository },
        { provide: FILE_UPLOADER, useValue: fileUploader },
      ],
    }).compile();

    mediaService = app.get(MediaService);
  });

  it('persists a new media and returns the repository result', async () => {
    const result = await mediaService.create(
      'Standup',
      fileBuffer,
      contentType,
    );
    const created = mediaRepository.create.mock.calls[0][0] as Media;

    const snapshot = created.snapshot();

    expect(mediaRepository.create).toHaveBeenCalledTimes(1);
    expect(snapshot.id).toEqual(expect.any(String));
    expect(snapshot.status).toBe(Media.Status.Pending);
    expect(snapshot.title).toBe('Standup');
    expect(snapshot.type).toBe(Media.Type.Audio);
    expect(result).toBe(persisted);
  });

  it('uploads with the stored media id and saves the path', async () => {
    const saved = new Promise<Media>((resolve) => {
      mediaRepository.save.mockImplementation(async (media: Media) => {
        resolve(media);
        return media;
      });
    });

    await mediaService.create('Standup', fileBuffer, contentType);

    const savedMedia = await saved;

    expect(fileUploader.upload).toHaveBeenCalledTimes(1);
    expect(fileUploader.upload).toHaveBeenCalledWith({
      path: persisted.snapshot().id,
      body: fileBuffer,
      contentType,
    });
    expect(mediaRepository.findById).toHaveBeenCalledTimes(1);
    expect(mediaRepository.findById).toHaveBeenCalledWith(
      persisted.snapshot().id,
    );
    expect(savedMedia.snapshot().url).toBe(persisted.snapshot().id);
    expect(savedMedia.snapshot().title).toBe(persisted.snapshot().title);
  });

  it('logs and Error upload failure and still returns the stored media', async () => {
    const logged = new Promise<void>((resolve) => {
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {
        resolve();
      });
    });

    fileUploader.upload.mockRejectedValue(new Error('upload failed'));

    const result = await mediaService.create(
      'Standup',
      fileBuffer,
      contentType,
    );

    await logged;

    expect(result).toBe(persisted);
  });

  it('logs a non-Error upload failure and still returns the stored media', async () => {
    const logged = new Promise<void>((resolve) => {
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {
        resolve();
      });
    });

    fileUploader.upload.mockRejectedValue('upload failed');

    const result = await mediaService.create(
      'Standup',
      fileBuffer,
      contentType,
    );

    await logged;

    expect(result).toBe(persisted);
    expect(mediaRepository.findById).not.toHaveBeenCalled();
    expect(mediaRepository.save).not.toHaveBeenCalled();
  });

  it('returns every media from the repository', async () => {
    const result = await mediaService.findAll();

    expect(mediaRepository.findAll).toHaveBeenCalledTimes(1);
    expect(result).toStrictEqual([persisted]);
  });
});
