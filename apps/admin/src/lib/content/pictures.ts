/** An https address, or "places/name.jpg": a picture that comes with the app itself (K-278); the API's PICTURE_ADDRESS. */
const PICTURE_ADDRESS = /^(https:\/\/[^\s"'<>]+|places\/[a-z0-9-]+\.jpg)$/;
export const isPicture = (v: string) => v.length <= 1000 && PICTURE_ADDRESS.test(v);
/** Where the browser finds it; the app's own pictures are copied to public/app/places. */
export const pictureSrc = (v: string) => (v.startsWith('places/') ? `/app/${v}` : v);
