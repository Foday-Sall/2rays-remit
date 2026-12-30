// The web build drops a drawing's own label, so it is moved to the box around it.
export const svgName = (xml) => [xml.replace(/ (role="img"|aria-label="[^"]*")/g, ''), xml.match(/aria-label="([^"]+)"/)?.[1]];
