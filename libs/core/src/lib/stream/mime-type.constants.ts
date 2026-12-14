export const MIME_TYPE = {
  PDF: 'application/pdf',

  EXCEL:
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

  WORD:
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',

  CSV: 'text/csv',

  ZIP: 'application/zip',

  JSON: 'application/json',

  TEXT: 'text/plain',

  OCTET_STREAM: 'application/octet-stream'
} as const;

export type MimeType =
  typeof MIME_TYPE[keyof typeof MIME_TYPE];