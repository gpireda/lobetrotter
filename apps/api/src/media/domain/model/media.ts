export class Media {
  static readonly Status = {
    Pending: 'PENDING',
    Done: 'DONE',
    Error: 'ERROR',
  };

  static readonly Type = {
    Audio: 'AUDIO',
  };
  private id?: string;
  private transcript?: string;
  private createdAt?: Date = new Date();
  private url?: string;

  private status: MediaStatus = Media.Status.Pending;

  private type: MediaType = Media.Type.Audio;

  constructor(params: Partial<Media>) {
    Object.assign(this, params);
  }
}

export type MediaStatus = (typeof Media.Status)[keyof typeof Media.Status];

export type MediaType = (typeof Media.Type)[keyof typeof Media.Type];
