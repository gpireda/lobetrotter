import { Test, TestingModule } from '@nestjs/testing';
import { MediaController } from './media.controller';
import { MediaService } from '../../../domain/services';

describe('MediaController', () => {
  let mediaController: MediaController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [MediaService],
    }).compile();

    mediaController = app.get<MediaController>(MediaController);
  });

  describe('Media creation', () => {
    it('creates an uploaded audio', async () => {
      const file = {} as Parameters<MediaController['create']>[0];
      const result = await mediaController.create(file);
      expect(result).toStrictEqual({ created: true });
    });
  });
});
