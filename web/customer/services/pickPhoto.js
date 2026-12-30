// The browser's own picker: on a phone it offers the camera or the gallery, on a laptop a file.
// The photo is shrunk here, so a large one uploads quickly and hidden details such as location are dropped.
const LONGEST = 1600;

export function pickPhoto() {
  return new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.oncancel = () => done(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return done(null);
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        const scale = Math.min(1, LONGEST / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        const uri = canvas.toDataURL('image/jpeg', 0.8);
        done({ base64: uri.slice(uri.indexOf(',') + 1), uri });
      };
      image.onerror = () => { URL.revokeObjectURL(url); done(null); };
      image.src = url;
    };
    input.click();
  });
}
