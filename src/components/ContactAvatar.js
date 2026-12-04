import React from 'react';
import { SvgXml } from 'react-native-svg';
import contactAvatarXml from '../lib/custom/contact_avatar';
import contactAvatarGambiaXml from '../lib/custom/contact_avatar_gambia';

// Grey person avatar for contacts, or the same avatar with the Gambia flag badge
// for Gambian numbers.
export default function ContactAvatar({ gambian = false, size = 48, style }) {
  return (
    <SvgXml
      xml={gambian ? contactAvatarGambiaXml : contactAvatarXml}
      width={size}
      height={size}
      style={style}
    />
  );
}
