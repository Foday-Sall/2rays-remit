// A drawing needs this to be shown as a picture, and some of the app's do not have it.
const NAMESPACE = 'xmlns="http://www.w3.org/2000/svg"';
const complete = (svg: string) => (svg.includes(NAMESPACE) ? svg : svg.replace('<svg', `<svg ${NAMESPACE}`));

// One of the app's own drawings, shown as a picture.
export const Drawing = ({ svg, alt = '', width, height }: { svg: string; alt?: string; width: number; height: number }) => (
  <img src={`data:image/svg+xml,${encodeURIComponent(complete(svg))}`} alt={alt} width={width} height={height} style={{ width, height }} />
);
