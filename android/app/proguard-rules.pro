# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# --- Keep rules for the libraries this app actually uses (R8 shrinking) ---
# Lottie animations
-keep class com.airbnb.lottie.** { *; }
# Expo modules runtime (reflection-based)
-keep class expo.modules.** { *; }
# AsyncStorage (SQLite JNI)
-keep class com.reactnativecommunity.asyncstorage.** { *; }
# React Native SVG
-keep class com.horcrux.svg.** { *; }
# React Native gesture handler
-keep class com.swmansion.gesturehandler.** { *; }
# Screens
-keep class com.swmansion.rnscreens.** { *; }
# React Native Quick Crypto (Coinbase CDP WebCrypto polyfill)
-keep class com.margelo.quickcrypto.** { *; }
-dontwarn com.margelo.quickcrypto.**

# Stripe: optional push-provisioning classes are not shipped; R8 would fail the release build
-dontwarn com.stripe.android.pushProvisioning.**
