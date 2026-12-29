const {APP_NAME}=require('./name');
module.exports={
 name:APP_NAME,slug:'gem-muse-prototype',version:'0.1.0',platforms:['ios','android','web'],
 userInterfaceStyle:'light',orientation:'portrait',
 ios:{bundleIdentifier:'jp.co.ryuride.gemmuse.prototype',supportsTablet:false,
 infoPlist:{ITSAppUsesNonExemptEncryption:false,CFBundleAllowMixedLocalizations:true}},
 locales:{ja:'./locales/ja.json',en:'./locales/en.json'},
 android:{package:'jp.co.ryuride.gemmuse.prototype',allowBackup:false,
 permissions:['android.permission.CAMERA'],
 blockedPermissions:['android.permission.INTERNET','android.permission.SYSTEM_ALERT_WINDOW','android.permission.VIBRATE','android.permission.RECORD_AUDIO','android.permission.ACCESS_MEDIA_LOCATION','android.permission.READ_MEDIA_IMAGES','android.permission.READ_MEDIA_VIDEO','android.permission.READ_EXTERNAL_STORAGE','android.permission.WRITE_EXTERNAL_STORAGE']},
 plugins:[['expo-localization',{supportedLocales:{ios:['ja','en'],android:['ja','en']}}],
 ['expo-image-picker',{cameraPermission:'Take a photo to compare the stone.',photosPermission:'Choose a photo to compare the stone.',microphonePermission:false}]]
};
