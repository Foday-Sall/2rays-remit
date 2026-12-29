// A photo for the ID check, from the camera or the phone's gallery, as base64 JPEG.
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const OPTIONS = { mediaTypes: ['images'], quality: 0.5, base64: true, exif: false };

const choose = (title) =>
  new Promise((done) => {
    Alert.alert(title, undefined, [
      { text: 'Take photo', onPress: () => done('camera') },
      { text: 'Choose from phone', onPress: () => done('library') },
      { text: 'Cancel', style: 'cancel', onPress: () => done(null) },
    ], { onDismiss: () => done(null) });
  });

export async function pickPhoto(title, { front = false } = {}) {
  const from = await choose(title);
  if (!from) return null;
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    Alert.alert('Camera is off', 'Allow the camera for 2Rays in your phone’s settings, or choose a photo from your phone.');
    return null;
  }
  const result = from === 'camera'
    ? await ImagePicker.launchCameraAsync({ ...OPTIONS, cameraType: front ? 'front' : 'back' })
    : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  const photo = result.canceled ? null : result.assets?.[0];
  return photo?.base64 ? { base64: photo.base64, uri: photo.uri } : null;
}
