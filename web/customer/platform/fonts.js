import * as Font from 'expo-font';

Font.loadAsync({
  GTWalsheimRegular: require('../../../assets/fonts/GTWalsheimRegular.ttf'),
  GTWalsheimBold: require('../../../assets/fonts/GTWalsheimBold.ttf'),
  GTWalsheimBlack: require('../../../assets/fonts/GTWalsheimBlack.ttf'),
}).catch(() => {});
