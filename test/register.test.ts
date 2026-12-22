import { expect, it } from 'vitest';

it('is listed once in the card picker when it was registered before', async () => {
  window.customCards = [
    { type: 'other-card', name: 'Other', description: '' },
    { type: 'room-card-pro', name: 'Room Card Pro', description: '' },
  ];
  await import('../src/room-card-pro');
  expect(window.customCards.map((c) => c.type)).toEqual(['other-card', 'room-card-pro']);
});
