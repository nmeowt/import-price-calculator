/// <reference types="vite/client" />
/// <reference types="vitest" />

declare module "*.css" {
  const stylesheet: string;
  export default stylesheet;
}

declare module "*?raw" {
  const source: string;
  export default source;
}
