import { resolvePanelContext } from '../src/panel';

describe('UI Kit 2 panel resolver', () => {
  it('returns an empty host configuration', async () => {
    await expect(resolvePanelContext()).resolves.toEqual({});
  });
});
