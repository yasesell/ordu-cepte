// Uygulama öne geldiğinde pencereyi yeniden çizmeye zorlar.
// Bazı Samsung telefonlarda ekran uzun süre kapalı kaldıktan sonra uygulama boş (yalnızca arka plan rengi) görünüyordu.
const { withMainActivity } = require('expo/config-plugins');

const METHOD = `
  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      val root = window?.decorView ?: return
      root.post {
        root.requestLayout()
        root.invalidate()
      }
    }
  }
`;

module.exports = function withResumeRedraw(config) {
  return withMainActivity(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes('onWindowFocusChanged')) return cfg;
    const i = src.lastIndexOf('}');
    src = src.slice(0, i) + METHOD + src.slice(i);
    cfg.modResults.contents = src;
    return cfg;
  });
};
