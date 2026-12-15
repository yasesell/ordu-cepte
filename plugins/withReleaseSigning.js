// Sürüm derlemesini Ordu Cepte yükleme anahtarıyla imzalar.
// Anahtar yalnızca CI'da (GitHub gizli değerleri) bulunur; ortam değişkenleri yoksa
// derleme eskisi gibi hata ayıklama anahtarıyla imzalanır.
const { withAppBuildGradle } = require('expo/config-plugins');

const BLOCK = `
        release {
            if (System.getenv('OC_UPLOAD_STORE_FILE')) {
                storeFile file(System.getenv('OC_UPLOAD_STORE_FILE'))
                storePassword System.getenv('OC_UPLOAD_STORE_PASSWORD')
                keyAlias System.getenv('OC_UPLOAD_KEY_ALIAS')
                keyPassword System.getenv('OC_UPLOAD_KEY_PASSWORD')
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes('OC_UPLOAD_STORE_FILE')) return cfg;
    // signingConfigs { debug { ... } } bloğunun sonuna release ekle
    src = src.replace(
      /(signingConfigs\s*\{\s*debug\s*\{[^}]*\})/,
      `$1${BLOCK}`
    );
    // release derleme tipinde imzayı seç
    src = src.replace(
      /(release\s*\{\s*(?:\/\/[^\n]*\n\s*)*)signingConfig\s*=?\s*signingConfigs\.debug/,
      `$1signingConfig = System.getenv('OC_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`
    );
    if (!src.includes("signingConfigs.release : signingConfigs.debug")) {
      throw new Error('withReleaseSigning: build.gradle beklenen biçimde değil');
    }
    cfg.modResults.contents = src;
    return cfg;
  });
};
