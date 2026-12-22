export class Media {
  private id: string
  private transcript?: string
  private createdAt?: Date = new Date()
  private url?: string

  constructor(params: Partial<Media>) {
    Object.assign(this, params)
  }
}
