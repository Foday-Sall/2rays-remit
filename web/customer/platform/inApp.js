// Google refuses sign-in inside the small browser of another app, such as Instagram or Facebook.
const APPS = /FBAN|FBAV|FB_IAB|FB4A|Instagram|Messenger|WhatsApp|Snapchat|musical_ly|TikTok|Bytedance|Twitter|LinkedInApp|Line\/|; wv\)/;

export function isInApp(agent, standalone) {
  if (APPS.test(agent)) return true;
  // On an iPhone the built-in browser of an app does not say "Safari". A home screen app does not either.
  return /iPhone|iPad|iPod/.test(agent) && !/Safari/.test(agent) && !standalone;
}
