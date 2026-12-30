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
  const laptop = film.querySelector<HTMLElement>('[data-part="laptop"]')!;
  expect(laptop.style.opacity).toBe('0');
  expect(landed()).toBe(0);

  scrollFilm(0.5);
  await expect.poll(landed, { timeout: 8000 }).toBe(15);
  await expect.poll(() => film.querySelectorAll('.switch.on').length, { timeout: 8000 }).toBe(2);

  scrollFilm(0.76);
  await expect.poll(() => film.querySelector('[data-part="amount"]')?.textContent, { timeout: 8000 }).toBe('17.3 GB');
  scrollFilm(0.93);
  await expect.poll(() => laptop.style.opacity, { timeout: 8000 }).toBe('1');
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

it('stacks nearer photos above adjacent photos on both sides of the phone', async () => {
  const { baseElement } = await render(OrbitHero, props);
  const cards = [...baseElement.querySelectorAll<HTMLElement>('.print')].map((card) => {
    const matrix = new DOMMatrix(getComputedStyle(card).transform);
    return { size: Math.hypot(matrix.a, matrix.b), layer: Number(card.style.zIndex) };
  });
  expect(cards.length).toBeGreaterThan(2);
  for (const [i, card] of cards.entries()) {
    const next = cards[(i + 1) % cards.length];
    if (Math.abs(card.size - next.size) > 0.001) {
      expect(Math.sign(card.layer - next.layer)).toBe(Math.sign(card.size - next.size));
    }
  }
});
