export class Media {
  static readonly Status = {
    Pending: 'PENDING',
    Done: 'DONE',
    Error: 'ERROR',
  } as const;

  static readonly Type = {
    Audio: 'AUDIO',
  } as const;

  private id: string;
  private transcript?: string;
  private createdAt: Date;
  private url?: string;
  private status: MediaStatus;
  private type: MediaType;

  private constructor(params: MediaParams) {
    this.id = params.id;
    this.transcript = params.transcript;
    this.createdAt = params.createdAt ? new Date(params.createdAt) : new Date();
    this.url = params.url;
    this.status = params.status ?? Media.Status.Pending;
    this.type = params.type ?? Media.Type.Audio;
    this.assertInvariants();
  }

  updateUrl(url: string) {
    if (url.length <= 0) return;
    this.url = url;
  }

  static create(): Media {
    return new Media({ id: crypto.randomUUID() });
  }

  static reconstitute(params: ReconstitutedMedia): Media {
    return new Media(params);
  }

  snapshot(): MediaSnapshot {
    return {
      id: this.id,
      transcript: this.transcript,
      createdAt: new Date(this.createdAt),
      url: this.url,
      status: this.status,
      type: this.type,
    };
  }

  private assertInvariants(): void {
    if (!Object.values(Media.Status).includes(this.status)) {
      throw new Error(`Invalid media status: ${this.status}`);
    }

    if (!Object.values(Media.Type).includes(this.type)) {
      throw new Error(`Invalid media type: ${this.type}`);
    }

    if (Number.isNaN(this.createdAt.getTime())) {
      throw new Error('Invalid media createdAt');
    }
  }
}

export type MediaStatus = (typeof Media.Status)[keyof typeof Media.Status];

export type MediaType = (typeof Media.Type)[keyof typeof Media.Type];

type MediaParams = {
  id: string;
  transcript?: string;
  createdAt?: Date;
  url?: string;
  status?: MediaStatus;
  type?: MediaType;
};

export type MediaSnapshot = {
  id: string;
  transcript?: string;
  createdAt: Date;
  url?: string;
  status: MediaStatus;
  type: MediaType;
};

export type ReconstitutedMedia = MediaSnapshot & { id: string };
