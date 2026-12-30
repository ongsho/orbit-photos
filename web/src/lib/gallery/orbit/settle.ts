import { prefersReducedMotion, spring } from '#lib/gallery/motion/tokens.ts';
import type { Attachment } from 'svelte/attachments';

/**
Photos start as a loose pile and spring into their places in the grid, once the first ones have loaded.
Only transforms move, so the layout and the page text are final from the first frame.
*/
export const settle: Attachment<HTMLElement> = (wall) => {
  const tiles = [...wall.querySelectorAll<HTMLElement>('[data-tile]')].filter((tile) => tile.offsetWidth > 0);
  if (prefersReducedMotion() || tiles.length === 0) {
    return;
  }

  let stopped = false;
  const animations: Animation[] = [];
  const boxes = tiles.map((tile) => tile.getBoundingClientRect());
  const middle = (low: number, high: number) => (low + high) / 2;
  const x = middle(Math.min(...boxes.map((box) => box.left)), Math.max(...boxes.map((box) => box.right)));
  const y = middle(Math.min(...boxes.map((box) => box.top)), Math.max(...boxes.map((box) => box.bottom)));

  for (const tile of tiles) {
    tile.style.visibility = 'hidden';
  }

  const run = () => {
    if (stopped) {
      return;
    }
    for (const [index, tile] of tiles.entries()) {
      const box = boxes[index];
      const dx = x - middle(box.left, box.right);
      const dy = y - middle(box.top, box.bottom);
      const turn = ((index * 47) % 34) - 17;
      tile.style.visibility = '';
      animations.push(
        tile.animate(
          [{ transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(0.72)` }, { transform: 'none' }],
          {
            duration: spring.gentle.duration * 1.7,
            delay: 160 + index * 45,
            easing: spring.gentle.easing,
            fill: 'backwards',
          },
        ),
      );
    }
  };

  const loaded = Promise.all(
    tiles.map(async (tile) => {
      await tile
        .querySelector('img')
        ?.decode()
        .catch(() => {});
    }),
  );
  const timeout = new Promise((resolve) => setTimeout(resolve, 1200));
  void Promise.race([loaded, timeout]).then(run);

  return () => {
    stopped = true;
    for (const animation of animations) {
      animation.cancel();
    }
  };
};
