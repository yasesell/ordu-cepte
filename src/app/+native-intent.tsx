import { finishOAuthRedirect, GOOGLE_REDIRECT } from '../lib/api';

/**
 * Uygulamaya dışarıdan gelen bağlantıları yönlendirmeden önce burada yakalarız.
 * Google girişinden dönüş (orducepte://giris-callback#access_token=…) bir sayfa açmaz:
 * oturum arka planda kurulur, kullanıcı olduğu ekranda kalır (uygulama kapalıysa ana sayfa açılır).
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    if (path.includes('giris-callback')) {
      const url = path.startsWith('orducepte://') ? path : `${GOOGLE_REDIRECT}${path.slice(path.indexOf('giris-callback') + 'giris-callback'.length)}`;
      finishOAuthRedirect(url).catch(() => {});
      return initial ? '/' : null;
    }
  } catch {
    // Yönlendirme sırasında hata uygulamayı kapatmasın
  }
  return path;
}
