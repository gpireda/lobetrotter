import { Env } from '@lobetrotter/config/env.schema';
import { SupabaseFileUploader } from '@lobetrotter/media/infrastructure/storage/supabase-file-uploader';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
}));

describe('SupabaseFileUploader', () => {
  const upload = jest.fn();
  const from = jest.fn().mockReturnValue({ upload });

  const config = {
    getOrThrow: (key: keyof Env) => {
      const values = {
        SUPABASE_MEDIA_BUCKET: 'lobetrotter-media',
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'service-role',
      };

      return values[key as keyof typeof values];
    },
  } as unknown as ConfigService<Env, true>;

  beforeEach(() => {
    upload.mockReset();
    from.mockClear();
    (createClient as jest.Mock).mockReturnValue({
      storage: { from },
    });
  });

  it('creates a client with url and service role key', () => {
    new SupabaseFileUploader(config);

    expect(createClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'service-role',
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );
  });

  it('returns the stored path', async () => {
    upload.mockResolvedValue({
      data: { path: '07E987BA-9ACB-4134-B236-04DEB39B8C9D' },
      error: null,
    });

    const uploader = new SupabaseFileUploader(config);
    const body = Buffer.from('audio');

    const result = await uploader.upload({
      path: '07E987BA-9ACB-4134-B236-04DEB39B8C9D',
      body,
      contentType: 'audio/x-m4a',
    });

    expect(from).toHaveBeenCalledWith('lobetrotter-media');
    expect(upload).toHaveBeenCalledWith(
      '07E987BA-9ACB-4134-B236-04DEB39B8C9D',
      body,
      { contentType: 'audio/x-m4a', upsert: false },
    );
    expect(result).toStrictEqual({
      path: '07E987BA-9ACB-4134-B236-04DEB39B8C9D',
    });
  });

  it('throws when Supabase returns an error', async () => {
    upload.mockResolvedValue({
      data: null,
      error: { message: 'Invalid path specified in request URL' },
    });

    const uploader = new SupabaseFileUploader(config);

    await expect(
      uploader.upload({
        path: '07E987BA-9ACB-4134-B236-04DEB39B8C9D',
        body: Buffer.from('audio'),
        contentType: 'audio/x-m4a',
      }),
    ).rejects.toThrow(
      'Supabase upload failed: Invalid path specified in request URL',
    );
  });
});
