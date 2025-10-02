export {};

declare global {
  interface Window {
    api: {
      openShapefile: () => Promise<string | null>;
      readFileBuffer: (filePath: string) => Promise<ArrayBuffer>;
    };
  }
}
