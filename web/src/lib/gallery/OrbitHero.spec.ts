import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import OrbitHero from './OrbitHero.svelte';

const props = { signedIn: false, canRegister: true, bn: false };

afterEach(() => {
  scrollTo(0, 0);
});

it.each([
  { signedIn: false, canRegister: true, destination: '/register' },
  { signedIn: false, canRegister: false, destination: '/auth/login' },
  { signedIn: true, canRegister: true, destination: '/photos' },
])('links to $destination from the opening', async ({ signedIn, canRegister, destination }) => {
  const { baseElement } = await render(OrbitHero, { signedIn, canRegister, bn: false });
  expect(baseElement.querySelector('a')?.getAttribute('href')).toBe(destination);
});

it('tells the story in English and Bangla', async () => {
  const screen = await render(OrbitHero, props);
  await expect.poll(() => screen.baseElement.querySelector('h1')?.textContent).toMatch(/kept in orbit/);
  await screen.rerender({ ...props, bn: true });
  await expect.poll(() => screen.baseElement.querySelector('h1')?.textContent).toMatch(/কক্ষপথে/);
});

it('puts the photos in the phone and the picked ones in the cloud as the page scrolls', async () => {
  const { baseElement } = await render(OrbitHero, props);
  const film = baseElement.querySelector<HTMLElement>('.film')!;
  const landed = () =>
    [...film.querySelectorAll<HTMLElement>('.cell')].filter((cell) => cell.style.opacity === '1').length;
  const scrollFilm = (progress: number) =>
    scrollTo(0, film.getBoundingClientRect().top + scrollY + (film.offsetHeight - innerHeight) * progress);
  expect(landed()).toBe(0);

  scrollFilm(0.5);
  await expect.poll(landed, { timeout: 8000 }).toBe(15);
  await expect.poll(() => film.querySelectorAll('.switch.on').length, { timeout: 8000 }).toBe(2);

  scrollFilm(0.76);
  await expect.poll(() => film.querySelector('[data-part="amount"]')?.textContent, { timeout: 8000 }).toBe('17.3 GB');
});

describe('with reduced motion', () => {
  beforeEach(() => {
    const original = matchMedia.bind(globalThis);
    vi.spyOn(globalThis, 'matchMedia').mockImplementation((query) =>
      query.includes('prefers-reduced-motion') ? ({ matches: true } as MediaQueryList) : original(query),
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows every chapter as plain text without pinning the page', async () => {
    const { baseElement } = await render(OrbitHero, props);
    await expect.poll(() => baseElement.querySelector('.film')?.classList.contains('still')).toBe(true);
    for (const chapter of baseElement.querySelectorAll('.chapter')) {
      expect(getComputedStyle(chapter).visibility).toBe('visible');
      expect(getComputedStyle(chapter).opacity).toBe('1');
    }
  });
});
