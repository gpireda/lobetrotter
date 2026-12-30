import { Test, TestingModule } from '@nestjs/testing';
import { MediaService } from '@lobetrotter/media/domain/services/media.service';
import { MediaController } from '@lobetrotter/media/application/adapters/http';
import { Media } from '@lobetrotter/media/domain/model';
import { z } from 'zod';
import { createMediaResponseSchema } from '@lobetrotter/api-schema';
import { NotFoundException } from '@nestjs/common';

describe('MediaController', () => {
  let mediaController: MediaController;
  let mediaService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findById: jest.Mock;
  };

  const persisted = Media.reconstitute({
    id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    createdAt: new Date('2026-12-23T23:21:05.341Z'),
    status: Media.Status.Pending,
    title: 'Standup',
    type: Media.Type.Audio,
  });

  const file = {
    buffer: Buffer.from('audio'),
    mimetype: 'audio/x-m4a',
    originalname: 'clip.m4a',
    size: 5,
  } as Parameters<MediaController['create']>[0];

  beforeEach(async () => {
    mediaService = {
      create: jest.fn().mockResolvedValue(persisted),
      findAll: jest.fn().mockResolvedValue([persisted]),
      findById: jest.fn().mockResolvedValue(persisted),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [{ provide: MediaService, useValue: mediaService }],
    }).compile();

    mediaController = app.get(MediaController);
  });

  it('returns the create response dto', async () => {
    const result = await mediaController.create(file, 'Standup');

    expect(mediaService.create).toHaveBeenCalledTimes(1);
    expect(mediaService.create).toHaveBeenCalledWith(
      'Standup',
      file.buffer,
      file.mimetype,
    );
    expect(result).toStrictEqual({
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      createdAt: new Date('2026-12-23T23:21:05.341Z').toISOString(),
      status: Media.Status.Pending,
      title: 'Standup',
      type: Media.Type.Audio,
      stored: false,
    });
    expect(createMediaResponseSchema.parse(result)).toStrictEqual(result);
  });

  it('rejects a persisted media without id', async () => {
    mediaService.create.mockResolvedValue({
      snapshot: () => ({
        id: undefined,
        status: Media.Status.Pending,
        type: Media.Type.Audio,
        createdAt: new Date('2026-12-23T23:21:05.341Z'),
      }),
    });

    await expect(
      mediaController.create(file, 'Standup'),
    ).rejects.toBeInstanceOf(z.ZodError);
  });

  it('returns the media list response dto', async () => {
    const result = await mediaController.findAll();

    expect(mediaService.findAll).toHaveReturnedTimes(1);
    expect(result).toStrictEqual([
      {
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: '2026-12-23T23:21:05.341Z',
        status: Media.Status.Pending,
        title: 'Standup',
        type: Media.Type.Audio,
        stored: false,
      },
    ]);
  });

  it('returns an empty list when there is no media', async () => {
    mediaService.findAll.mockResolvedValue([]);

    await expect(mediaController.findAll()).resolves.toStrictEqual([]);
  });

  describe('findOne', () => {
    it('returns stored true when url is present and never exposes url', async () => {
      const storedMedia = Media.reconstitute({
        ...persisted.snapshot(),
        url: 'internal-bucket-path',
      });

      mediaService.findById.mockResolvedValue(storedMedia);

      const result = await mediaController.findById(persisted.snapshot().id);

      expect(mediaService.findById).toHaveBeenCalledWith(
        persisted.snapshot().id,
      );

      expect(result).toStrictEqual({
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: '2026-12-23T23:21:05.341Z',
        status: Media.Status.Pending,
        title: 'Standup',
        type: Media.Type.Audio,
        stored: true,
      });

      expect(result).not.toHaveProperty('url');
    });

    it('returns stored false when url is missing', async () => {
      await expect(
        mediaController.findById(persisted.snapshot().id),
      ).resolves.toMatchObject({ stored: false });
    });

    it('bubbles NotFoundException from service', async () => {
      mediaService.findById.mockRejectedValue(
        new NotFoundException(`Media not found: ${persisted.snapshot().id}`),
      );

      await expect(
        mediaController.findById(persisted.snapshot().id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
