import {
  MIME_TYPE,
  MimeType
} from './mime-type.constants'

export class StreamIO {

static download(
    blob: Blob,
    fileName: string,
    contentType?: MimeType
  ): void {

    const fileBlob = contentType
      ? new Blob(
          [blob],
          { type: contentType }
        )
      : blob;

    const url =
      URL.createObjectURL(fileBlob);

    try {
      const link =
        document.createElement('a');

      link.href = url;
      link.download = fileName;
      link.style.display = 'none';

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

    } finally {

      URL.revokeObjectURL(url);
    }
  }

  static open(
    blob: Blob,
    contentType?: MimeType
  ): void {

    const fileBlob = contentType
      ? new Blob(
          [blob],
          { type: contentType }
        )
      : blob;

    const url =
      URL.createObjectURL(fileBlob);

    window.open(
      url,
      '_blank',
      'noopener,noreferrer'
    );
  }

  static downloadPdf(
    blob: Blob,
    fileName: string
  ): void {

    this.download(
      blob,
      fileName,
      MIME_TYPE.PDF
    );
  }

  static downloadExcel(
    blob: Blob,
    fileName: string
  ): void {

    this.download(
      blob,
      fileName,
      MIME_TYPE.EXCEL
    );
  }

  static downloadWord(
    blob: Blob,
    fileName: string
  ): void {

    this.download(
      blob,
      fileName,
      MIME_TYPE.WORD
    );
  }

  static downloadCsv(
    blob: Blob,
    fileName: string
  ): void {

    this.download(
      blob,
      fileName,
      MIME_TYPE.CSV
    );
  }

  static downloadZip(
    blob: Blob,
    fileName: string
  ): void {

    this.download(
      blob,
      fileName,
      MIME_TYPE.ZIP
    );
  }

  static openPdf(
    blob: Blob
  ): void {

    this.open(
      blob,
      MIME_TYPE.PDF
    );
  }
}