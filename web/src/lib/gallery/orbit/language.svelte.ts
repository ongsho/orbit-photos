/** The English/Bangla choice shared by Orbit's public, sign-in, account and admin pages. */
class OrbitLanguage {
  bn = $state(globalThis.localStorage?.getItem('orbit-language') === 'bn');

  toggle() {
    this.bn = !this.bn;
    localStorage.setItem('orbit-language', this.bn ? 'bn' : 'en');
  }

  t = (en: string, bn: string) => (this.bn ? bn : en);
}

export const orbitLanguage = new OrbitLanguage();
