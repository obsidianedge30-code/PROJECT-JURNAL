declare module 'heic-convert' {
  interface HeicConvertOptions {
    buffer: Uint8Array | ArrayBuffer | Buffer;
    format: 'JPEG' | 'PNG';
    quality?: number;
  }
  function convert(options: HeicConvertOptions): Promise<Uint8Array>;
  export default convert;
}

declare module 'utif' {
  export interface IfdEntry {
    width: number;
    height: number;
    [key: string]: unknown;
  }
  export function decode(buffer: ArrayBuffer): IfdEntry[];
  export function decodeImage(buffer: ArrayBuffer, ifd: IfdEntry): void;
  export function toRGBA8(ifd: IfdEntry): Uint8Array;
}
