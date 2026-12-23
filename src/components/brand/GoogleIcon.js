// Google "G" logo (official four-color mark) as a self-contained SVG.
import React from 'react';
import { SvgXml } from 'react-native-svg';

const XML = `<svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
<g fill="none" fill-rule="evenodd">
<path d="M23.52 12.273c0-.851-.076-1.67-.218-2.455H12v4.642h6.458a5.52 5.52 0 0 1-2.394 3.622v3.011h3.878c2.269-2.089 3.578-5.165 3.578-8.82z" fill="#4285F4"/>
<path d="M12 24c3.24 0 5.956-1.075 7.942-2.907l-3.878-3.011c-1.075.72-2.45 1.145-4.064 1.145-3.125 0-5.771-2.111-6.715-4.947H1.276v3.11A11.995 11.995 0 0 0 12 24z" fill="#34A853"/>
<path d="M5.285 14.28A7.195 7.195 0 0 1 4.91 12c0-.791.136-1.56.375-2.28V6.61H1.276A11.995 11.995 0 0 0 0 12c0 1.936.464 3.769 1.276 5.39l4.009-3.11z" fill="#FBBC05"/>
<path d="M12 4.773c1.762 0 3.344.605 4.587 1.794l3.442-3.442C17.951 1.19 15.235 0 12 0 7.31 0 3.257 2.69 1.276 6.61l4.009 3.11C6.229 6.883 8.875 4.772 12 4.772z" fill="#EA4335"/>
</g>
</svg>`;

export default function GoogleIcon({ size = 20 }) {
  return <SvgXml xml={XML} width={size} height={size} />;
}
