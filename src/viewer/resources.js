// The release build supplies an embedded worker and previews in place of
// these files. A shared link from the ZIP opens the public editor.
export { generator } from './generator.js';
export const thumbnail = id => `docs/cards/${id}.webp`;
export const shareLink = () => location.href;
