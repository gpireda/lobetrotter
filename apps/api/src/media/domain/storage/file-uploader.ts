export const FILE_UPLOADER = Symbol('FILE_UPLOADER');

export type UploadFileInput = {
  path: string;
  body: Buffer;
  contentType: string;
};

export type UploadFileResult = {
  path: string;
};

export interface FileUploader {
  upload(input: UploadFileInput): Promise<UploadFileResult>;
}
